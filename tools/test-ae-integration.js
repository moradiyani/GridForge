#!/usr/bin/env node
/**
 * GridForge AE — live integration test against a real After Effects.
 *
 * Builds a plan with the panel's own logic, assembles a driver script from
 * the production host (host/gridforge.jsx), then runs it in After Effects
 * Beta/Release with `-noui -r`. Verifies generation, animation keyframes,
 * loop keys, connector trim keys, rebuild-without-duplicates, clear and
 * getInfo inside the real host.
 *
 * Skips gracefully (exit 0) when After Effects is not installed, so CI
 * without AE stays green. Panel/plan logic is covered separately by
 * tools/test-ae-logic.js.
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const AE_CANDIDATES = [
  "C:\\Program Files\\Adobe\\Adobe After Effects (Beta)\\Support Files\\AfterFX (Beta).exe",
  "C:\\Program Files\\Adobe\\Adobe After Effects 2026\\Support Files\\AfterFX.exe",
  "C:\\Program Files\\Adobe\\Adobe After Effects 2025\\Support Files\\AfterFX.exe",
  "C:\\Program Files\\Adobe\\Adobe After Effects 2024\\Support Files\\AfterFX.exe",
];

function findAE() {
  for (const p of AE_CANDIDATES) if (fs.existsSync(p)) return p;
  return null;
}

/* Load the panel's pure logic in Node (host-agnostic modules). */
global.window = {};
function load(rel) {
  const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
  eval(code);
}
load("after-effects/extension/client/js/rng.js");
load("after-effects/extension/client/js/color.js");
load("after-effects/extension/client/js/shapes.js");
load("after-effects/extension/client/js/layout.js");
load("after-effects/extension/client/js/plan.js");

const GF = global.window.GF;

const STATE = {
  seed: 4242,
  layout: { pattern: "grid", rows: 3, cols: 4, count: 12, gapX: 24, gapY: 24, margin: 80, fit: true, stagger: 50, jitter: 0, rotation: 0 },
  shape: { type: "circle", size: 56, sizeVar: 0, sizeRamp: 0, radius: 30, style: "fill", stroke: 3 },
  color: { mode: "gradient", c1: "#E8A15C", c2: "#F4D6B0", opacity: 100 },
  motion: { entrance: "pop", duration: 0.6, delay: 0, staggerBy: "index", stagger: 1.2, easing: "easeout", loop: "pulse", loopSpeed: 0.8, loopAmount: 12 },
  connect: { mode: "rows", width: 1.5, colorMode: "auto", color: "#FFFFFF", opacity: 40, drawOn: true },
  output: { target: "new", compName: "GridForgeTest", preset: "hd", width: 1920, height: 1080, fps: 30, duration: 6, bg: "transparent", bgColor: "#0E1014", group: "GridForge", area: "canvas", rect: { x: 0, y: 0, w: 1920, h: 1080 }, live: false }
};

function hostPayload(plan) {
  const out = STATE.output;
  return {
    W: plan.W, H: plan.H, region: plan.region,
    shapes: plan.shapes.map((s) => ({
      name: s.name, type: s.type, kind: s.kind,
      cx: s.cx, cy: s.cy, size: s.size, w: s.w, h: s.h,
      radius: s.radius, rotationDeg: s.rotationDeg,
      strokeWidth: s.strokeWidth, localPoints: s.localPoints,
      color: s.color, opacity: s.opacity, style: s.style, delay: s.delay
    })),
    connectors: plan.connectors,
    bg: plan.bg, bgColor: plan.bgColor,
    connectorsOpacity: plan.connectorsOpacity,
    motion: plan.motion, drawOn: plan.drawOn, animEnd: plan.animEnd,
    output: { target: out.target, compName: out.compName, width: out.width, height: out.height, fps: out.fps, duration: out.duration, group: out.group }
  };
}

function buildDriver(payloadText, markerDir) {
  const host = fs.readFileSync(path.join(ROOT, "after-effects/extension/host/gridforge.jsx"), "utf8");
  const driver = `
;(function () {
  var MARKER_DIR = ${JSON.stringify(markerDir.replace(/\\\\/g, "/"))};
  var PAYLOAD = ${JSON.stringify(payloadText)};
  var n = 0;
  var failures = 0;
  function mark(name, ok, msg) {
    n++;
    try {
      var f = new File(MARKER_DIR + "/ae-it-" + n + ".txt");
      f.encoding = "UTF-8"; f.open("w");
      f.writeln((ok ? "OK   " : "FAIL ") + name + (msg ? " :: " + msg : ""));
      f.close();
    } catch (e) {}
    if (!ok) failures++;
  }
  function step(name, fn) {
    try { var m = fn(); mark(name, true, m || ""); }
    catch (e) { mark(name, false, String(e) + " (line " + e.line + ")"); }
  }
  function findComp(name) {
    for (var i = 1; i <= app.project.numItems; i++) {
      var it = app.project.item(i);
      if (it instanceof CompItem && it.name === name) return it;
    }
    return null;
  }
  function gfLayers(comp) {
    var out = [];
    for (var i = 1; i <= comp.numLayers; i++) {
      var L = comp.layer(i);
      var c = ""; try { c = L.comment || ""; } catch (e) {}
      if (c === "GridForge" || c === "GridForge root") out.push(L);
    }
    return out;
  }
  function prop(parent, m) { try { return parent.property(m); } catch (e) { return null; } }

  var result1 = "", comp = null;
  step("generate creates comp+layers", function () {
    result1 = GF_AE.generate(PAYLOAD);
    if (result1.indexOf('"ok":true') < 0) throw new Error("generate returned: " + result1);
    comp = findComp("GridForgeTest");
    if (!comp) throw new Error("comp not found");
    var layers = gfLayers(comp);
    /* 12 shapes + 1 connectors + 1 root */
    if (layers.length !== 14) throw new Error("expected 14 GF layers, got " + layers.length);
    return result1;
  });
  step("entrance keyframes exist", function () {
    var layers = gfLayers(comp);
    var found = false;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      if (L.name.indexOf(":: 0") < 0 && L.name.indexOf(":: 01") < 0) continue;
      var tr = prop(L, "ADBE Transform Group");
      var sc = tr && prop(tr, "ADBE Scale");
      var op = tr && prop(tr, "ADBE Opacity");
      if (sc && op && sc.numKeys >= 2 && op.numKeys >= 1) { found = true; break; }
    }
    if (!found) throw new Error("no shape layer with scale+opacity keys");
    return "keys found";
  });
  step("loop pulse keys on group scale", function () {
    var layers = gfLayers(comp);
    var found = false;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      var c = null;
      try { c = L.content; } catch (e) {}
      if (!c) continue;
      var g = null;
      try { g = c.property(1); } catch (e) {}
      if (!g) continue;
      var gt = prop(g, "ADBE Vector Transform Group");
      var gs = gt && prop(gt, "ADBE Vector Scale");
      if (gs && gs.numKeys > 5) { found = true; break; }
    }
    if (!found) throw new Error("no group scale loop keys");
    return "loop keys found";
  });
  step("connector trim keys", function () {
    var layers = gfLayers(comp);
    var found = false;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      if (L.name.indexOf("Connectors") < 0) continue;
      var foundTrim = false;
      function walk(pg, depth) {
        if (!pg || depth > 4 || foundTrim) return;
        var cnt = 0;
        try { cnt = pg.numProperties; } catch (e) {}
        for (var k = 1; k <= cnt; k++) {
          var ch = null;
          try { ch = pg.property(k); } catch (e) {}
          if (!ch) continue;
          if (ch.matchName === "ADBE Vector Trim End" && ch.numKeys > 0) { foundTrim = true; return; }
          walk(ch, depth + 1);
        }
      }
      walk(L.content, 0);
      found = foundTrim;
      break;
    }
    if (!found) throw new Error("no trim end keys on connectors");
    return "trim keys found";
  });
  step("regenerate replaces without duplicates", function () {
    var r = GF_AE.generate(PAYLOAD);
    if (r.indexOf('"ok":true') < 0) throw new Error("second generate: " + r);
    var layers = gfLayers(comp);
    if (layers.length !== 14) throw new Error("expected 14 after regen, got " + layers.length);
    return r;
  });
  step("getInfo reports comp", function () {
    var info = GF_AE.getInfo();
    if (info.indexOf("GridForgeTest") < 0) throw new Error("getInfo: " + info);
    return info;
  });
  step("active-mode error is friendly", function () {
    var activeReq = PAYLOAD.replace('"target":"new"', '"target":"active"');
    var r = GF_AE.generate(activeReq);
    /* Either no active comp (friendly error) or it succeeded on the test comp:
       both are acceptable; a crash/hang is not. Restore state afterwards. */
    if (r.indexOf('"ok":true') < 0 && r.indexOf("composition") < 0) throw new Error("unexpected: " + r);
    return r;
  });
  step("clear removes only GridForge layers", function () {
    var keep = comp.layers.addSolid([0, 0, 0], "KeepMe", 100, 100, 1, 1);
    var r = GF_AE.clear('{"output":{"target":"new","compName":"GridForgeTest"}}');
    if (r.indexOf('"ok":true') < 0) throw new Error("clear: " + r);
    var left = gfLayers(comp).length;
    if (left !== 0) throw new Error("GF layers remain: " + left);
    var keepAlive = false;
    for (var i = 1; i <= comp.numLayers; i++) if (comp.layer(i).name === "KeepMe") keepAlive = true;
    if (!keepAlive) throw new Error("user layer was removed!");
    return r;
  });
  mark("ALL DONE failures=" + failures, failures === 0, "");
  try { app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e) {}
  app.quit();
})();
`;
  return host + "\n" + driver;
}

function runAE(exe, scriptPath) {
  return new Promise((resolve) => {
    const proc = spawn(exe, ["-noui", "-r", scriptPath.replace(/\\/g, "/")], { windowsHide: true });
    let done = false;
    const timer = setTimeout(() => {
      if (!done) { done = true; proc.kill("SIGKILL"); resolve(false); }
    }, 240000);
    proc.on("error", () => { if (!done) { done = true; clearTimeout(timer); resolve(false); } });
    proc.on("close", () => { if (!done) { done = true; clearTimeout(timer); resolve(true); } });
  });
}

async function main() {
  const exe = findAE();
  if (!exe) {
    console.log("SKIP: After Effects not found — live AE integration test skipped.");
    console.log("Panel + plan logic are covered by tools/test-ae-logic.js.");
    return;
  }

  const plan = GF.Plan.build(STATE, STATE.output.width, STATE.output.height, STATE.output.rect);
  const payloadText = JSON.stringify(hostPayload(plan));
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "gridforge-ae-it-"));
  const driverPath = path.join(workDir, "ae-integration-driver.jsx");
  fs.writeFileSync(driverPath, buildDriver(payloadText, workDir), "utf8");

  console.log("After Effects found: " + exe);
  console.log("Running host integration in AE (this can take ~1-2 minutes)…");
  const exited = await runAE(exe, driverPath);
  if (!exited) {
    console.error("FAIL: After Effects did not exit cleanly (timeout/crash).");
    console.error("Work dir kept for inspection: " + workDir);
    process.exit(1);
  }

  const markers = fs.readdirSync(workDir)
    .filter((n) => /^ae-it-\d+\.txt$/.test(n))
    .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));

  let failures = 0;
  for (const m of markers) {
    const line = fs.readFileSync(path.join(workDir, m), "utf8").trim();
    console.log("  " + line);
    if (line.startsWith("FAIL")) failures++;
  }
  const allDone = markers.some((m) => fs.readFileSync(path.join(workDir, m), "utf8").includes("ALL DONE"));
  if (!allDone || failures > 0 || markers.length < 8) {
    console.error(`FAIL: integration incomplete (${markers.length} markers, ${failures} failures). Work dir: ${workDir}`);
    process.exit(1);
  }

  fs.rmSync(workDir, { recursive: true, force: true });
  console.log("\nALL AE INTEGRATION TESTS PASSED");
}

main().catch((e) => { console.error(e); process.exit(1); });

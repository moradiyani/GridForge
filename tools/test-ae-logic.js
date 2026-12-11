#!/usr/bin/env node
/* GridForge AE — panel/host logic tests (run in Node, no After Effects).
   Covers: stagger delay orders, local-point inverse rotation, connector
   delays, caps, host static contracts, and CEP manifest sanity. */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const AE = path.join(ROOT, "after-effects", "extension");
let passed = 0, failed = 0;

function check(cond, label) {
  if (cond) { passed++; console.log("  ok   " + label); }
  else { failed++; console.log("  FAIL " + label); }
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-6); }

/* Load host-agnostic panel modules. */
global.window = {};
function load(rel) { eval(fs.readFileSync(path.join(ROOT, rel), "utf8")); }
load("after-effects/extension/client/js/rng.js");
load("after-effects/extension/client/js/color.js");
load("after-effects/extension/client/js/shapes.js");
load("after-effects/extension/client/js/layout.js");
load("after-effects/extension/client/js/plan.js");
const GF = global.window.GF;

function baseState() {
  return {
    seed: 99,
    layout: { pattern: "grid", rows: 3, cols: 4, count: 12, gapX: 24, gapY: 24, margin: 80, fit: true, stagger: 50, jitter: 0, rotation: 0 },
    shape: { type: "circle", size: 40, sizeVar: 0, sizeRamp: 0, radius: 30, style: "fill", stroke: 3 },
    color: { mode: "solid", c1: "#E8A15C", c2: "#F4D6B0", opacity: 100 },
    motion: { entrance: "pop", duration: 0.6, delay: 0.2, staggerBy: "index", stagger: 1.2, easing: "easeout", loop: "pulse", loopSpeed: 0.8, loopAmount: 12 },
    connect: { mode: "rows", width: 1.5, colorMode: "auto", color: "#FFFFFF", opacity: 40, drawOn: true },
    output: { target: "new", compName: "GridForge", width: 1920, height: 1080, fps: 30, duration: 6, bg: "transparent", bgColor: "#0E1014", group: "GridForge", area: "canvas", rect: { x: 0, y: 0, w: 1920, h: 1080 }, live: false }
  };
}

console.log("Plan: delays");
{
  const st = baseState();
  const plan = GF.Plan.build(st, 1920, 1080, st.output.rect);
  check(plan.shapes.length === 12, "12 shapes for 3x4 grid");
  check(approx(plan.shapes[0].delay, 0.2, 1e-9), "first delay = start offset");
  check(approx(plan.shapes[11].delay, 1.4, 1e-9), "last delay = offset + spread");
  check(plan.shapes[5].delay > plan.shapes[4].delay, "index stagger is increasing");
  const sorted = plan.shapes.slice().sort((a, b) => a.delay - b.delay).map((s) => s.index);
  check(JSON.stringify(sorted) === JSON.stringify([...Array(12).keys()]), "delays follow index order");
}

console.log("Plan: stagger orders");
{
  const byRow = baseState(); byRow.motion.staggerBy = "row";
  const p1 = GF.Plan.build(byRow, 1920, 1080, byRow.output.rect);
  const row0 = p1.shapes.filter((s) => s.row === 0);
  const row2 = p1.shapes.filter((s) => s.row === 2);
  check(row0.every((s) => approx(s.delay, row0[0].delay)), "same row shares delay");
  check(row2[0].delay > row0[0].delay, "later rows start later");

  const byDist = baseState(); byDist.motion.staggerBy = "distance";
  const p2 = GF.Plan.build(byDist, 1920, 1080, byDist.output.rect);
  const ds = p2.shapes.map((s) => s.delay);
  check(Math.min(...ds) >= 0.2 - 1e-9 && Math.max(...ds) <= 1.4 + 1e-9, "distance delays within [offset, offset+spread]");

  const byRand = baseState(); byRand.motion.staggerBy = "random"; byRand.seed = 7;
  const p3a = GF.Plan.build(JSON.parse(JSON.stringify(byRand)), 1920, 1080, byRand.output.rect);
  const p3b = GF.Plan.build(JSON.parse(JSON.stringify(byRand)), 1920, 1080, byRand.output.rect);
  check(JSON.stringify(p3a.shapes.map((s) => s.delay)) === JSON.stringify(p3b.shapes.map((s) => s.delay)), "random stagger is seed-deterministic");
}

console.log("Plan: rotation / local points");
{
  const st = baseState(); st.layout.rotation = 30;
  const plan = GF.Plan.build(st, 1920, 1080, st.output.rect);
  const s = plan.shapes[0];
  check(s.rotationDeg === 30, "rotationDeg carried to host");
  /* Local points must be the inverse rotation of baked points. */
  const rad = 30 * Math.PI / 180, cos = Math.cos(-rad), sin = Math.sin(-rad);
  let maxErr = 0;
  for (let i = 0; i < s.points.length; i++) {
    const dx = s.points[i].x - s.cx, dy = s.points[i].y - s.cy;
    const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
    maxErr = Math.max(maxErr, Math.abs(lx - s.localPoints[i].x), Math.abs(ly - s.localPoints[i].y));
  }
  check(maxErr < 0.02, "localPoints are inverse-rotated baked points (err " + maxErr.toFixed(4) + ")");
  /* Rotating local points back by +30deg must reproduce baked points. */
  const c2 = Math.cos(rad), s2 = Math.sin(rad);
  let maxErr2 = 0;
  for (let i = 0; i < s.localPoints.length; i++) {
    const bx = s.cx + s.localPoints[i].x * c2 - s.localPoints[i].y * s2;
    const by = s.cy + s.localPoints[i].x * s2 + s.localPoints[i].y * c2;
    maxErr2 = Math.max(maxErr2, Math.abs(bx - s.points[i].x), Math.abs(by - s.points[i].y));
  }
  check(maxErr2 < 0.02, "localPoints rotate back to baked points (err " + maxErr2.toFixed(4) + ")");
}

console.log("Plan: connectors");
{
  const st = baseState();
  const plan = GF.Plan.build(st, 1920, 1080, st.output.rect);
  check(plan.connectors.length === 9, "rows connectors = 3 rows * 3 links");
  check(plan.drawOn === true, "drawOn carried to host");
  check(plan.connectors[0].delay === 0.2 && plan.connectors[8].delay > plan.connectors[0].delay, "connector delays spread in sequence");
  check(approx(plan.animEnd, 2.0, 1e-9), "animEnd = last delay + duration");
}

console.log("Plan: caps and regions");
{
  const st = baseState();
  st.layout.rows = 30; st.layout.cols = 30;
  const plan = GF.Plan.build(st, 1920, 1080, { x: 100, y: 60, w: 500, h: 400 });
  check(plan.shapes.length === GF.Plan.MAX_POINTS, "shapes capped at MAX_POINTS");
  check(plan.shapes.every((s) => s.cx >= 100 && s.cx <= 600 && s.cy >= 60 && s.cy <= 460), "shapes clamped inside custom region");
}

console.log("Host contracts (static)");
{
  const host = fs.readFileSync(path.join(AE, "host", "gridforge.jsx"), "utf8");
  check(host.indexOf("GF_AE") >= 0 && host.indexOf("generate") >= 0, "host exposes GF_AE.generate");
  check(host.indexOf("beginUndoGroup") >= 0 && host.indexOf("endUndoGroup") >= 0, "host wraps mutations in undo groups");
  check(host.indexOf("setExpression") < 0, "host does not use expressions (keyframed loops instead)");
  check(host.indexOf("ADBE Vector Transform Group") >= 0, "host uses correct group transform matchName");
  check(host.indexOf("ADBE Vector Trim End") >= 0, "host uses correct trim matchName");
  check(host.indexOf("ADBE Vector Rect Size") >= 0, "host uses native rect paths");
  check((host.match(/ADBE [A-Za-z]/g) || []).length > 15, "host uses matchName property access throughout");
  /* ExtendScript parse check via vm (syntax only). */
  let syntaxOk = true;
  try { new vm.Script(host); } catch (e) { syntaxOk = false; console.log("    parse error:", e.message); }
  check(syntaxOk, "host script parses as valid JS");
}

console.log("CEP manifest");
{
  const xml = fs.readFileSync(path.join(AE, "CSXS", "manifest.xml"), "utf8");
  check(xml.indexOf('ExtensionBundleId="com.mow.gridforge.ae"') >= 0, "bundle id stable");
  check(xml.indexOf('Name="AEFT"') >= 0, "targets After Effects (AEFT)");
  check(xml.indexOf("./client/index.html") >= 0, "MainPath -> client/index.html");
  check(xml.indexOf("./host/gridforge.jsx") >= 0, "ScriptPath -> host/gridforge.jsx");
  check(fs.existsSync(path.join(AE, "client", "index.html")), "client/index.html exists");
  check(fs.existsSync(path.join(AE, "host", "gridforge.jsx")), "host/gridforge.jsx exists");
  check(!/<script[^>]+src="http/.test(fs.readFileSync(path.join(AE, "client", "index.html"), "utf8")), "panel loads no remote scripts");
}

console.log("Panel bridge");
{
  const cs = fs.readFileSync(path.join(AE, "client", "js", "CSInterface.js"), "utf8");
  check(cs.indexOf("__adobe_cep__") >= 0 && cs.indexOf("evalScript") >= 0, "minimal CSInterface bridge present");
  const main = fs.readFileSync(path.join(AE, "client", "js", "main.js"), "utf8");
  check(main.indexOf("GF_AE.generate") >= 0, "panel calls GF_AE.generate");
  check(main.indexOf("GF_AE.clear") >= 0, "panel calls GF_AE.clear");
  check(main.indexOf("scheduleLiveSync") >= 0, "panel implements debounced live sync");
}

console.log("\n" + passed + " passed, " + failed + " failed");
if (failed) process.exit(1);
console.log("ALL AE LOGIC TESTS PASSED");

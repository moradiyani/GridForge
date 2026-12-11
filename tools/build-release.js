#!/usr/bin/env node
/**
 * Local release helper: run the full test suite, build both distributable
 * packages (Photoshop .ccx + After Effects .zip), and write SHA256SUMS.txt
 * containing exactly the current-version artifacts.
 *
 * The GitHub release workflow performs the same steps; this script exists so
 * a maintainer can produce identical artifacts before tagging.
 */

"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

function run(command, args) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function psVersion() {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  return manifest.version || "0.0.0";
}

function aeVersion() {
  const xml = fs.readFileSync(path.join(ROOT, "after-effects", "extension", "CSXS", "manifest.xml"), "utf8");
  const m = xml.match(/ExtensionBundleVersion="([^"]+)"/);
  return m ? m[1] : "0.0.0";
}

function main() {
  run(process.execPath, [path.join(__dirname, "test-logic.js")]);
  run(process.execPath, [path.join(__dirname, "test-render.js")]);
  run(process.execPath, [path.join(__dirname, "test-live.js")]);
  run(process.execPath, [path.join(__dirname, "test-ae-logic.js")]);
  run(process.execPath, [path.join(__dirname, "build-ccx.js")]);
  run(process.execPath, [path.join(__dirname, "build-ae-zip.js")]);

  const expected = [
    `GridForge-${psVersion()}.ccx`,
    `GridForgeAE-${aeVersion()}.zip`
  ];

  const lines = [];
  for (const name of expected) {
    const file = path.join(DIST, name);
    if (!fs.existsSync(file)) {
      console.error(`\n  build-release: expected artifact missing: ${name}\n`);
      process.exit(1);
    }
    const digest = sha256(file);
    console.log(`  ${digest}  ${name}`);
    lines.push(`${digest}  ${name}`);
  }

  const sums = path.join(DIST, "SHA256SUMS.txt");
  fs.writeFileSync(sums, lines.join("\n") + "\n", "utf8");
  console.log(`\n  Wrote ${path.relative(ROOT, sums)}\n`);
}

main();

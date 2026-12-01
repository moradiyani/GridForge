#!/usr/bin/env node
/**
 * Local release helper: build the .ccx and write SHA256SUMS.txt.
 *
 * The GitHub release workflow does the same steps; this script exists so a
 * maintainer can produce an identical local artifact before tagging.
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

function main() {
  run(process.execPath, [path.join(__dirname, "test-logic.js")]);
  run(process.execPath, [path.join(__dirname, "test-render.js")]);
  run(process.execPath, [path.join(__dirname, "test-live.js")]);
  run(process.execPath, [path.join(__dirname, "build-ccx.js")]);

  const packages = fs
    .readdirSync(DIST)
    .filter((name) => name.toLowerCase().endsWith(".ccx"))
    .sort();

  if (packages.length === 0) {
    console.error("\n  build-release: no .ccx files found in dist/\n");
    process.exit(1);
  }

  const lines = packages.map((name) => {
    const file = path.join(DIST, name);
    const digest = sha256(file);
    console.log(`  ${digest}  ${name}`);
    return `${digest}  ${name}`;
  });

  const sums = path.join(DIST, "SHA256SUMS.txt");
  fs.writeFileSync(sums, lines.join("\n") + "\n", "utf8");
  console.log(`\n  Wrote ${path.relative(ROOT, sums)}\n`);
}

main();
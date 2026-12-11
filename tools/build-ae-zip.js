#!/usr/bin/env node
/**
 * Build the distributable After Effects package (GridForgeAE-<version>.zip).
 *
 * The zip contains the CEP extension folder (com.mow.gridforge.ae) plus the
 * one-click installers at the root, ready for manual installation:
 *
 *   GridForgeAE-<version>.zip
 *     com.mow.gridforge.ae/CSXS/manifest.xml
 *     com.mow.gridforge.ae/client/...
 *     com.mow.gridforge.ae/host/gridforge.jsx
 *     com.mow.gridforge.ae/LICENSE
 *     Install-GridForgeAE.ps1
 *     install-gridforgeae.sh
 *     INSTALL.txt
 *
 * Dependency-free: writes the ZIP itself with Node's zlib (same approach as
 * tools/build-ccx.js), with a fixed timestamp for reproducible builds.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT, "after-effects", "extension");
const INSTALLERS_DIR = path.join(ROOT, "after-effects", "installers");
const BUNDLE_ID = "com.mow.gridforge.ae";
const DIST = path.join(ROOT, "dist");

function fail(msg) {
  console.error("\n  build-ae-zip: " + msg + "\n");
  process.exit(1);
}

function aeVersion() {
  const xml = fs.readFileSync(path.join(EXT_DIR, "CSXS", "manifest.xml"), "utf8");
  const m = xml.match(/ExtensionBundleVersion="([^"]+)"/);
  if (!m) fail("ExtensionBundleVersion not found in CSXS/manifest.xml");
  return m[1];
}

function collect() {
  const entries = [];
  function walk(absDir, prefix) {
    for (const name of fs.readdirSync(absDir).sort()) {
      const abs = path.join(absDir, name);
      const rel = prefix ? prefix + "/" + name : name;
      const st = fs.statSync(abs);
      if (st.isDirectory()) walk(abs, rel);
      else if (st.isFile()) {
        if (st.size === 0) fail("zero-byte file would break packaging: " + rel);
        entries.push({ name: rel, data: fs.readFileSync(abs) });
      }
    }
  }
  walk(EXT_DIR, BUNDLE_ID);
  for (const name of ["Install-GridForgeAE.ps1", "install-gridforgeae.sh", "INSTALL.txt"]) {
    const abs = path.join(INSTALLERS_DIR, name);
    if (!fs.existsSync(abs)) fail("missing installer file: " + name);
    const data = fs.readFileSync(abs);
    if (data.length === 0) fail("zero-byte installer file: " + name);
    entries.push({ name, data });
  }
  entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return entries;
}

/* ---------------------------------------------------------- ZIP writer */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

function writeZip(entries, destination) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name.replace(/\\/g, "/"), "utf8");
    const data = entry.data;
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const checksum = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += local.length + name.length + compressed.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  fs.mkdirSync(path.dirname(destination), { recursive: true });
  /* Remove stale AE packages so dist/ never mixes versions. */
  for (const name of fs.readdirSync(path.dirname(destination))) {
    if (/^GridForgeAE-.*\.zip$/i.test(name)) fs.unlinkSync(path.join(path.dirname(destination), name));
  }
  fs.writeFileSync(destination, Buffer.concat([...localParts, centralDirectory, end]));
}

function main() {
  const version = aeVersion();
  const entries = collect();
  const out = path.join(DIST, `GridForgeAE-${version}.zip`);
  writeZip(entries, out);
  const size = fs.statSync(out).size;
  console.log(`\n  GridForge AE ${version}`);
  console.log(`  Packaged ${entries.length} files into ${path.relative(ROOT, out)} (${(size / 1024).toFixed(1)} KB)`);
  for (const e of entries) console.log(`    ${e.name.padEnd(52)} ${String(e.data.length).padStart(8)} B`);
  console.log("\n  Install: extract the zip, then run Install-GridForgeAE.ps1 (Windows) or install-gridforgeae.sh (macOS).\n");
}

main();

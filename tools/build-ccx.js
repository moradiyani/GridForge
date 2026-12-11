#!/usr/bin/env node
/**
 * Build a distributable Photoshop UXP plugin package (.ccx).
 *
 * A .ccx file is a plain ZIP archive whose plugin files live at the archive
 * root. Creative Cloud (or UPIA) reads manifest.json from the root, so the
 * package can be installed by double-clicking it — no UXP Developer Tool.
 *
 * The project has no dependencies on purpose: this script writes the ZIP
 * structure itself using Node's built-in zlib.
 */

"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const PACKAGE_JSON = readJson(path.join(ROOT, "package.json"));
const MANIFEST_PATH = path.join(ROOT, "manifest.json");
const MANIFEST = readJson(MANIFEST_PATH);
const VERSION = MANIFEST.version || PACKAGE_JSON.version || "0.0.0";
const OUTPUT_DIR = path.join(ROOT, "dist");
const OUTPUT_FILE = path.join(OUTPUT_DIR, `GridForge-${VERSION}.ccx`);

/** Files that must be present in the package, in a stable order. */
const REQUIRED_FILES = ["manifest.json", "index.html", "styles.css", "main.js", "LICENSE"];

/** Directories copied recursively (all files inside are plugin runtime files). */
const RUNTIME_DIRS = ["js", "icons", "fonts"];

/** Files and directories that must never end up inside the package. */
const EXCLUDED_PATTERNS = [
  /^dist\//,
  /^tools\//,
  /^docs\//,
  /^\.git\//,
  /^\.github\//,
  /^node_modules\//,
  /\.ccx$/i,
  /\.zip$/i,
  /\.md$/i,
  /^package(-lock)?\.json$/i,
  /(^|\/)\./,
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function fail(message) {
  console.error(`\n  build-ccx: ${message}\n`);
  process.exit(1);
}

function validateManifest(manifest) {
  if (manifest.manifestVersion !== 5) {
    fail(`manifestVersion must be 5 (found ${JSON.stringify(manifest.manifestVersion)}).`);
  }
  if (!manifest.id) fail("manifest.id is required and must stay stable between releases.");
  if (!manifest.main) fail("manifest.main is required.");
  if (!manifest.host || typeof manifest.host !== "object" || Array.isArray(manifest.host)) {
    fail('manifest.host must be a single object for a distributable .ccx (not an array).');
  }
  if (!Array.isArray(manifest.entrypoints) || manifest.entrypoints.length === 0) {
    fail("manifest.entrypoints must contain at least one entrypoint.");
  }
  for (const entrypoint of manifest.entrypoints) {
    if (!entrypoint.id || !entrypoint.type) {
      fail("every manifest entrypoint needs an id and a type.");
    }
  }
  if (!fs.existsSync(path.join(ROOT, manifest.main))) {
    fail(`manifest.main points to a missing file: ${manifest.main}`);
  }
}

function collectFiles() {
  const files = [];

  for (const relative of REQUIRED_FILES) {
    const absolute = path.join(ROOT, relative);
    if (!fs.existsSync(absolute)) fail(`required file is missing: ${relative}`);
    files.push(relative);
  }

  for (const dir of RUNTIME_DIRS) {
    const absoluteDir = path.join(ROOT, dir);
    if (!fs.existsSync(absoluteDir)) fail(`required directory is missing: ${dir}/`);
    for (const relative of walk(absoluteDir, dir)) files.push(relative);
  }

  const unique = Array.from(new Set(files)).sort(comparePaths);
  for (const relative of unique) {
    if (EXCLUDED_PATTERNS.some((pattern) => pattern.test(relative))) {
      fail(`refusing to package excluded path: ${relative}`);
    }
    const stat = fs.statSync(path.join(ROOT, relative));
    if (stat.size === 0) fail(`zero-byte files break .ccx installation: ${relative}`);
  }

  return unique;
}

function walk(absoluteDir, relativeDir) {
  const results = [];
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const absolute = path.join(absoluteDir, entry.name);
    const relative = `${relativeDir}/${entry.name}`;
    if (entry.isDirectory()) {
      results.push(...walk(absolute, relative));
    } else if (entry.isFile()) {
      results.push(relative);
    }
  }
  return results;
}

function comparePaths(a, b) {
  return a.localeCompare(b, "en");
}

/* -------------------------------------------------------------------------- */
/* Minimal ZIP writer                                                         */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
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

/** Fixed DOS timestamp keeps builds byte-for-byte reproducible. */
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01 00:00:00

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
    local.writeUInt32LE(0x04034b50, 0); // local file header signature
    local.writeUInt16LE(20, 4); // version needed to extract
    local.writeUInt16LE(0x0800, 6); // UTF-8 file names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28); // no extra field

    localParts.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // central directory signature
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30); // extra length
    central.writeUInt16LE(0, 32); // comment length
    central.writeUInt16LE(0, 34); // disk number
    central.writeUInt16LE(0, 36); // internal attributes
    central.writeUInt32LE(0, 38); // external attributes
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, name);
    offset += local.length + name.length + compressed.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory
  end.writeUInt16LE(0, 4); // this disk
  end.writeUInt16LE(0, 6); // disk with central directory
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20); // comment length

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  /* Remove stale packages so dist/ never mixes versions. */
  for (const name of fs.readdirSync(OUTPUT_DIR)) {
    if (/^GridForge-.*\.ccx$/i.test(name)) fs.unlinkSync(path.join(OUTPUT_DIR, name));
  }
  fs.writeFileSync(destination, Buffer.concat([...localParts, centralDirectory, end]));
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

function main() {
  validateManifest(MANIFEST);

  const relativePaths = collectFiles();
  const entries = relativePaths.map((relative) => ({
    name: relative,
    data: fs.readFileSync(path.join(ROOT, relative)),
  }));

  writeZip(entries, OUTPUT_FILE);

  const totalBytes = fs.statSync(OUTPUT_FILE).size;
  console.log(`\n  GridForge ${VERSION}`);
  console.log(`  Packaged ${entries.length} files into ${path.relative(ROOT, OUTPUT_FILE)}`);
  console.log(`  Size ${(totalBytes / 1024).toFixed(1)} KB`);
  for (const entry of entries) {
    console.log(`    ${entry.name.padEnd(28)} ${String(entry.data.length).padStart(8)} B`);
  }
  console.log("\n  Install by double-clicking the .ccx, or run:");
  console.log(`    UnifiedPluginInstallerAgent.exe /install "${OUTPUT_FILE}"\n`);
}

main();

# Building and packaging GridForge

GridForge is a UXP plugin written in plain JavaScript. There are no build
dependencies, no bundler and no `npm install` step. Node.js is used only for
tests, icon generation and packaging.

## Requirements

- **Adobe Photoshop 24.0+** (Photoshop Beta is fine)
- **Adobe UXP Developer Tool** (UDT) from the Creative Cloud desktop app
- **Node.js 18+** for tests and packaging

## Run in development mode

1. In Photoshop, enable **Preferences → Plugins → Enable Developer Mode**.
2. Open **UXP Developer Tool**.
3. Choose **Add Plugin…** and select `manifest.json` from the repository root.
4. Click **Load**.
5. Open **Plugins → GridForge** in Photoshop.
6. Edit panel files, then press **Reload** in UDT.

UDT is only needed for editing and reloading. End users do not need it; they
install the `.ccx` built below.

## Test

```powershell
npm test
```

This runs three Node test files:

| File | Covers |
| --- | --- |
| `tools/test-logic.js` | Layouts, shapes, colors, regions, item caps, determinism |
| `tools/test-render.js` | Photoshop batchPlay descriptors, live geometry, layer grouping |
| `tools/test-live.js` | Debounce, serialization and re-arm behaviour |

The tests do not need Photoshop. They assert the descriptor and plan data that
would be sent to Photoshop, which is enough to catch most regressions.

Also syntax-check every script:

```powershell
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

## Build the installable package

```powershell
npm run build
```

Output:

```
dist/GridForge-<version>.ccx
```

The version comes from `manifest.json`, falling back to `package.json`. The
version is not taken from Git tags; update `manifest.json` before tagging.

### What goes into a .ccx

`tools/build-ccx.js` writes a ZIP archive with the plugin files at the archive
**root**:

```
manifest.json
index.html
styles.css
main.js
js/*.js
icons/*.png
LICENSE
```

Development files (`tools/`, `docs/`, `README.md`, `package.json`, `.github/`,
`dist/`) are deliberately excluded. The script also validates:

- `manifest.json` exists and parses
- `manifestVersion` is 5
- `manifest.host` is a single object, not an array
- `manifest.entrypoints` is non-empty and each entrypoint has an id/type
- every required file exists
- no file is zero bytes (zero-byte files can break `.ccx` installation)
- no excluded path slipped into the package

The ZIP is written with Node's `zlib.deflateRawSync` and a small CRC-32
implementation, so the build has no dependencies. A fixed DOS timestamp makes
builds reproducible: rebuilding the same source produces identical bytes.

### Verify the package

```powershell
Expand-Archive .\dist\GridForge-1.2.0.ccx "$env:TEMP\gridforge-check"
Get-ChildItem "$env:TEMP\gridforge-check"
```

`manifest.json` must be at the top level, not nested in a subfolder. Do not
double-zip the plugin folder.

## Release workflow

The release is triggered by a version tag:

1. Update `version` in `manifest.json` and `package.json` to the same value.
2. Move the `Unreleased` section of `CHANGELOG.md` under `[<version>] — <date>`.
3. Commit the changes.
4. Run `npm test` and `npm run build`.
5. Create and push the tag:

   ```bash
   git tag v1.2.0
   git push origin v1.2.0
   ```

GitHub Actions then:

- installs nothing (no dependencies)
- runs `npm test`
- runs `npm run build` and `npm run build:ae`
- creates `dist/SHA256SUMS.txt`
- creates a GitHub Release for the tag with the `.ccx`, the AE `.zip` and
  checksums attached

To re-run a release manually, use the **Release** workflow's
**Run workflow** button and enter the existing tag name.

### Versioning

Follow [Semantic Versioning](https://semver.org/):

- **MAJOR** — incompatible layout or control changes
- **MINOR** — new patterns, shapes, controls or docs
- **PATCH** — bug fixes and copy changes

Keep the plugin `id` (`com.mow.gridforge`) unchanged across all versions so
Creative Cloud can update in place.

## Adding a new layout or shape

1. **Layout** — add a case in `js/layout.js` that returns points with
   `{ x, y, t, row, col }`. Add the icon to `js/icons.js`, the control to the
   Layout tab schema in `js/ui.js`, and a test in `tools/test-logic.js`.
2. **Shape** — add geometry to `js/shapes.js`. For a native shape layer, return
   a `type` handled by `js/render.js`. For a complex silhouette, return
   `kind: "custom"` with a polygon and add its raster path to the render
   switch. Add the icon, control and descriptor test.

Do not add dependencies. If a feature genuinely needs a package, open an issue
first to discuss the trade-off.

## Continuous integration

`.github/workflows/test.yml` runs on pushes to `main`/`master` and on pull
requests. It tests Node 18, 20 and 22, syntax-checks every script, builds both
packages, and verifies that `manifest.json`, `index.html` and `js/render.js` are
at the `.ccx` root and that the AE zip contains the CEP manifest, the
ExtendScript host and the installers.

## After Effects edition

The AE extension lives in `after-effects/extension/` (CEP panel + ExtendScript
host in `host/gridforge.jsx`). Its stylesheet is **generated**, not edited:

```powershell
node tools/sync-ae-styles.js   # styles.css + styles-extras.css -> AE styles.css
```

Edit the shared theme in `styles.css` (UXP-safe) and Chromium-only extras in
`after-effects/styles-extras.css` (backdrop blur, masked conic rings, stage
light sweep). The same script copies `js/fx.js` into the AE panel. Build and test it with:

```powershell
npm run build:ae       # dist/GridForgeAE-<version>.zip (extension + installers)
npm run test:ae-live   # runs the real host in After Effects (-noui -r):
                       # generates a comp and asserts layers, entrance keys,
                       # loop keys, trim keys, rebuild and clear.
                       # Skips cleanly when AE is not installed (CI-safe).
```

The AE version is `ExtensionBundleVersion` in
`after-effects/extension/CSXS/manifest.xml`; release tags (e.g. `v1.2.0`)
publish both editions together. To try the panel while editing, re-run the
included installer from the zip and restart After Effects (CEP panels do not
hot-reload). See `after-effects/README.md` for the full AE guide.

## Local checks before pushing

```powershell
npm test
npm run build
git diff --check
```

If you changed documentation only, the tests still run, which is cheap and keeps
the release path healthy.
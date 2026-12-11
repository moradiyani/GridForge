# GridForge

**A procedural grid studio for Adobe Photoshop and After Effects.**

GridForge generates geometric grids, patterns and scatter compositions entirely from scratch. Every dot, ring, star and connector is created as real, editable native content — no external images, no manual placement. Dial in a shape, a palette and a layout, watch the panel preview, then **Generate** or leave **Live** on and watch the composition draw itself on your canvas or timeline as you edit.

- **Photoshop (UXP plugin)** — live canvas sync, region targeting, editable vector shape layers.
- **After Effects (CEP extension)** — the same engines plus entrances, stagger orders, easing, keyframed loops and draw-on connectors, all as real AE keyframes.

![Version](https://img.shields.io/badge/version-1.2.0-e6a15c)
![License](https://img.shields.io/badge/license-MIT-6f6f78)
![Photoshop](https://img.shields.io/badge/Photoshop-24.0%2B-e6a15c)
![After%20Effects](https://img.shields.io/badge/After%20Effects-22.0%2B-e6a15c)
![UXP](https://img.shields.io/badge/UXP-Manifest%20v5-5fd39a)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-5fd39a)

Tested against **Adobe Photoshop Beta 28.2** (2027) and **After Effects Beta 27.1**. Photoshop works on **24.0+** (UXP Manifest v5, API version 2); After Effects works on **22.0+** (CEP 11/12).

---

## Screenshots

| Layout | Shape | Output |
| --- | --- | --- |
| <img src="docs/screenshots/layout.png" width="100%"> | <img src="docs/screenshots/shape.png" width="100%"> | <img src="docs/screenshots/output.png" width="100%"> |

The panel follows a dark glass dashboard language: near-black surfaces, hairline borders, circulated icon chips, an indigo primary with a green secondary, compact pill controls and a framed live preview. Interactive surfaces get a small cursor-following spotlight and a plain white hairline on hover. The screenshots show the panel at 380 px wide; it can be docked or floated and scales between 300 × 400 and 2000 × 2000.

---

## Highlights

- **8 layout engines** — grid, stagger, hex, row, column, radial, spiral and scatter.
- **16 shapes** — including line, plus, slash and asterisk, with vector or raster output.
- **Live canvas sync** — debounced, serialized updates drawn directly into Photoshop.
- **Area targeting** — full canvas, active selection or a custom rectangle.
- **Editable output** — native vector shape layers in a named layer group.
- **Zero runtime dependencies** — plain HTML, CSS and JavaScript.

Full details are in [docs/USAGE.md](docs/USAGE.md).

---

## Installation

GridForge installs from a `.ccx` package. **You do not need the UXP Developer Tool, Node.js or an Adobe developer account.**

1. Go to the [**Releases**](../../releases/latest) page.
2. Download the latest `GridForge-<version>.ccx`.
3. Double-click it (Creative Cloud opens and installs it), or install it with UPIA.
4. Restart Photoshop and open **Plugins → GridForge**.

Windows and macOS instructions, UPIA commands, checksum verification and uninstall steps are in **[docs/INSTALL.md](docs/INSTALL.md)**.

> A `.ccx` file is a ZIP archive with the plugin files at its root. Do not extract it and do not rename it to `.zip`.

---

## Quick start

1. Open **Plugins → GridForge**.
2. Pick a **pattern** in the Layout tab and set rows/columns or count.
3. Choose a **geometry** in the Shape tab, then tune size, variance and style.
4. Set **colors** and, optionally, **connectors**.
5. Choose the **output** destination, canvas and **area**.
6. Press **Generate grid** to bake vector layers, or leave **Live** on to draw on the canvas as you edit.

Tips:

- Keep the same **seed** to reproduce a composition exactly.
- **Generate** pauses Live so the final vector layers are not covered by the preview.
- Generation is capped at **1,200 items**; Live is capped lower (~450 shapes / 700 connectors) to stay smooth.
- Vector shape layers can be re-colored, re-shaped or converted to smart objects. Raster shapes (star, cross, plus, slash, asterisk) are pixel layers.

More recipes and control-by-control explanations are in **[docs/USAGE.md](docs/USAGE.md)**.

---

## After Effects version

GridForge also ships for **After Effects** as a CEP extension (works on AE
**22.0+**). The same layout/shape/color engines drive native, editable shape
layers — plus a dedicated **Motion** tab.

| Layout | Motion | Output |
| --- | --- | --- |
| <img src="docs/screenshots/ae-layout.png" width="100%"> | <img src="docs/screenshots/ae-motion.png" width="100%"> | <img src="docs/screenshots/ae-output.png" width="100%"> |

Highlights of the AE edition:

- **Creative animation** — entrances (fade, scale, pop, slide, rotate,
  bounce), stagger by order/row/column/distance/random, five easings, and
  keyframed loops (pulse, float, spin, wave, breathe) on each shape group.
- **Draw-on connectors** — Trim Paths animation so networks draw themselves.
- **Live sync + native undo** — edits rebuild in AE as you work; every
  Generate/Live sync is exactly one Ctrl/Cmd+Z step in AE's own history.
- **Presets** — Poster grid, Ripple intro, Floating texture, Draw-on network.
- **New comp or Active comp** output, custom area, canvas presets up to 4K.

Install: download `GridForgeAE-<version>.zip` from Releases, extract it, run
`Install-GridForgeAE.ps1` (Windows) or `install-gridforgeae.sh` (macOS),
restart After Effects, then open **Window → Extensions → GridForge**.
Full guide: **[after-effects/README.md](after-effects/README.md)**.

> Why CEP instead of UXP? UXP for After Effects is in public beta (AE Beta
> 27.1) with an incomplete API. CEP runs today on all stable AE releases
> (2022–2026+), so the AE edition ships as CEP; generation logic is isolated
> for a future UXP port.

---

## Documentation

| Document | Contents |
| --- | --- |
| [after-effects/README.md](after-effects/README.md) | After Effects edition: install, Motion tab, presets, undo/live semantics |
| [docs/INSTALL.md](docs/INSTALL.md) | Download, install, update, uninstall, checksums |
| [docs/USAGE.md](docs/USAGE.md) | Every tab and control, recipes, limits |
| [docs/BUILDING.md](docs/BUILDING.md) | Dev mode, tests, `.ccx` packaging, releases |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Modules, data flow, Photoshop constraints |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Symptom-based fixes |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Development workflow and PR guidelines |
| [CHANGELOG.md](CHANGELOG.md) | Release history |

---

## Project structure

```
manifest.json        UXP manifest (panel entrypoint, icons, host version)
index.html           Panel markup
styles.css           Panel styling (UXP-safe CSS)
main.js              Bootstrap, state, live wiring, preview scheduling, actions
js/
  icons.js           Inline SVG icon set
  rng.js             Seeded PRNG
  color.js           Hex/RGB parsing, interpolation, palettes
  shapes.js          Shape geometry, normalization, bounding boxes
  layout.js          Point layout algorithms (8 patterns)
  plan.js            State → render plan (shapes + connectors, cap)
  preview.js         SVG preview renderer
  render.js          Photoshop batchPlay renderer, live raster renderer, regions
  live.js            Debounced, serialized live-preview engine
  ui.js              Reactive store, icon tabs, controls, schema
icons/               Generated PNG panel/plugin icons
after-effects/       After Effects CEP extension (client panel + ExtendScript host)
  extension/
    CSXS/manifest.xml  CEP manifest (bundle com.mow.gridforge.ae, host AEFT)
    client/            Panel HTML/CSS/JS (tabs incl. Motion, presets, live sync)
    host/gridforge.jsx Shape layers, keyframes, loops, Trim Paths, undo groups
  installers/          One-click installers (Windows/macOS) + INSTALL.txt
  README.md            AE edition documentation
docs/                User and developer documentation
tools/
  make-icons.js      PNG icon generator (Node, no dependencies)
  build-ccx.js       Dependency-free .ccx packager (Photoshop)
  build-ae-zip.js    Dependency-free AE zip packager (with installers)
  build-release.js   Tests + both packages + SHA256SUMS.txt
  test-logic.js      Geometry/layout/color logic tests
  test-render.js     Photoshop descriptor tests
  test-live.js       Live engine debounce/serialization tests
  test-ae-logic.js   AE plan delays/rotation/host contract tests
  test-ae-integration.js  Real After Effects run (skips when AE absent)
.github/             Issue templates, PR template, CI and release workflows
```

---

## Development

Requires Node.js 18+ (no dependencies).

```powershell
# Run all tests (Photoshop + After Effects logic)
npm test

# Syntax-check every script
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }

# Build the installable packages
npm run build        # Photoshop: dist/GridForge-<version>.ccx
npm run build:ae     # After Effects: dist/GridForgeAE-<version>.zip

# Optional: run the AE host against a real After Effects installation
npm run test:ae-live
```

For live editing, load `manifest.json` in the **Adobe UXP Developer Tool** and use **Reload** after changes. See [docs/BUILDING.md](docs/BUILDING.md).

### Design notes

- **No canvas** — UXP has no `<canvas>`; the preview is an inline SVG string injected via `innerHTML`.
- **Drover-safe controls** — Photoshop 27.7+ draws native `<button>` chrome above plugin CSS, so every button is a `div` with `role="button"` and Enter/Space handling.
- **No arbitrary path layers** — Photoshop silently ignores `shape: { _obj: "path" }` descriptors, so complex shapes are drawn with polygon selections and fills.
- **One modal** — all document mutation happens inside a single `core.executeAsModal` call, with progress and cancellation. Live ticks use their own short modal and serialize through a single in-flight queue.
- **Live is raster** — live ticks batch polygon selections and fills into three layers for speed; final generation uses vector content layers.
- **Regions** — layouts are built at region size, centered, then offset; item centres are clamped so shapes never spill outside the area.
- **UXP-safe CSS** — no `gap`, `position: sticky` or `clip-path`; `calc()` is avoided in favour of inner-box layout.

---

## Releasing

Releases are built by GitHub Actions when a `v*` tag is pushed:

1. Update `version` in `manifest.json` and `package.json` (and
   `ExtensionBundleVersion` in `after-effects/extension/CSXS/manifest.xml`
   when the AE edition changes).
2. Update `CHANGELOG.md`.
3. Run `npm test` and `npm run release` (builds both packages + checksums).
4. `git tag v1.2.0 && git push origin v1.2.0`

The workflow runs the tests, builds `dist/GridForge-<version>.ccx` and
`dist/GridForgeAE-<version>.zip`, writes `SHA256SUMS.txt`, and attaches all
three to the GitHub Release.

---

## Contributing

Contributions are welcome — new layouts, shapes, controls, docs and bug fixes. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first.

For security issues, use the repository's private security reporting. See [SECURITY.md](SECURITY.md).

---

## Support

GridForge is free and MIT-licensed. If it saves you time, you can support its development.

> **Donation link:** coming soon. A crypto donation address will be added here.

---

## License

Released under the [MIT License](LICENSE) — Copyright (c) 2026 MOW.

Permission is granted to use, copy, modify, merge, publish, distribute, sublicense and/or sell copies of the software, provided the copyright notice and permission notice are included. The software is provided "as is", without warranty of any kind.
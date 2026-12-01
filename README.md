# GridForge

**A procedural grid studio for Adobe Photoshop — built as a UXP plugin panel.**

GridForge generates geometric grids, patterns and scatter compositions entirely from scratch. Every dot, ring, star and connector is created as real, editable Photoshop content — no external images, no manual placement. Dial in a shape, a palette and a layout, watch the panel preview, then **Generate** or leave **Live** on and watch the grid draw itself on the Photoshop canvas as you edit.

![Version](https://img.shields.io/badge/version-1.0.0-8b5cf6)
![License](https://img.shields.io/badge/license-MIT-blue)
![Photoshop](https://img.shields.io/badge/Photoshop-24.0%2B-31a8ff)
![UXP](https://img.shields.io/badge/UXP-Manifest%20v5-22d3ee)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen)

Tested against **Adobe Photoshop Beta 28.2** (2027). Works on Photoshop **24.0+** (UXP Manifest v5, API version 2).

---

## Screenshots

| Layout | Shape | Output |
| --- | --- | --- |
| <img src="docs/screenshots/layout.png" width="100%"> | <img src="docs/screenshots/shape.png" width="100%"> | <img src="docs/screenshots/output.png" width="100%"> |

The panel uses compact icon tabs, clickable icon boxes instead of dropdowns, and a collapsible live preview. The screenshots show the panel in its 380 px-wide layout; it can be docked or floated and scales between 300 × 400 and 2000 × 2000.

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

- Press the **dice** button for a new seed and palette combination.
- Keep the same **seed** to reproduce a composition exactly.
- **Generate** pauses Live so the final vector layers are not covered by the preview.
- Generation is capped at **1,200 items**; Live is capped lower (~450 shapes / 700 connectors) to stay smooth.
- Vector shape layers can be re-colored, re-shaped or converted to smart objects. Raster shapes (star, cross, plus, slash, asterisk) are pixel layers.

More recipes and control-by-control explanations are in **[docs/USAGE.md](docs/USAGE.md)**.

---

## Documentation

| Document | Contents |
| --- | --- |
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
docs/                User and developer documentation
tools/
  make-icons.js      PNG icon generator (Node, no dependencies)
  build-ccx.js       Dependency-free .ccx packager
  test-logic.js      Geometry/layout/color logic tests
  test-render.js     Photoshop descriptor tests
  test-live.js       Live engine debounce/serialization tests
.github/             Issue templates, PR template, CI and release workflows
```

---

## Development

Requires Node.js 18+ (no dependencies).

```powershell
# Run all tests
npm test

# Syntax-check every script
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }

# Build the installable package
npm run build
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

1. Update `version` in `manifest.json` and `package.json`.
2. Update `CHANGELOG.md`.
3. Run `npm test` and `npm run build`.
4. `git tag v1.0.0 && git push origin v1.0.0`

The workflow runs the tests, builds `dist/GridForge-<version>.ccx`, writes `SHA256SUMS.txt`, and attaches both to the GitHub Release.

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
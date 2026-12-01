# Contributing to GridForge

Thanks for taking the time to improve GridForge. This project is a vanilla
JavaScript Photoshop UXP plugin with **no runtime dependencies**, so getting
started is quick.

## Before you start

- Search existing issues and pull requests to avoid duplicate work.
- For larger features or behavioural changes, open an issue first so the design
  can be agreed on before you invest time.
- By contributing, you agree that your contributions are licensed under the
  [MIT License](LICENSE).
- All participants are expected to follow the
  [Code of Conduct](CODE_OF_CONDUCT.md).

## Development setup

Requirements:

- Adobe Photoshop 24.0 or newer (Photoshop Beta is supported)
- [Adobe UXP Developer Tool](https://developer.adobe.com/photoshop/uxp/2022/guides/devtool/)
- Node.js 18 or newer for tests and packaging

Steps:

1. Enable **Preferences → Plugins → Enable Developer Mode** in Photoshop.
2. Open UXP Developer Tool and choose **Add Plugin…**.
3. Select `manifest.json` from this repository.
4. Click **Load**, then open **Plugins → GridForge** in Photoshop.
5. Use **Reload** in UDT after changing panel files.

No `npm install` is required. The scripts use only Node built-ins.

## Project layout

| Path | Purpose |
| --- | --- |
| `manifest.json` | UXP manifest; plugin id must stay stable |
| `index.html` | Panel markup |
| `styles.css` | UXP-safe panel styling |
| `main.js` | Bootstrap, state, actions, live wiring |
| `js/layout.js` | Point layout algorithms |
| `js/shapes.js` | Geometry and bounding boxes |
| `js/plan.js` | State → render plan |
| `js/preview.js` | SVG preview |
| `js/render.js` | Photoshop batchPlay renderer |
| `js/live.js` | Debounced live engine |
| `js/ui.js` | Store, tabs and controls |
| `tools/` | Tests, icon generation, packaging |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data flow.

## Running checks

Run everything before opening a pull request:

```powershell
npm test
```

This runs:

- `tools/test-logic.js` — layouts, shapes, colors, regions, caps
- `tools/test-render.js` — batchPlay descriptors, live geometry, grouping
- `tools/test-live.js` — debounce, serialization, re-arm behaviour

Syntax-check the panel scripts:

```powershell
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Build the installable package:

```powershell
npm run build
```

The result is written to `dist/GridForge-<version>.ccx`.

## Code guidelines

- Keep the plugin dependency-free. Do not add bundlers or npm packages without
  prior discussion.
- Target the UXP runtime, not a full browser. Avoid unsupported CSS (`gap`,
  `position: sticky`, `clip-path`) and native `<button>` elements.
- Use the existing store/control helpers instead of ad-hoc DOM state.
- Keep all document mutation inside `core.executeAsModal`.
- Add or update tests for logic and descriptor changes.
- Match the surrounding formatting: two-space indent, double quotes, semicolons.
- Public-facing text and documentation are written in English.

## Commit messages

Conventional prefixes are appreciated but not enforced:

```
feat: add hexagon spacing option
fix: keep live layers inside the target region
docs: clarify macOS install path
test: cover zero-size shapes
```

## Pull requests

A good pull request:

- Explains **what** changed and **why**
- Includes reproduction steps for bug fixes
- Lists the checks you ran
- Updates docs and `CHANGELOG.md` for user-visible changes
- Stays focused; split unrelated changes into separate PRs

## Release process (maintainers)

1. Update the version in `manifest.json` and `package.json`.
2. Move the `Unreleased` notes in `CHANGELOG.md` under the new version.
3. Run `npm test` and `npm run build`.
4. Commit, then create and push a tag: `git tag v1.1.0 && git push origin v1.1.0`.
5. The release workflow tests the code, builds the `.ccx`, writes
   `SHA256SUMS.txt` and attaches both to the GitHub Release.

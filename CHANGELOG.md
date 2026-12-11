# Changelog

All notable changes to GridForge are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.2.0] — 2026-12-11

### Added

- **GridForge for After Effects** (AE edition 1.0.0): CEP extension with the
  same layout/shape/color engines, a dedicated Motion tab (entrances, stagger
  orders, easings, keyframed loops), draw-on connectors, presets, Live sync
  and native single-step undo. Installs from `GridForgeAE-1.0.0.zip` with
  one-click Windows/macOS installers. See `after-effects/README.md`.
- AE logic tests (`tools/test-ae-logic.js`) in `npm test`, plus a real
  After Effects integration test (`npm run test:ae-live`) that runs the
  production host headlessly and asserts layers, keyframes, loops and trim
  paths.
- Release workflow now builds and attaches both the Photoshop `.ccx` and the
  After Effects zip, with checksums for both.

### Fixed

- Photoshop preview meta line now shows the item-cap note consistently with
  the shapes chip.
- `build-release` checksums exactly the current-version artifacts instead of
  every file present in `dist/`.
- Panel CSS now respects `prefers-reduced-motion`.
- After Effects preview no longer replays its entrance choreography on every
  re-render, which could leave shapes hidden mid-animation.

### Changed

- **UI matched to the dark glass dashboard reference**: near-black surfaces,
  hairline borders, tightened metrics (38 px card headers, 28 px inputs, 46 px
  icon tiles), circular icon chips, and an indigo primary with a green
  secondary. Navigation is a flat tab row with a white circular icon for the
  active tab; preview and sections sit in dark glass cards.
- **Viewport preview**: framed stage with a measure grid, floating artboard and
  a plain white rim. Transparent documents render as a dark hatch, and the
  Photoshop default background is Dark so the panel opens on artwork.
- **Spotlight interaction**: a small, neutral cursor-following highlight on
  tabs, cards, icon tiles, chips, buttons and presets; hovered surfaces show a
  simple white hairline. The rainbow edge treatment was removed.
- Sliders use a 4 px track, indigo fill and a 12 px white thumb.
- The default artwork palette is now indigo/violet so the panel and the
  generated composition share one accent.
- Added `js/fx.js` (shared pointer feedback) and `tools/sync-ae-styles.js` so
  the After Effects stylesheet is generated from the same base theme.

## [1.1.0] — 2026-12-01

### Changed

- Refreshed the panel theme: darker Photoshop-style surfaces, warm amber accent,
  flat buttons and a more prominent live preview card.
- Replaced the purple/blue palette with amber, sand and warm neutrals.
- Removed the header randomize button; the live toggle now sits in a fixed-width
  header box.
- Refined sliders, tabs, icon boxes, switches and the Generate button with
  flatter shapes and subtle depth.

### Fixed

- Release workflow now replaces existing assets before uploading, so re-runs do
  not fail with “already exists”.

## [1.0.0] — 2026-12-01

### Added

- Eight procedural layout patterns: grid, stagger, hex, row, column, radial,
  spiral and scatter.
- Sixteen shape geometries: square, rounded rectangle, circle, triangle,
  diamond, pentagon, hexagon, star, cross, ring, bar, line, plus, slash,
  asterisk and mixed.
- Fill, outline and fill-plus-stroke styles with vector shape layers.
- Solid, gradient and random color modes with opacity, hex input, swatches and
  a Photoshop foreground-color eyedropper.
- Connectors: chain, rows, columns, mesh and nearest neighbour.
- Live canvas sync with debounced, serialized updates and a dedicated preview
  document option.
- Area targeting: full canvas, active selection or a custom rectangle.
- New-document or current-document output with canvas presets and backgrounds.
- Named layer groups, progress reporting and cancellation.
- Icon-tab panel UI with collapsible preview and live status indicator.
- Dependency-free `.ccx` packaging script and GitHub Actions release workflow.
- Full documentation: installation, usage, architecture, building and
  troubleshooting.

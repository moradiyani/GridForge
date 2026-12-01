# Changelog

All notable changes to GridForge are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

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

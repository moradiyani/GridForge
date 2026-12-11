# Architecture

GridForge is a single UXP panel with no framework. The panel is plain HTML, CSS
and a set of plain scripts sharing one global object (`window.GF`). The same
plan is used for the SVG preview and for Photoshop output.

## Data flow

```
UI controls ──► store (state)
                 │
                 ├──► js/plan.js ──► render plan (points, shapes, connectors)
                 │                      │
                 │                      ├──► js/preview.js ──► SVG string
                 │                      └──► js/render.js ──► batchPlay
                 │
                 └──► js/live.js (debounced) ──► js/render.js (raster)
```

`main.js` owns the store and wires everything. Changes update the store; the
preview is re-rendered on the next animation frame, and live drawing is scheduled
through the live engine.

## Modules

### `manifest.json`

Declares the UXP manifest version (5), plugin id (`com.mow.gridforge`), version,
entrypoint (panel), minimum host version (24.0.0, API v2) and icons. For
distribution, `host` must be a single object and all files must be at the
archive root of the `.ccx`.

### `index.html`

Minimal panel shell:

- header with brand and the boxed live toggle
- tab strip container
- preview card (collapsible)
- tab content container
- footer with reset, progress and generate

Script order matters: icons, rng, color, shapes, layout, plan, preview, render,
live, ui, main.

### `styles.css`

UXP-safe CSS. It avoids features UXP does not support reliably: `gap`,
`position: sticky`, `clip-path`, and `calc()` in key layout paths. Layout uses
inner boxes and explicit margins. Native `<button>` elements are avoided because
Photoshop 27.7+ draws platform chrome over plugin CSS.

### `js/icons.js`

Inline SVG icon set. Every control is an icon box; icons are looked up by name.
Keep icons small and stroke-based so they render crisply at 17–20 px.

### `js/rng.js`

Seeded pseudo-random generator (Mulberry32-style). The same seed always produces
the same sequence, which is what makes the seed chip reproducible.

### `js/color.js`

Hex/RGB parsing, interpolation (`mix`), and the curated random palette. Colors
are represented as `{ r, g, b }`.

### `js/shapes.js`

Builds geometry for one shape at `(x, y)` with `size`, rotation and a random
source. Returns a normalized shape record:

```js
{
  type,          // "square" | "circle" | "star" | ...
  kind,          // "rect" | "ellipse" | "polygon" | "ring" | "custom"
  cx, cy,
  w, h,
  radius,
  rotation,
  strokeWidth,
  bbox,
  points,        // polygon points for custom/complex shapes
  label
}
```

Vector-friendly types map to native Photoshop shape descriptors. Complex
silhouettes (star, cross, plus, slash, asterisk) are emitted as polygons.

### `js/layout.js`

Converts a layout config and a region size into points. Every point carries:

```js
{ x, y, t, row, col }
```

- `x`, `y` — position in region space
- `t` — normalized 0–1 progress used for gradients, size ramps and colors
- `row`, `col` — grid coordinates used by row/column/mesh connectors

Patterns: grid, stagger, hex, row, column, radial, spiral, scatter.

### `js/plan.js`

The central transformation: state + document size + region → concrete plan.

```js
{
  W, H,
  region: { x, y, w, h },
  points,
  shapes: [
    {
      index, name, type, kind, cx, cy, size, w, h, radius,
      rotation, strokeWidth, bbox, points, color, opacity, style, t
    }
  ],
  connectors: [{ x1, y1, x2, y2, color, width }],
  truncated,
  bg,
  connectorsOpacity,
  bgColor
}
```

Responsibilities:

- build points in region space, then offset them into the document
- cap total points at **1,200**
- compute per-item size (base + ramp + variance) and clamp it to the region
- clamp every item's centre so the whole shape stays inside the region
- compute colors from solid/gradient/random mode
- build connectors with a separate cap (1,600)
- force a transparent background when drawing into an existing document

### `js/preview.js`

Serializes the plan into an inline SVG string. It uses the same coordinates and
geometry as the renderer, scaled to the preview frame. This is deliberately a
separate renderer from Photoshop; it never touches the document.

The frame is a viewport, not a flat thumbnail: `index.html` layers a measurement
grid, corner brackets, a vignette and a ratio badge around the SVG, and the
artboard paints its own floating shadow (`styles.css`). Transparent documents
get a dark diagonal hatch instead of a checkerboard, so the artwork stays the
brightest thing on screen.

### `js/fx.js`

Pointer feedback shared by both editions. It adds a `.spot` class to interactive
surfaces and writes `--mx` / `--my` custom properties while the pointer moves
inside them; CSS renders the light with a radial gradient, so no element moves or
resizes. Surfaces that do not already use `::after` also get `.spot-edge`, a
one-pixel chromatic hairline in the Photoshop build and a masked conic ring in
the After Effects build (Chromium). A single `MutationObserver` binds controls
that the schema renders later. Touch devices skip all of it.

### `js/render.js`

The Photoshop layer. It contains:

- **Vector generation** — builds batchPlay descriptors for shape layers, strokes,
  fills, groups and opacity
- **Raster generation** — creates polygon selections and fills for complex
  shapes, plus background and connector layers
- **Live rendering** — a fast raster path that draws background, lines and shapes
  into three temporary layers
- **Region resolution** — reads the active document size, selection bounds or
  custom rectangle
- **Cleanup** — removes temporary live layers when appropriate

All document mutation happens inside `core.executeAsModal`. Vector output uses a
single modal with progress and cancellation. Live ticks use short modals and a
serialized queue.

### `js/live.js`

A small debounced scheduler:

- debounces rapid edits (about 170 ms)
- serializes draws so only one live modal is in flight
- re-arms the timer after a draw finishes, including when Live is toggled during
  an in-flight draw
- reports off/syncing/live/error state to the UI

### `js/ui.js`

A tiny reactive store plus schema-driven controls. It renders:

- icon tabs (Layout, Shape, Color, Connect, Output)
- icon grids, sliders, number fields, color fields, toggles, text fields
- the region control with X/Y/W/H fields and **Read from selection**
- keyboard handling for role="button" elements

The schema also defines conditional visibility (`show` predicates) so controls
appear only when relevant.

### `main.js`

Bootstrap and application logic:

- creates the store with defaults
- builds the UI
- schedules previews
- reads Photoshop document size and selection
- handles Generate, reset, live toggle and toasts
- keeps the header chips and preview meta up to date

## Live vs Generate

| | Live | Generate |
| --- | --- | --- |
| Purpose | Fast feedback | Final artwork |
| Output | Raster, temporary | Vector shape layers |
| Layers | Three temporary layers | Named layer group |
| Cap | ~450 shapes / 700 connectors | 1,200 shapes |
| Modal | Short, serialized | Single modal with progress |
| Cleanup | Replaced each tick | Replaces live layers |

Live is intentionally lossy and fast. Generate is the editable result.

## Regions

A region is `{ x, y, w, h }` in document pixels.

- **Canvas** — the full document.
- **Selection** — the active selection bounds, read through batchPlay.
- **Custom** — user-entered rectangle, clamped to the document.

The plan is built at region size and then translated by `(x, y)`. Because layout
math runs in region space, a region behaves exactly like a small canvas. Item
size is capped to `min(region.w, region.h)` and centres are clamped so nothing
spills outside.

## Constraints and Photoshop quirks

- **No `<canvas>`** — the preview is SVG injected as a string.
- **Native buttons are unsafe** — use `div[role="button"]`.
- **No arbitrary path layers** — Photoshop ignores `shape: { _obj: "path" }`;
  complex shapes use polygon selections and fills.
- **One modal per action** — nested modals are not allowed; live ticks are
  serialized through a queue.
- **Shape descriptor limits** — only a subset of geometries map to native shape
  layers; the rest are rasterized.
- **UXP CSS limits** — avoid `gap`, sticky positioning, `clip-path` and complex
  `calc()`.
- **Stable plugin id** — changing `com.mow.gridforge` would create a second
  installed plugin.

## Testing strategy

The test suite runs entirely in Node and targets the data contracts:

1. **Logic tests** — plan shapes, positions, region containment, color modes,
   determinism, caps.
2. **Descriptor tests** — the exact batchPlay commands for each shape/style,
   rotation, connectors, opacity and live geometry.
3. **Live tests** — fake timers to assert debounce, serialization and re-arm.

Photoshop itself cannot be automated in CI, so descriptor tests are the closest
safe proxy. Manual Photoshop smoke tests cover the visual result.

## Extending the panel

To add a control:

1. Add the value and default to the store in `main.js`.
2. Add the control to the tab schema in `js/ui.js`.
3. Consume it in `js/plan.js`.
4. Render it in `js/render.js` (and `js/preview.js` if it affects appearance).
5. Add tests for the new plan/descriptor behaviour.
6. Update `README.md`, `docs/USAGE.md` and `CHANGELOG.md`.
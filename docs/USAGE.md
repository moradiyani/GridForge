# Using GridForge

GridForge builds compositions from points. A **layout** decides where the points
go, a **shape** decides what is drawn at each point, and optional **connectors**
link the points. The same plan feeds both the panel preview and the Photoshop
output, so what you see is what gets generated.

## The panel at a glance

| Area | Purpose |
| --- | --- |
| **Preview card** | A viewport with the composition floating on a lit stage, plus its fit ratio |
| **Header** | Boxed live toggle |
| **Tabs** | Layout, Shape, Color, Connect, Output |
| **Preview chips** | Canvas size, seed, and shape count |
| **Footer** | Reset, progress bar, **Generate grid** |

Click the preview header to collapse or expand the preview. Collapsing it makes
room for longer control lists on small screens. The stage shows a faint
measurement grid and corner brackets, the artboard sits on a soft shadow, and
the bottom-right badge shows the document's aspect ratio. Transparent documents
render as a dark hatch rather than a checkerboard.

### Header controls

- **Live box** — fixed-width header control that toggles live canvas sync. States
  are `Live off`, `Syncing…`, `Live`, and `Error`; the box also shows a short
  error message when Photoshop rejects an update.
- **Reset** — restores all settings to their defaults.

### Footer

- **Generate grid** — bakes the current plan into Photoshop as a named layer
  group. It pauses Live first so the final result is not covered by the
  temporary live layers.
- The thin progress bar tracks generation and live updates.

## Layout tab

### Patterns

| Pattern | Best for | Key controls |
| --- | --- | --- |
| **Grid** | Even rows and columns | Rows, columns, fit, gaps |
| **Stagger** | Brick-like offset rows | Rows, columns, stagger amount |
| **Hex** | Honeycomb packing | Rows, columns per row |
| **Row** | A single horizontal run | Count |
| **Column** | A single vertical run | Count |
| **Radial** | Concentric rings | Rings, items per ring |
| **Spiral** | Archimedean spiral | Count |
| **Scatter** | Loose, organic distribution | Count |

### Shared layout controls

- **Fit to area** — automatically space grid-family items between the margins.
  Turn it off to use explicit **Gap X** and **Gap Y** values.
- **Jitter** — random positional noise applied to every item, as a percentage of
  the local spacing. Use it to break up mechanical regularity.
- **Rotation** — rotates the whole composition from 0° to 360°.
- **Margin** — inset from the edges of the target area, in pixels.
- **Seed** — integer that drives randomness. The same seed and settings always
  produce the same result; a different seed produces a different arrangement.

> Seed values are shown in the preview chip. Note the seed when you find a
> composition you like, so you can reproduce it later.

## Shape tab

### Geometry

Sixteen options, arranged in an icon grid:

| Group | Shapes |
| --- | --- |
| Vector shape layers | Square, Rounded, Circle, Triangle, Diamond, Pentagon, Hexagon, Ring, Bar, Line |
| Raster fills | Star, Cross, Plus, Slash, Asterisk |
| Random | Mixed |

Vector shapes remain editable shape layers in Photoshop: you can change their
fill, stroke, path, or convert them to smart objects. Raster shapes are filled
pixel layers created from polygon selections, which is how GridForge supports
geometries that Photoshop's shape descriptor does not accept directly.

**Mixed** picks a geometry per item, which is useful for texture and confetti
effects.

### Style

- **Fill** — solid shape.
- **Outline** — stroke only, no fill.
- **Both** — fill plus a native shape stroke.

### Shape controls

- **Size** — nominal item size in pixels.
- **Size variance** — random ± percentage applied per item.
- **Size ramp** — gradually scales items across the composition, from small to
  large (or the reverse, depending on the ramp direction).
- **Corner radius** — appears for the rounded rectangle, as a percentage of the
  shape size.
- **Stroke width** — appears for outline/both styles and for the ring.

Items are automatically capped so a single shape can never grow larger than the
target area.

## Color tab

- **Solid** — one color for every item.
- **Gradient** — interpolates **Color 1** to **Color 2** across the layout.
- **Random** — chooses from a curated palette per item, using the seed.

Every color field has:

- A hex value input
- A native color picker
- A row of preset swatches
- An **eyedropper** button that copies the current Photoshop foreground color

**Opacity** applies to the generated shapes and uses native layer opacity, so it
stays editable after generation.

## Connect tab

Connectors are thin lines drawn behind the shapes.

| Mode | Behaviour |
| --- | --- |
| **None** | No connectors |
| **Chain** | A continuous serpentine path through all items |
| **Rows** | Connect neighbours within each row |
| **Cols** | Connect neighbours within each column |
| **Mesh** | Full grid network of horizontal and vertical links |
| **Nearest** | Connect each item to its closest neighbour |

Controls:

- **Line width** and **line opacity**
- **Line color** — **Auto** matches the local shape color, **Custom** uses the
  picker below it

Connector count is capped separately from shape count to keep dense meshes from
freezing Photoshop. If a mode would exceed the cap, the first connections in the
plan are kept.

## Output tab

### Destination

- **New doc** — creates a fresh document using the canvas preset and background
  below.
- **Current** — draws into the active Photoshop document. A document must be
  open. Existing pixels are preserved; the grid is added in its own layer group.

### Area

| Area | Behaviour |
| --- | --- |
| **Canvas** | Use the whole document |
| **Selection** | Use the active Photoshop selection, read automatically |
| **Custom** | Use the X / Y / W / H rectangle entered below |

For **Selection**, press **Read from selection** after changing the selection in
Photoshop. The panel also reads the selection when you choose the mode or press
Generate.

The layout is built at the target area's size, centred inside it, and offset into
place. Every item is clamped so it stays fully inside the area. The preview shows
the area as a dashed rectangle.

### Canvas (new document only)

Presets:

- **1080²** — square social post, 72 ppi
- **16:9** — 1920 × 1080, 72 ppi
- **9:16** — 1080 × 1920, 72 ppi
- **A4** — 2480 × 3508, 300 ppi
- **Custom** — explicit width, height and resolution

Custom sizes are clamped to 16–12000 px.

### Background (new document only)

White, transparent, dark, or a custom color. Background fill is applied only to
newly created documents; it never paints over an existing document.

### Layer group

All generated content is placed in a group with this name. Change it to keep
multiple explorations organised in one document.

### Live preview

The same toggle as the header box. When on:

- **New doc** destination keeps a dedicated **GridForge Preview** document up to
  date.
- **Current** destination updates the active document in place.
- Edits are debounced (about 170 ms) and serialized, so dragging a slider does
  not queue dozens of Photoshop operations.
- Live output is raster for speed and is limited to roughly 450 shapes and 700
  connectors.
- Pressing **Generate** removes the temporary live layers and bakes vector
  layers instead.

## Recipes

### Poster grid

1. Layout → **Grid**, 8 rows × 8 columns, fit on, margin 80.
2. Shape → **Circle**, **Outline**, size 48, stroke 3.
3. Color → **Gradient**, two brand colors.
4. Connect → **Rows**, line width 1, opacity 30%.
5. Output → New doc, **16:9**, group `GridForge / Poster`.

### Editorial texture

1. Layout → **Scatter**, count 180, jitter 35%.
2. Shape → **Mixed**, size 18, variance 60%.
3. Color → **Random**, opacity 70%.
4. Connect → **Nearest**, line width 0.75, auto color, opacity 20%.
5. Generate into the **Current** document inside a selection.

### Product badge

1. Layout → **Radial**, 3 rings × 18 per ring.
2. Shape → **Asterisk**, fill, size 26.
3. Color → **Solid**.
4. Output → Custom 1080², transparent, group `Badge`.

### Live exploration

1. Turn **Live** on with **New doc** as destination.
2. Drag **Size**, **Jitter**, **Rotation**, and the seed.
3. When a variation looks right, press **Generate** to bake editable vectors.
4. Keep the seed chip value if you want to return to the composition later.

## Limits and performance

| Limit | Value |
| --- | --- |
| Shapes per generation | 1,200 |
| Live shapes | ~450 |
| Live connectors | ~700 |
| Rows / columns / rings | 30 |
| Row / column / spiral / scatter count | 240 |
| Canvas size | 16–12,000 px |
| Resolution | 18–1,200 ppi |

If you hit the shape cap, reduce rows/columns or count, or increase margins.
Generating 1,200 vector shape layers is inherently slower than a raster preview;
use Live to explore, then Generate once.

## Keyboard and accessibility

- Every control is reachable with **Tab**.
- Buttons respond to **Enter** and **Space**.
- Sliders support arrow keys and direct numeric entry.
- The preview and live state include text labels, not colour alone.

## Undo

Generation is a single Photoshop operation inside a modal scope, so **Ctrl/Cmd+Z**
removes the generated layer group as one step. Live previews are temporary and
are cleaned up automatically when Live is turned off or Generate is pressed.

# GridForge for After Effects

**GridForge AE** is the motion companion to the [Photoshop plugin](../README.md).
It generates the same procedural grids, patterns and scatter compositions —
but as **editable, animated shape layers** in After Effects, with full control
over entrances, stagger order, easing, looping motion and draw-on connectors.

Every shape is a native shape layer with real keyframes. Nothing is baked to
pixels, and every Generate is a single After Effects undo step.

![Layouts](../docs/screenshots/ae-layout.png)

| Motion | Output |
| --- | --- |
| <img src="../docs/screenshots/ae-motion.png" width="100%"> | <img src="../docs/screenshots/ae-output.png" width="100%"> |

---

## Platform: why CEP (for now)

Adobe's UXP platform reached a **public beta for After Effects in Beta 27.1**
(Nov 2026) with an incomplete API. GridForge AE ships as a **CEP extension**,
which runs on every stable After Effects from **2022 (v22)** through the
current releases, with the full ExtendScript shape/keyframe API available.

CEP remains supported until Adobe's published migration timeline (disabled by
default Dec 2028, removal from new versions starting Dec 2029). The host code
is isolated in one ExtendScript file (`host/gridforge.jsx`) so a future UXP
port only replaces the transport, not the generation logic.

## Requirements

| Requirement | Details |
| --- | --- |
| After Effects | **22.0 (2022) or newer** — 2024 / 2025 / 2026 / 27 Beta tested |
| OS | Windows 10/11, macOS 12+ |
| Install | One-click installer script included in the release zip |

## Installation

### Easiest: one-click installer

1. Download `GridForgeAE-<version>.zip` from the
   [GitHub Releases](../../releases/latest) page and extract it.
2. **Windows:** right-click `Install-GridForgeAE.ps1` → *Run with PowerShell*
   (or `powershell -ExecutionPolicy Bypass -File .\Install-GridForgeAE.ps1`).
3. **macOS:** run `bash ./install-gridforgeae.sh` in Terminal.
4. Fully quit and relaunch After Effects.
5. Open **Window → Extensions → GridForge**.

The installer copies `com.mow.gridforge.ae` into your per-user CEP extensions
folder and enables `PlayerDebugMode` (CSXS.11/12/13) so the open-source,
unsigned panel is allowed to load. Re-running it safely replaces the install.

### Manual install

Copy the `com.mow.gridforge.ae` folder to:

- Windows: `%APPDATA%\Adobe\CEP\extensions\`
- macOS: `~/Library/Application Support/Adobe/CEP/extensions/`

Then enable unsigned panels:

- Windows registry (String value `1`): `HKCU\Software\Adobe\CSXS.11` and
  `CSXS.12`, name `PlayerDebugMode`.
- macOS: `defaults write com.adobe.CSXS.11 PlayerDebugMode 1` (repeat for
  CSXS.12), then `killall cfprefsd`.

Restart After Effects. On newer versions the panel may appear under
**Window → Extensions (Legacy)**.

### Updating / uninstalling

Re-run the installer with a newer zip to update. To uninstall, delete the
`com.mow.gridforge.ae` folder from the extensions directory above. Generated
layers in your projects are ordinary AE content and remain untouched.

## Quick start

1. Open **Window → Extensions → GridForge**.
2. (Optional) click a **Preset** chip: Poster grid, Ripple intro,
   Floating texture, Draw-on network.
3. Pick a **Layout**, **Shape** and **Color** — the preview updates live.
4. In **Motion**, choose an **Entrance** and set duration, stagger and easing.
5. Optionally add a **Loop** and **Connect** lines.
6. In **Output**, choose **New comp** or **Active comp**, then **Generate**.

Press **Generate** to build the layers. Leave **Live sync** on and every edit
rebuilds the GridForge layers in After Effects (debounced). **Clear** (×)
removes only GridForge-generated layers.

## Tabs in detail

### Layout

Identical engine to the Photoshop plugin: grid, stagger, hex, row, column,
radial, spiral, scatter — with margin, jitter, rotation, fit/gap spacing and a
reproducible seed.

### Shape

Sixteen geometries. In AE they map to native shape paths:

| AE path | Shapes |
| --- | --- |
| Rectangle path (Size + Roundness) | Square, Rounded, Bar, Line |
| Ellipse path | Circle, Ring (stroke) |
| Custom path | Triangle, Diamond, Pentagon, Hexagon, Star, Cross, Plus, Slash, Asterisk |

Styles: Fill (fill color), Outline (stroke only), Both. All remain editable
shape layers with their own transform keyframes.

### Color

Solid, Gradient (two colors interpolated across the composition) or Random
(curated palette from the seed), plus opacity and preset swatches.

### Motion

The creative core of the AE edition. Everything is real keyframes — open any
generated layer in the timeline and edit it.

**Entrance** (per shape, animated on the layer transform):

| Entrance | What happens |
| --- | --- |
| None | Shapes appear at base values |
| Fade | Opacity 0 → target |
| Scale | Scale 0 → 100% with a quick fade-in |
| Pop | Scale 0 → overshoot (112%, or 120% with Back easing) → 100% |
| Slide | Rises 170 px from below with a fade (Back adds a slight overshoot) |
| Rotate | Rotates in from −120° while scaling 40% → 100% |
| Bounce | Scale keys 0 → 118 → 88 → 106 → 97 → 100% |

- **Duration** — seconds per item. **Start offset** — shift the whole sequence.
- **Stagger by** — Order (creation index), Row, Column, Distance from centre
  (ripple), or Random (seeded). **Stagger spread** is the total seconds from
  the first to the last item.
- **Easing** — Smooth (AE auto-bezier), Ease out, Ease in, Linear, Back
  (ease-out with overshoot on Pop/Slide).

**Loop motion** runs after each shape's entrance, on the shape **group**
transform — so loops compose with entrances instead of fighting them:

| Loop | Behaviour |
| --- | --- |
| Pulse | Uniform scale oscillation |
| Float | Vertical position oscillation |
| Spin | Continuous rotation (degrees/second) |
| Wave | Vertical squash/stretch oscillation |
| Breathe | Group opacity oscillation |

Loop phase follows the same stagger delay, so waves and pulses travel across
the composition in order. Loops are sampled keyframes (every ~0.05–0.25 s), not
expressions: they render identically everywhere and stay editable in the
timeline. **Loop amount** means %, px, °/s or opacity-% depending on the type.

### Connect

Chain, Rows, Columns, Mesh and Nearest-neighbour lines in a single
“Connectors” shape layer behind the shapes. **Draw-on animation** animates
each line's Trim Paths end over time in sequence — the classic
network-draws-itself effect.

### Output

- **Destination** — **New comp** (creates/reuses a comp by name; re-running
  Generate in the same comp replaces only GridForge layers) or **Active comp**
  (alters the currently open composition; your other layers are preserved).
- **Canvas** presets 1080², 16:9, 9:16, 4K, or custom size; frame rate and
  comp duration (new comps are automatically extended if the animation needs
  more time than the duration you set).
- **Area** — full comp or a custom X/Y/W/H rectangle. Items are clamped fully
  inside the area.
- **Background** — clear (transparent), white, dark or custom; only for new
  comps. Existing comps are never painted over.
- **Layer group** — name prefix for the generated set. All generated layers
  live under a `<group> :: GridForge` null and are marked for safe cleanup.
- **Live sync** — rebuilds in AE as you edit (debounced ~0.9 s).

### Presets

One click applies a full settings recipe (layout, shape, color, motion,
connectors, output):

- **Poster grid** — 8×8 outline-ring grid, row connectors drawing on, fade-in.
- **Ripple intro** — radial asterisk burst, distance-staggered pop with Back
  easing, pulsing loop.
- **Floating texture** — seeded scatter, nearest-neighbour links, slide-in
  entrances and a float loop on a dark comp.
- **Draw-on network** — hex outlines with a mesh that draws itself, breathing
  loop.

## Undo, Live sync and safety

- Every Generate, Live sync and Clear runs inside **one AE undo group**.
  Ctrl/Cmd+Z steps back one whole operation at a time, and Redo replays it —
  native After Effects history, no custom undo stack to drift out of sync.
- Live sync replaces **only** layers GridForge generated (identified by a
  `GridForge` layer comment). Your layers, comps and edits are never touched.
  Each sync is one undo step, so if you drag a slider far, undo a few steps to
  return to the previous sync state.
- Re-running Generate in the same target comp never duplicates layers.

## Limits

| Limit | Value |
| --- | --- |
| Shapes per generation | 600 |
| Connectors per generation | 800 |
| Rows / columns / rings | 30 |
| Canvas (new comp) | 16–7680 px |
| Frame rate | 12–60 fps |
| Comp duration (new comp) | 1–30 s (auto-extended if needed) |

Dense compositions preview statically in the panel (entrance animation in the
SVG preview is capped at 400 shapes) but always generate fully in AE.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Panel not in Window menu | Re-run the installer (PlayerDebugMode), fully restart AE. Check *Extensions (Legacy)* on newer versions. |
| Blank/white panel | Clear CEP cache (`%LOCALAPPDATA%\Temp\cep_cache` / `~/Library/Caches/CSXS/cep_cache`) and relaunch AE. |
| Header pill says “Not in AE” | You opened the HTML in a browser. Open it inside AE instead. |
| “No active composition” | Open a comp first, or switch Output to **New comp**. |
| Nothing appears in the comp | Check the `<group> :: GridForge` null at the bottom of the layer stack; shapes may be outside a custom Area. |
| Live sync floods undo history | That's one step per sync by design. Turn Live sync off while making many small tweaks, then Generate. |
| Loops look stepped | Increase Loop speed refresh by lowering Loop speed (denser sampling), or smooth the sampled keys in the timeline (all loop keys are editable). |

## Development

Structure:

```
extension/
  CSXS/manifest.xml        CEP manifest (bundle com.mow.gridforge.ae, host AEFT)
  client/
    index.html             Panel markup
    styles.css             Panel theme (shared with the Photoshop edition)
    js/CSInterface.js      Minimal CEP bridge (evalScript only)
    js/main.js             State, presets, preview scheduling, host calls, live sync
    js/ui.js               Store + schema-driven controls (6 tabs)
    js/fx.js               Cursor spotlight + chromatic edge feedback
    js/plan.js             State -> AE layer plan (delays, local points, connectors)
    js/preview.js          SVG preview with one-shot entrance choreography
    js/{rng,color,layout,shapes,icons}.js   Shared engines (also used by the PS plugin)
  host/gridforge.jsx       ExtendScript host: shape layers, keyframes, trim, undo groups
installers/                Install-GridForgeAE.ps1 / install-gridforgeae.sh / INSTALL.txt
```

Build and test (from the repository root):

```powershell
node tools/sync-ae-styles.js   # regenerate the AE stylesheet from the shared theme
npm run build:ae          # dist/GridForgeAE-<version>.zip
npm test                  # includes AE logic tests (tools/test-ae-logic.js)
npm run test:ae-live      # REAL After Effects run: generates a comp headlessly
                          # (-noui -r) and asserts layers, keyframes, loops,
                          # trim paths, rebuild and clear. Skips if AE absent.
```

For debugging the panel UI, open it in a browser (preview works; host calls
report “Not in AE”), or use CEP debug mode (`--mixed-context` / remote
debugging on the panel) inside AE. Regenerate shapes after editing
`host/gridforge.jsx` by re-running the installer and restarting AE.

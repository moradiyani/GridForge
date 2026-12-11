# Troubleshooting

Start with the [installation guide](INSTALL.md) if the panel does not appear.
Most rendering issues are caused by the target area, document state or the
shape cap.

## Installation

### The .ccx does nothing when double-clicked

- Make sure **Creative Cloud desktop** is installed and signed in.
- Right-click the file → **Open With → Adobe Creative Cloud**.
- Do not extract the archive; Creative Cloud reads the ZIP directly.
- Install from a terminal with UPIA:

  ```powershell
  & "C:\Program Files\Common Files\Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe" /install "C:\path\to\GridForge-1.2.0.ccx"
  ```

  On macOS, use the path in [INSTALL.md](INSTALL.md#install-on-macos).

### Creative Cloud reports an invalid package

- Re-download the `.ccx` from the official Releases page.
- Verify the SHA-256 against `SHA256SUMS.txt`.
- Make sure the file is not renamed to `.zip` or extracted.
- Confirm you are not trying to install a source folder; a `.ccx` must contain
  `manifest.json` at its root.

### The plugin installs but is missing from the Plugins menu

- Fully quit and reopen Photoshop.
- Confirm Photoshop is **24.0 or newer** (Help → About Photoshop).
- Check both the **Plugins** menu and the **Plugins** panel.
- Make sure only one copy is installed. If you also load the source folder in
  UXP Developer Tool, remove one of them.
- On managed/enterprise machines, ask IT to allow the plugin id
  `com.mow.gridforge`.

### Two GridForge entries appear

Uninstall both through Creative Cloud (or UDT), then install a single `.ccx`.
Do not load the same plugin through UDT and as a packaged plugin at the same
time.

## Panel appearance

### "require is not defined" or a blank page

You are opening `index.html` directly in a browser. The panel must run inside
Photoshop through a loaded/installed plugin. Open **Plugins → GridForge** in
Photoshop.

### The panel is blank inside Photoshop

- Reload the plugin in UXP Developer Tool.
- Check the UDT console for errors and fix the reported file.
- Quit and reopen Photoshop.
- Reinstall the `.ccx` if the package is incomplete.

### Controls overlap or text is clipped

- Resize the panel; the minimum is 300 × 400.
- Collapse the preview card to free vertical space.
- If you are on a very old Photoshop build, update; the panel targets UXP
  Manifest v5.

### Native buttons look wrong

GridForge intentionally uses `div[role="button"]` because Photoshop 27.7+
draws native button chrome above plugin CSS. If a third-party theme or
accessibility tool forces native button styling, disable it for this panel.

## Live preview

### The pill says "Live off"

Live starts off. Click the pill to enable it. In a browser preview the pill
always stays off because Photoshop APIs are unavailable.

### Live does not draw anything

- Open a document if the destination is **Current**.
- Check the **Output → Destination** setting:
  - **Current** updates the active document.
  - **New doc** keeps a separate **GridForge Preview** document.
- Look for the preview document or the temporary layers in the Layers panel.
- Turn Live off and on again to re-arm it.
- If the pill shows **Error**, read the message and fix the document state
  (usually no document or a modal already open).

### Live updates lag or flicker

- Lower the shape count or size.
- Turn off connectors for dense grids.
- Live is capped around 450 shapes / 700 connectors by design.
- Live draws raster layers for speed; press **Generate** for the final vector
  result.

### Live layers disappeared after Generate

Expected. Generate pauses Live, removes the temporary preview layers, and bakes
editable vector layers into a named group. Toggle Live back on to continue
exploring.

### Live draws into the wrong document

Set **Output → Destination → Current** to target the active document, or
**New doc** to use the dedicated preview document. Close documents you do not
want touched.

## Generate

### Nothing happens

- With **Current** destination, open a document first.
- Make sure the panel is focused and no other modal is open in Photoshop.
- Check the layer group at the top of the Layers panel; the result may be hidden
  behind other layers or off-canvas if the region is wrong.
- Reduce the shape count and try again.

### Generation is slow or Photoshop freezes

- Reduce rows/columns/count or shape size.
- Generation is capped at **1,200** shapes; the panel warns when the cap is hit.
- Very large custom canvases (up to 12,000 px) are slower.
- Avoid generating thousands of vector layers repeatedly; group or rasterize
  when you only need the look.

### Shapes are cut off or outside the area

- Check **Output → Area**:
  - **Canvas** uses the whole document.
  - **Selection** uses the active selection; press **Read from selection**.
  - **Custom** uses the X/Y/W/H values.
- Items are clamped inside the area, but a custom rectangle can be partly
  outside the canvas; Photoshop will clip what falls outside.
- Increase **Margin** to keep shapes away from the edges.

### The grid is not centred

Layouts are centred inside the target area. If you use **Custom**, check the
X/Y/W/H values. If you use **Selection**, re-read the selection after changing
it.

### Colors look wrong or everything is one color

- Check the color mode: **Solid** intentionally uses one color.
- **Gradient** needs two different colors.
- **Random** uses the seed; change the seed field for a new palette.
- Opacity below 100% can make shapes blend into the background.

### Shapes look thin or distorted

- The panel preview is scaled down; strokes are accurate at full resolution in
  Photoshop.
- Increase **Stroke width** for outline styles.
- For **Both**, the fill can visually reduce the apparent stroke.

### The result is a pixel layer, not a shape layer

Expected for star, cross, plus, slash and asterisk, and for **Mixed** when it
picks one of those. Native shape layers are used for square, rounded, circle,
triangle, diamond, pentagon, hexagon, ring, bar and line.

### Undo removes everything

Generation is a single modal operation, so one undo removes the generated group.
Live previews are temporary and are not part of the undo history in the same
way.

## Regions and selections

### Selection mode uses the whole canvas

The selection may be empty or not fully committed. Make a selection, return to
the panel and press **Read from selection**. Feathered selections use their
bounding rectangle, not the feathered edge.

### Custom rectangle is ignored

Use **Output → Area → Custom** and enter X/Y/W/H. Values are clamped to the
document and a minimum size.

### Region preview shows a dashed box in the wrong place

The dashed box is the target area in document coordinates. Check X/Y and the
canvas size. For a new document, the canvas size comes from the preset.

## Performance and stability

- Keep the panel at a reasonable size; very small panels force scrolling.
- Close unused documents before generating large compositions.
- If Photoshop becomes unresponsive, wait for the progress bar; generation is
  modal.
- Restart Photoshop after repeated heavy live sessions.

## Getting help

When reporting an issue, include:

- GridForge version (from the release page or `.ccx` filename)
- Photoshop version and whether it is Beta
- Operating system
- Install method (`.ccx`, UPIA or UDT)
- Pattern, shape, color mode, connector, area and seed
- Exact steps to reproduce
- Any error text from the UXP Developer Tool console

Do not include personal or sensitive document content. For security issues, use
the repository's private security reporting instead of a public issue.
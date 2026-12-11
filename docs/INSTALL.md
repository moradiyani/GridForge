# Installing GridForge

GridForge ships as a `.ccx` package. You do **not** need the UXP Developer Tool,
Node.js, or an Adobe developer account to install it. A `.ccx` file is a ZIP
archive that Creative Cloud understands; installing it is a normal double-click.

## Requirements

| Requirement | Details |
| --- | --- |
| Photoshop | **24.0 or newer** (UXP Manifest v5, API version 2) |
| Tested against | Photoshop **Beta 28.2** (2027) and current release builds |
| Creative Cloud | Desktop app installed and signed in |
| OS | Windows 10/11, macOS 12+ (Apple silicon and Intel) |

The panel is designed for both dark and light Photoshop themes and can be
docked or floated.

## Download

1. Open the repository's **Releases** page.
2. Download the latest `GridForge-<version>.ccx`.
3. Optionally download `SHA256SUMS.txt` and verify the file (see below).

Do not rename the file extension. Do not extract the `.ccx`; Creative Cloud
installs from the archive directly.

## Install on Windows

### Method 1 — double-click (easiest)

1. Quit Photoshop (not strictly required, but avoids reload issues).
2. Double-click `GridForge-<version>.ccx`.
3. Creative Cloud opens and shows an install confirmation. Approve it.
4. Start Photoshop and open **Plugins → GridForge**.

If Windows asks which app should open the file, choose **Adobe Creative Cloud**.
If the file was downloaded from the internet, Windows may show a SmartScreen
prompt — choose **More info → Run anyway** only if you downloaded it from the
official Releases page.

### Method 2 — Unified Plugin Installer Agent (UPIA)

Use this when double-click does nothing, or for scripted installation.

```powershell
& "C:\Program Files\Common Files\Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe" /install "C:\path\to\GridForge-1.2.0.ccx"
```

The installer prints a result in the console. A return code of `0` means
success. Restart Photoshop afterwards.

> The UPIA folder is created by Creative Cloud. If it is missing, update the
> Creative Cloud desktop app.

## Install on macOS

### Method 1 — double-click

1. Double-click `GridForge-<version>.ccx`.
2. If macOS does not associate the file, right-click it and choose
   **Open With → Adobe Creative Cloud**.
3. Approve the installation in Creative Cloud.
4. Restart Photoshop and open **Plugins → GridForge**.

If Gatekeeper blocks the download, open **System Settings → Privacy & Security**
and allow the file, or verify the checksum first and use UPIA below.

### Method 2 — Unified Plugin Installer Agent

```bash
"/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent" /install "$HOME/Downloads/GridForge-1.2.0.ccx"
```

For a system-wide install you may need `sudo`. Restart Photoshop afterwards.

## Verify the download (optional)

Every release includes `SHA256SUMS.txt`.

Windows:

```powershell
Get-FileHash .\GridForge-1.2.0.ccx -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

macOS:

```bash
shasum -a 256 GridForge-1.2.0.ccx
cat SHA256SUMS.txt
```

The two hashes must match exactly.

## First run

1. Open Photoshop.
2. Choose **Plugins → GridForge**.
3. If the panel is not listed, fully quit and reopen Photoshop once.
4. Dock the panel wherever it is comfortable, or keep it floating.

The panel starts with a sensible default composition. Press **Generate grid** to
create your first result, or leave **Live** enabled and start changing settings.

## Updating

1. Download the newer `.ccx`.
2. Install it the same way. The stable plugin id (`com.mow.gridforge`) lets
   Creative Cloud replace the previous version.
3. Restart Photoshop.

Your saved settings live only for the current panel session; generated artwork
is ordinary Photoshop content and is unaffected by updates.

## Uninstalling

Use any of these:

- **Creative Cloud desktop** → **Plugins** (or **Marketplace → Manage plugins**)
  → find **GridForge** → **Uninstall**.
- **UXP Developer Tool** → select the plugin → **Remove**.
- Reinstall with UPIA and follow the prompts, or remove the plugin entry from
  Creative Cloud's installed plugins list.

Generated documents and layers remain in your files.

## Install troubleshooting

| Symptom | What to try |
| --- | --- |
| Double-click opens an archive tool | Right-click → **Open With → Adobe Creative Cloud**. Do not extract the `.ccx`. |
| Creative Cloud says the package is invalid | Re-download the file; make sure the download completed and the checksum matches. |
| Nothing happens at all | Install with UPIA using the full path shown above. |
| Install succeeds but no menu entry | Restart Photoshop completely. Confirm Photoshop is 24.0+. Check **Plugins** in both the menu bar and the Plugins panel. |
| "Plugin is not compatible" | Update Photoshop. GridForge requires UXP API version 2. |
| Panel is blank or shows `require is not defined` | You opened `index.html` in a browser. Open the panel inside Photoshop instead. |
| Enterprise-managed machine blocks the install | Ask your IT administrator to allow the plugin id `com.mow.gridforge`; managed environments can block unsigned `.ccx` packages. |
| Two copies appear | Uninstall both, then install once. Do not load the same folder through UDT while a packaged copy is installed. |

## Installing the After Effects edition

The After Effects edition is a CEP extension, installed differently from the
Photoshop `.ccx`:

1. Download `GridForgeAE-<version>.zip` from the Releases page and extract it.
2. Windows: run `Install-GridForgeAE.ps1`. macOS: run
   `bash ./install-gridforgeae.sh`. The installer copies the extension into
   your per-user CEP folder and enables `PlayerDebugMode`.
3. Restart After Effects and open **Window → Extensions → GridForge**.

Full instructions, manual install steps and troubleshooting are in
[after-effects/README.md](../after-effects/README.md).

## For developers

If you want to edit the source and reload instantly, use the UXP Developer Tool
instead of packaging. See [BUILDING.md](BUILDING.md).

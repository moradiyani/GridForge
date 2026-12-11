# GridForge AE — one-click installer (Windows)
# Copies the CEP extension into your per-user CEP extensions folder and
# enables PlayerDebugMode so unsigned (open-source) panels can load.
# Safe to re-run: it replaces the previous install.

$ErrorActionPreference = "Stop"

$BundleId = "com.mow.gridforge.ae"
$Source   = Join-Path $PSScriptRoot $BundleId
$DestDir  = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$Dest     = Join-Path $DestDir $BundleId

if (-not (Test-Path $Source)) {
  Write-Host "Extension folder not found next to this script: $Source" -ForegroundColor Red
  Write-Host "Extract the full GridForgeAE zip first, keep this script beside the com.mow.gridforge.ae folder, then run again."
  exit 1
}

New-Item -ItemType Directory -Force -Path $DestDir | Out-Null
if (Test-Path $Dest) { Remove-Item $Dest -Recurse -Force }
Copy-Item $Source $Dest -Recurse
Write-Host "Installed: $Dest" -ForegroundColor Green

# Enable unsigned CEP panels (CSXS.11 = AE 2022-2024, CSXS.12 = AE 2025+).
foreach ($v in 11, 12, 13) {
  $key = "HKCU:\Software\Adobe\CSXS.$v"
  New-Item -Path $key -Force | Out-Null
  New-ItemProperty -Path $key -Name "PlayerDebugMode" -Value "1" -PropertyType String -Force | Out-Null
}
Write-Host "PlayerDebugMode enabled (CSXS.11/12/13)."

Write-Host ""
Write-Host "Done. Fully quit After Effects, relaunch it, then open:"
Write-Host "  Window > Extensions > GridForge"
Write-Host ""
Write-Host "If the panel does not appear, see INSTALL.txt in this folder."

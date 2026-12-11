#!/usr/bin/env bash
# GridForge AE — one-click installer (macOS)
# Copies the CEP extension into your per-user CEP extensions folder and
# enables PlayerDebugMode so unsigned (open-source) panels can load.
# Safe to re-run: it replaces the previous install.
set -euo pipefail

BUNDLE_ID="com.mow.gridforge.ae"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE="$SCRIPT_DIR/$BUNDLE_ID"
DEST_DIR="$HOME/Library/Application Support/Adobe/CEP/extensions"
DEST="$DEST_DIR/$BUNDLE_ID"

if [ ! -d "$SOURCE" ]; then
  echo "Extension folder not found next to this script: $SOURCE" >&2
  echo "Extract the full GridForgeAE zip first, keep this script beside the $BUNDLE_ID folder, then run again." >&2
  exit 1
fi

mkdir -p "$DEST_DIR"
rm -rf "$DEST"
cp -R "$SOURCE" "$DEST"
echo "Installed: $DEST"

# Enable unsigned CEP panels (CSXS.11 = AE 2022-2024, CSXS.12 = AE 2025+).
defaults write com.adobe.CSXS.11 PlayerDebugMode 1 || true
defaults write com.adobe.CSXS.12 PlayerDebugMode 1 || true
defaults write com.adobe.CSXS.13 PlayerDebugMode 1 || true
killall cfprefsd 2>/dev/null || true
echo "PlayerDebugMode enabled (CSXS.11/12/13)."

echo ""
echo "Done. Fully quit After Effects, relaunch it, then open:"
echo "  Window > Extensions > GridForge"
echo ""
echo "If the panel does not appear, see INSTALL.txt in this folder."

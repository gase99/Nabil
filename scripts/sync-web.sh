#!/usr/bin/env bash
# Copy the web app into the Android project assets (assets/www).
# The Gradle task `syncWebAssets` does the same automatically on build;
# run this script if you open the project in Android Studio without building.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/android/app/src/main/assets/www"
mkdir -p "$DEST"
cp "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/sw.js" "$DEST/"
rm -rf "$DEST/assets"
cp -r "$ROOT/assets" "$DEST/assets"
echo "Web app synced to $DEST"

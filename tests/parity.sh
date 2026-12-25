#!/bin/bash
# Compares the shader with the canvas. Needs a screen with a graphics card and ImageMagick; opens a
# window for a second, so tests/all.sh leaves it out: bash tests/parity.sh [sheet.png]
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
png="${1:-$(mktemp --suffix=.png)}"
QT_FORCE_STDERR_LOGGING=1 timeout 30 /usr/lib/qt6/bin/qml tests/parity.qml -- "$png" 2>&1 | grep -E 'SAVED|water\.js|WaterBar\.qml' || true
half=$(( $(magick identify -format %w "$png") / 2 ))
diff="$(magick "$png" \( -clone 0 -crop "${half}x+0+0" +repage \) \( -clone 0 -crop "${half}x+${half}+0" +repage \) -delete 0 -metric MAE -compare -format '%[distortion]' info:)"
awk -v d="$diff" 'BEGIN { printf "parity: average difference %.2f%% (%s)\n", d * 100, d < 0.006 ? "ok" : "TOO MUCH"; exit !(d < 0.006) }'

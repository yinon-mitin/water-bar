#!/bin/bash
# Runs the real component offscreen: bash tests/render.sh [sheet.png]
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
qml=/usr/lib/qt6/bin/qml; [ -x "$qml" ] || qml="$(command -v qml6 || command -v qml)" || { echo "qml not available; skipped"; exit 0; }
png="${1:-$(mktemp --suffix=.png)}"
out="$(QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software QT_FORCE_STDERR_LOGGING=1 timeout 60 "$qml" tests/render.qml -- "$png" 2>&1)" || { echo "$out"; exit 1; }
if grep -E 'render\.qml|WaterBar\.qml|water\.js|cases\.js' <<<"$out"; then echo "render: warnings above" >&2; exit 1; fi
grep -q 'finished 2 still true' <<<"$out" || { echo "$out"; exit 1; }
[ -s "$png" ] || { echo "no picture"; exit 1; }
echo "render: ok ($png)"

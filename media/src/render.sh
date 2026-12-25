#!/bin/bash
# Makes the README pictures anew from water.js. Needs Chrome or Chromium and ffmpeg.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
chrome="$(command -v google-chrome-stable || command -v chromium)"
t="$(mktemp -d)"; trap 'rm -rf -- "${t:?}"' EXIT
one() { # kind, language
  local d="$t/$1-$2"; mkdir -p "$d/frames"
  "$chrome" --headless=new --no-first-run --user-data-dir="$d/profile" --allow-file-access-from-files --virtual-time-budget=60000 --dump-dom "file://$PWD/render.html?what=$1&lang=$2" > "$d/dom" 2>/dev/null
  python3 -I - "$d" <<'PY'
import base64, re, sys
d = sys.argv[1]
for i, m in enumerate(re.finditer(r"<i>data:image/png;base64,([^<]+)</i>", open(d + "/dom", encoding="utf-8").read())):
    open(f"{d}/frames/{i:04}.png", "wb").write(base64.b64decode(m[1]))
PY
  if [ "$1" = banner ]; then cp "$d/frames/0000.png" "../banner.$2.png"
  else ffmpeg -loglevel error -y -framerate 25 -i "$d/frames/%04d.png" -c:v libwebp_anim -loop 0 -lossless 1 -compression_level 5 "../demo.$2.webp"; fi
}
for l in en ru; do one banner $l & one demo $l & done; wait

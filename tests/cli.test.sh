#!/bin/bash
# bash tests/cli.test.sh
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
t="$(mktemp -d)"; trap 'rm -rf -- "$t"' EXIT
export XDG_CONFIG_HOME="$t/config"
fail() { echo "FAIL: $*" >&2; exit 1; }
cp -r bin WaterBar.qml water.js water.frag.qsb "$t/" ; w="$t/bin/water-bar"; p="$t/my plugin's dir"; mkdir "$p"

"$w" update 2>/dev/null && fail "update with nothing added must fail"
"$w" add "$t/none" 2>/dev/null && fail "add to a missing folder must fail"
"$w" add "$p" >/dev/null; cmp -s water.js "$p/water.js" && cmp -s WaterBar.qml "$p/WaterBar.qml" || fail "add did not copy"
"$w" add "$p" 2>/dev/null && fail "add must not overwrite"
sed -i 's/^var VERSION = .*/var VERSION = "9.9.9"/' "$t/water.js"
"$w" update >/dev/null; grep -qF "dir: 9.9.9" <<<"$("$w" status)" || fail "update did not bring the new version"
echo "// mine" >> "$p/water.js"; sed -i 's/9.9.9/9.9.10/' "$t/water.js"
"$w" update 2>/dev/null && fail "update must report an edited copy"
grep -q mine "$p/water.js" || fail "update overwrote an edit"
[ -z "$(find "$p" -name '.water-bar.*')" ] || fail "leftovers"
echo "cli: ok"

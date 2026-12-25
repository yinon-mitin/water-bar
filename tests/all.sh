#!/bin/bash
# Every check, side by side.
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
node --test --test-reporter=dot *.test.js & a=$!
bash cli.test.sh & b=$!
bash render.sh & c=$!
fresh() { # the compiled shader belongs to its source
  [ -x /usr/lib/qt6/bin/qsb ] || { echo "qsb not available; shader not checked"; return 0; }
  local t rc=0; t="$(mktemp)"; ../bin/build-shader "$t"; cmp -s "$t" ../water.frag.qsb || { echo "water.frag.qsb is stale: run bin/build-shader"; rc=1; }; rm -f "$t"; return $rc
}
fresh & d=$!
rc=0; for p in $a $b $c $d; do wait "$p" || rc=1; done; exit $rc

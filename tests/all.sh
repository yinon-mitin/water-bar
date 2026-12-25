#!/bin/bash
# Every check, side by side.
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
node --test --test-reporter=dot *.test.js & a=$!
bash cli.test.sh & b=$!
bash render.sh & c=$!
rc=0; for p in $a $b $c; do wait "$p" || rc=1; done; exit $rc

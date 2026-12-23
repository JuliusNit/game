#!/bin/sh
# Alle sechs Klassen gleichzeitig simulieren: scripts/strecken/rennsim-alle.sh [Läufe] [Grip]
cd "$(dirname "$0")/../.."; D=$(mktemp -d)
for c in 0 1 2 3 4 5; do node --import ./scripts/strecken/hook.mjs scripts/strecken/rennsim.mjs $c ${1:-3} ${2:-0.6} > $D/$c 2>&1 & done
wait; cat $D/*; rm -r $D

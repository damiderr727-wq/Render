#!/bin/sh
# Mehrere Durchlaeufe nebeneinander, je drei: normal, schwer, leicht ohne Ausweichen, Gegenprobe
cd "$(dirname "$0")/.." || exit 1; T=$(mktemp -d); n=0
for a in "" "" "--schwer schwer" "--schwer leicht --plump" "--plump" "--fehler"; do n=$((n+1)); (timeout 90 node web-tools/durchspielen.mjs $a > "$T/$n" 2>&1; echo "[$a] $(cut -c1-330 "$T/$n" | tr '\n' ' ')") & [ $((n % 3)) = 0 ] && wait; done; wait; rm -r "$T"

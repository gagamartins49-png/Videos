#!/bin/bash
# atalho: tools/ver.sh id1,id2  -> perto.png na pasta $PREV
cd "$(dirname "$0")/.." && lune run tools/exportar.luau "$PREV/d.json" >/dev/null && node tools/previa.mjs "$PREV/d.json" "$PREV" perto "$1"

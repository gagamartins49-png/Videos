#!/bin/bash
# Compila e roda análise de tipos, lint e testes. Precisa de rojo, luau-lsp, selene e lune no PATH e de
# TIPOS=caminho/globalTypes.d.luau (do repositório JohnnyMorganz/luau-lsp).
cd "$(dirname "$0")/.." || exit 1
MAPA=$(mktemp --suffix=.json)
rojo build -o build/RoubeUmDino.rbxlx && rojo sourcemap -o "$MAPA"
echo "== tipos"; luau-lsp analyze --definitions="$TIPOS" --sourcemap="$MAPA" src 2>&1 | grep -v '^\[' ; echo "(fim: ${PIPESTATUS[0]})"
echo "== selene"; selene src
echo "== testes"; for t in tests/*.teste.luau; do lune run "$t" || exit 1; done
rm -f "$MAPA"

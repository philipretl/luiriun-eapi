#!/usr/bin/env bash
# Renderiza a SVG todos los diagramas Mermaid (.mmd) de un directorio de salida
# multiparadigma, usando @mermaid-js/mermaid-cli.
#
# Uso: scripts/render-mmd.sh <multiparadigm-dir>
#   p. ej.  scripts/render-mmd.sh multiparadigm-2026-07-21
#
# Si mermaid-cli no está disponible (sin red / sin Chromium), falla el render de
# ese archivo pero el script continúa y reporta los pendientes al final.
set -uo pipefail

dir="${1:?Uso: render-mmd.sh <multiparadigm-dir>}"
[ -d "$dir" ] || { echo "No existe el directorio: $dir" >&2; exit 1; }

ok=0; fail=0; found=0
while IFS= read -r -d '' mmd; do
  found=1
  svg="${mmd%.mmd}.svg"
  if npx -y @mermaid-js/mermaid-cli -i "$mmd" -o "$svg" >/dev/null 2>&1; then
    echo "✓ $svg"
    ok=$((ok + 1))
  else
    echo "✗ $mmd  (render falló; deja el .mmd y reintenta con mermaid-cli)" >&2
    fail=$((fail + 1))
  fi
done < <(find "$dir" -type f -name '*.mmd' -print0)

[ "$found" -eq 1 ] || { echo "No se encontraron .mmd en $dir"; exit 0; }
echo "Render: $ok ok, $fail pendientes."
[ "$fail" -eq 0 ]

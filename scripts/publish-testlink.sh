#!/usr/bin/env bash
# Testlink aktualisieren (Regel 8 in CLAUDE.md).
# Holt den neuesten main, baut die Einzeldatei und legt sie für das Projekt ab.
# Danach als neue Version DESSELBEN Artifacts veröffentlichen (nie ein neues!):
#   Testlink: https://claude.ai/artifact/Li89AJ3BfDJi9px1VFH7Xi
#   Slug:     9f9b879b-a46f-4700-acd1-8d4a47a3392d
#   1. get_artifact(slug) -> version
#   2. list_files(slug)
#   3. publish_files(slug, base_version=version, files=[{as:"index.html", path:<Pfad unten>}], label="main <commit>")
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Abbruch: ungespeicherte Änderungen. Erst committen und auf main pushen." >&2
  exit 1
fi

git fetch origin main
git checkout --detach origin/main
COMMIT=$(git rev-parse --short HEAD)

[ -d node_modules ] || npm ci
npm run build:single

OUT="$(pwd)/dist-single/index.html"
if [ -d /mnt/project-files/prototyp ]; then
  cp "$OUT" /mnt/project-files/prototyp/index.html
  cp "$OUT" /mnt/project-files/prototyp/voxel-drift-city.html
  echo "Kopie: /mnt/project-files/prototyp/index.html"
fi

echo
echo "Gebaut von main $COMMIT: $OUT"
echo "Jetzt veröffentlichen: publish_files auf Slug 9f9b879b-a46f-4700-acd1-8d4a47a3392d, label \"main $COMMIT\"."
git checkout - >/dev/null 2>&1 || true

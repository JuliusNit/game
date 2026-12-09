# 2026-12-09 – Testlink immer aktuell

## Gewünscht
Julius: „mache es so das der testlink immer das aktuellste spiel ist“.

## Umgesetzt
- Neuesten `main` (c94900e, Sounds Teil 2) gebaut (`npm run build:single`) und als neue Version desselben Artifacts veröffentlicht (Slug `9f9b879b-a46f-4700-acd1-8d4a47a3392d`, Version `1796824389-b00e`). Kopie unter `/mnt/project-files/prototyp/index.html` und `voxel-drift-city.html`.
- Regel 8 in `CLAUDE.md` (steht auch in den Projektregeln): nach jedem Push auf `main` neue Version desselben Testlinks, vorher neuesten `main` holen.
- `scripts/publish-testlink.sh`: holt `origin/main`, baut, kopiert in den Projektordner, gibt Commit und Slug für `publish_files` aus.

## Offen / Hinweise
- Das Veröffentlichen selbst geht nur über das Artifact-Werkzeug der Claude-Session (`get_artifact` → `list_files` → `publish_files` mit `base_version`), nicht automatisch per GitHub Action. Jeder Thread muss es nach seinem Push ausführen.
- Läuft ein anderer Thread gleichzeitig: `base_version` verhindert stilles Überschreiben; bei Konflikt neu holen, neu bauen, neu veröffentlichen.

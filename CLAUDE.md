# Regeln für dieses Repo (Voxel Drift City)

Diese Regeln gelten für jede Claude-Session auf diesem Repo. Antworte Julius auf Deutsch.

1. **Session-Zusammenfassung:** Am Ende jeder Session eine Zusammenfassung als Datei unter `docs/sessions/JJJJ-MM-TT-thema.md` anlegen (was gewünscht war, was umgesetzt wurde, was offen ist), damit andere Sessions darauf aufbauen können.
2. **Kernidee pflegen:** `docs/kernidee.md` enthält die Kernidee des Spiels und wird nach jeder Session aktualisiert und angepasst.
3. **Änderungen in der README:** Jede Änderung wird in `README.md` im Abschnitt „Änderungen“ eingetragen (neueste oben, mit Datum, kurze Stichpunkte).
4. **Alles landet auf `main`:** Fertige Änderungen werden auf den Haupt-Branch `main` gebracht (Arbeits-Branch nach `main` mergen), damit Julius' lokaler Clone immer den aktuellen Stand hat.

5. **Feinheit von Gegenständen (feste Regel):** Welt und Gegenstände haben **16 Voxel pro Meter (0,0625 m)**. Große Flächen wie Wände und Boden bekommen Pixel-Texturen in genau dieser Auflösung (1 Pixel = 0,0625 m). Gröber ist nur als Detailstufe (LOD) in der Ferne erlaubt. **Spielerautos sind feiner (Julius, 2026-12-09):** Karosserie und alles, was an der Karosserie hängt oder in Wagenfarbe ist (Bodykit, Schweller, Kotflügel, Spoiler/Flügel, Hauben), hat **24 Voxel/m**; eigenständige Bauteile (Motor, Turbo, Kompressor, Ansaugung, Auspuff, Nitro, Fahrwerk, Getriebe) haben **32 Voxel/m**; **Räder/Felgen 48 Voxel/m** (2026-12-08), die Tiefe der Felgenfront bleibt 1 Auto-Voxel. Alles, was (noch) abweicht, steht in `docs/objekte-aufloesung.md` unter „Abweichungen“ und wird dort beim Angleichen abgehakt.

6. **Erst prüfen, dann melden (Julius hat keine Energie, ständig zu korrigieren):** Alles, was im Vorbild 3D ist, echt 3D bauen, nichts schwarz aufmalen, nicht raten. Vor jeder Meldung selbst aus mehreren Winkeln (vorne, schräg vorne links/rechts, Seite, oben) rendern und mit der Vorlage abgleichen, bis Position, Größe und Form aus jedem Winkel übereinstimmen. Lücken, Stufen und schwebende Voxel selbst suchen und beheben. Erst melden, wenn es stimmt, und die Vergleichsbilder mitschicken.

7. **Räder sind das Niedrigste (feste Regel):** Nichts am Auto (Unterboden, Ölwanne, Getriebe, Auspuff, Tank, Bodykit, Schweller usw.) darf an den Boden kommen. Bei jedem Auto, jeder Tuningstufe und dem tiefsten Fahrwerk bleiben mindestens 3 cm Luft (`MIN_CLEAR` in `src/carModel.js`). Nach Änderungen an Autos/Teilen nachmessen (tiefster Karosserie-Punkt gegen tiefsten Radpunkt).

8. **Testlink immer aktuell:** Nach jedem Push auf `main` wird der aktuelle Build als neue Version **desselben** Testlinks veröffentlicht (https://claude.ai/artifact/Li89AJ3BfDJi9px1VFH7Xi, Slug `9f9b879b-a46f-4700-acd1-8d4a47a3392d`), nie als neues Artifact. Vorher den neuesten Stand von `main` holen, damit kein Thread den Stand eines anderen überschreibt. Ablauf: `scripts/publish-testlink.sh` (holt main, baut, legt eine Kopie in `/mnt/project-files/prototyp/`), dann `get_artifact` → `list_files` → `publish_files` mit `base_version` und Label `main <commit>`.

## Technik in Kürze
- Vite + Three.js, alles prozedural (Voxel), Sounds per WebAudio, Spielstand in localStorage.
- `npm run dev` zum Testen, `npm run build:single` erzeugt eine einzelne HTML-Datei in `dist-single/`.
- Aufbau der Dateien: siehe Tabelle in `README.md`.

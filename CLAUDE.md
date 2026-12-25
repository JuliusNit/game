# Regeln für dieses Repo (Voxel Drift City)

Diese Regeln gelten für jede Claude-Session auf diesem Repo. Antworte Julius auf Deutsch.

1. **Session-Zusammenfassung:** Am Ende jeder Session eine Zusammenfassung als Datei unter `docs/sessions/JJJJ-MM-TT-thema.md` anlegen (was gewünscht war, was umgesetzt wurde, was offen ist), damit andere Sessions darauf aufbauen können.
2. **Kernidee pflegen:** `docs/kernidee.md` enthält die Kernidee des Spiels und wird nach jeder Session aktualisiert und angepasst.
3. **Änderungen in der README:** Jede Änderung wird in `README.md` im Abschnitt „Änderungen“ eingetragen (neueste oben, mit Datum, kurze Stichpunkte).
4. **Alles landet auf `main`:** Fertige Änderungen werden auf den Haupt-Branch `main` gebracht (Arbeits-Branch nach `main` mergen), damit Julius' lokaler Clone immer den aktuellen Stand hat.

5. **Feinheit von Gegenständen (feste Regel):** Welt und Gegenstände haben **16 Voxel pro Meter (0,0625 m)**. Große Flächen wie Wände und Boden bekommen Pixel-Texturen in genau dieser Auflösung (1 Pixel = 0,0625 m). Gröber ist nur als Detailstufe (LOD) in der Ferne erlaubt. **Spielerautos sind feiner (Julius, 2026-12-09):** Karosserie und alles, was an der Karosserie hängt oder in Wagenfarbe ist (Bodykit, Schweller, Kotflügel, Spoiler/Flügel, Hauben), hat **24 Voxel/m**; **Auch Leuchten, Kennzeichen, Embleme, Kühler im Serien-Einlass, Türgriffe und Blechfugen: 24, feiner sind nur Tuningteile und Räder (Julius, 2026-12-24)**; eigenständige Bauteile (Motor, Turbo, Kompressor, Ansaugung, Auspuff, Nitro, Fahrwerk, Getriebe) haben **32 Voxel/m**; **Räder/Felgen 48 Voxel/m** (2026-12-08), dünne Auspuffrohre (Hochrohre, Straight Pipe) ebenfalls 48 Voxel/m, Zoomies 32 (2026-12-18), die Tiefe der Felgenfront bleibt 1 Auto-Voxel. **Neue Welt (Julius, 2026-12-10):** Gelände und alle Bauwerke (Brücken, Pfeiler, Tunnel, Galerien) sind echte Voxel mit **24 Voxeln/m**; nur die Straßenflächen (Fahrbahn, Gehweg, Markierungen) bleiben glatt. Gröber nur als Detailstufe in der Ferne (ab 64 m 8/m, ab 160 m 4/m; auf dem Handy ab 40 m und 100 m, Julius 2026-12-25). Pixel-Texturen bleiben 16 px/m. **Garage (Julius, 2026-12-20):** Raum, Einrichtung, Rolltor und Hebebühne in **24 Voxeln/m**, alle Möbel in echten Metermaßen. **Figuren (Julius, 2026-12-20):** Spielfigur, Fußgänger und alle Menschen (`buildPerson`) in **24 Voxeln/m**. Alles, was (noch) abweicht, steht in `docs/objekte-aufloesung.md` unter „Abweichungen“ und wird dort beim Angleichen abgehakt.

6. **Erst prüfen, dann melden (Julius hat keine Energie, ständig zu korrigieren):** Alles, was im Vorbild 3D ist, echt 3D bauen, nichts schwarz aufmalen, nicht raten. Vor jeder Meldung selbst aus mehreren Winkeln (vorne, schräg vorne links/rechts, Seite, oben) rendern und mit der Vorlage abgleichen, bis Position, Größe und Form aus jedem Winkel übereinstimmen. Lücken, Stufen und schwebende Voxel selbst suchen und beheben. Erst melden, wenn es stimmt, und die Vergleichsbilder mitschicken.

7. **Räder sind das Niedrigste (feste Regel):** Nichts am Auto (Unterboden, Ölwanne, Getriebe, Auspuff, Tank, Bodykit, Schweller usw.) darf an den Boden kommen. Bei jedem Auto, jeder Tuningstufe und dem tiefsten Fahrwerk bleiben mindestens 3 cm Luft (`MIN_CLEAR` in `src/carModel.js`). Nach Änderungen an Autos/Teilen nachmessen (tiefster Karosserie-Punkt gegen tiefsten Radpunkt).

8. **Testlink immer aktuell:** Nach jedem Push auf `main` wird der aktuelle Build als neue Version **desselben** Testlinks veröffentlicht (https://claude.ai/artifact/Li89AJ3BfDJi9px1VFH7Xi, Slug `9f9b879b-a46f-4700-acd1-8d4a47a3392d`), nie als neues Artifact. Vorher den neuesten Stand von `main` holen, damit kein Thread den Stand eines anderen überschreibt. Ablauf: `scripts/publish-testlink.sh` (holt main, baut, legt eine Kopie in `/mnt/project-files/prototyp/`), dann `get_artifact` → `list_files` → `publish_files` mit `base_version` und Label `main <commit>`.

9. **Cache-Lesen klein halten (Julius, 2026-12-09):** Jeder Tool-Aufruf liest den ganzen bisherigen Verlauf erneut aus dem Cache. Also: so wenige Runden und so wenig Verlauf wie möglich.
   - **Weniger Runden:** Unabhängige Aufrufe parallel in eine Nachricht; mehrere Befehle in einen Bash-Aufruf (`&&`); Edits sammeln statt einzeln probieren.
   - **Gezielt lesen:** Erst `grep -n`, dann nur den Bereich lesen (`offset`/`limit`, `sed -n`). Große Dateien (`src/carModel.js` usw.) nie ganz lesen, nichts doppelt lesen, nach Edit nicht zur Kontrolle neu lesen.
   - **Kurze Ausgaben:** Befehle mit `| tail`/`| head`/`-q`; keine Build-Logs, Diffs oder JSON-Dumps in voller Länge. Messwerte per Skript ausrechnen und nur das Ergebnis ausgeben.
   - **Bilder sparsam:** Renders/Screenshots kosten viel. Mehrere Winkel (Regel 6) in **ein** zusammengesetztes Bild (Raster) packen, kleine Auflösung bzw. `scale` 0.5; erst prüfen per Zahlen (Messskript), Bild nur zur Endkontrolle.
   - **Breite Suche auslagern:** Wenn viele Dateien durchsucht werden müssen, einen Explore-Subagenten nutzen, der nur das Ergebnis zurückgibt.
   - **Neue Aufgabe = neue Session:** Nicht verwandte Themen nicht im langen Verlauf weitermachen; bei langem Verlauf `/compact` vorschlagen.
   - **Kurz antworten:** Keine Wiederholung von Code oder Plänen im Text.

## Technik in Kürze
- Vite + Three.js, alles prozedural (Voxel), Sounds per WebAudio, Spielstand in localStorage.
- `npm run dev` zum Testen, `npm run build:single` erzeugt eine einzelne HTML-Datei in `dist-single/`.
- Aufbau der Dateien: siehe Tabelle in `README.md`.

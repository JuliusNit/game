# 2026-12-18 – Die neue Welt ist die Spielwelt

## Gewünscht
Julius: „mach die neue Map die echte Map des Spiels“.

## Umgesetzt
- **Spiel startet in der neuen 1280-m-Welt.** `main.js` baut `SpielWelt` statt `World`; die alte Welt nur noch mit `?altwelt` in der Adresse (`NEUWELT`-Schalter oben in `main.js`).
- **Neu: `src/neuwelt/spiel.js` (`SpielWelt`)**, eine Hülle um `NeuWelt` + `buildHouses` mit der Schnittstelle der alten World:
  - `topAt(x, z, y)`: Boden aus einem 1-m-Raster (Fahrbahn `gy`, Höfe `paveAt`/`yardH`, Gehweg +15 cm Bordstein, bilinear ohne Mischen über Stufen > 0,6 m). Darüber bis zu 4 Ebenen je Zelle: Brücken/Highway/Rampen (Deck), offene Einschnitte, überdeckte Tunnel. Ein Deck zählt, wenn das Auto höchstens 1,5 m darunter ist. In Zellen mit offenem Einschnitt gibt es kein Gelände darüber.
  - Brüstungen und Mittelschutzwand des Highways auf einem 0,5-m-Raster (`rail`, Deckhöhe·10+1), direkt außerhalb von half+walk. Wo ein anderes Deck auf gleicher Höhe bis 2,5 m daneben liegt (Einfädelstreifen), keine Brüstung, die Lücke wird Fahrbahn. Wo eine andere Fahrbahn über eine Brüstung läuft, wird sie gelöscht.
  - Häuser als Wände auf dem 0,5-m-Raster (`fine`): Grundrisse aus `markPoly` (neu: `footprints` in `haeuser.js`), Kanten `E` der Mittel-/Hochhäuser, Garagenbauten (`gar`), Bankhaus. Pfeiler aus `W.piers`.
  - `isRoad`, `isWater`, `deckAt`, `graph` (Straßen am Boden inkl. Tunnel/Brücken, Kreisel aus `RINGS`, Ampelphasen wie `world.js`), `hwPath` (Highway H, Spuren 2,9/8,2 m), `roadPoints`, `farPoints`, `places`, `lamps`, `minimapCanvas` (auf 1 m/px hochskaliert), `updateStreaming` (erstes Bild nur 70 m im Hauptthread, Rest Worker), `preload` (Kacheln um die Garage, solange man in der Garage ist).
- **Orte:** Garage = Startgarage im Hinterhof (x 424 / z 308), dazu 3 Tuning-Läden und 2 Autohäuser aus `orte.js`.
- **Angepasst:** `nav.js` (Weltgröße und Bodenhöhe je Zelle aus der Welt), `traffic.js` (Weltgröße, Highway-Spuren aus der Welt), `citygen.js` (`buildGraph`: keine Kreuzung, wo sich zwei Straßen mit > 2,5 m Höhenunterschied kreuzen), `main.js` (Nacht schaltet `NEON`, Fußgänger überall, 60 Stadtautos).
- **Aus in der neuen Welt** (fest an die alte Karte gebunden): Straßenrennen/Drift-Strecken (`racepool.js`), Drag-Rennen, Bahn mit Zug, Kakteen, Landmarken, Barrieren, Straßenmarkierungs-Overlay und Props der alten Welt.
- **Geprüft:** Raycast von oben gegen die gerenderten Kacheln an Hof, Brücke 5, Kreisel 7/5, Hafen, Tunnel 16, Galerie, Kleeblatt 8, Trompete 7: Fahrbahnen im Mittel 3–7 cm, Gehwege ~10 cm, Abweichungen > 0,25 m fast nur Überhänge, Treppen, Brüstungshöhe (0,9 statt 1,2 m). Wände: waagrechte Strahlen auf 0,6 m Höhe gegen 26 Hauskanten, Kollision ±0,3 m. Fahrtests: Highway geradeaus (Höhe 25 m bleibt), Rampe in den Einschnitt von Allee 16 (folgt der Fahrbahn, Wand am Knick bremst). 90 Verkehrsautos (68 Stadt, 22 Highway), 89 auf der Fahrbahn. Polizei spawnt und folgt. Garage rein/raus, Nacht ohne Fehler. Einzeldatei-Build läuft (4 Worker).

## Offen
- Straßenrennen, Drift-Strecken und Drag-Rennen brauchen eigene Strecken in der neuen Welt (Hafen-Containergassen, Galerie, Tunnel, Kleeblätter).
- Bahn mit Zug auf dem Viadukt, Bank, Möbelhaus, Waffenladen (Orte), Makler ist nur Optik.
- Werkhallen und Garagen sind noch massiv (nicht durchfahrbar). Zäune, Laternen, Bäume, Container und Kran haben keine Kollision.
- Verkehr wendet an Straßenenden am Kartenrand (Straße 11 bei z ≈ 0) sichtbar.
- Ladezeit: Welt + Häuser ~5 s im Hauptthread.

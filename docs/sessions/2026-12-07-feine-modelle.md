# Session 2026-12-07 (6) – Feine Modelle statt grober Blöcke

## Wunsch
1. Liste der Objekte (Brücke, Gelände, Garage …), die im echten Leben variieren, sortiert nach hoher und grober Auflösung (Auslöser: rotes 1-m-Brückengeländer neben feiner Ampel).
2. Danach: scharfe Modelle in verschiedenen Arten, so fein wie das Auto, und die alten ersetzen.

## Umgesetzt
- **Liste:** `docs/objekte-aufloesung.md` (grob 1 m / 0,5 m, mittel 0,25 m, fein 0,125 / 0,0625 m, jeweils mit „variiert im echten Leben“ und Vorschlag).
- **Geländer und Leitplanken** (`src/barriers.js`, 0,125 m, Instancing):
  - Die Welt (`src/world.js`) setzt an diesen Stellen nur noch unsichtbare Kollisionsblöcke (`B.INVIS`, 2 hoch wie vorher) und merkt sich Position, Höhe und Art in `world.barriers`.
  - Brücken: 3 Bauarten (grünes Stahlgeländer mit Stäben, Steinbalustrade mit Docken, rotes Fachwerk mit Andreaskreuzen). Beide Seiten einer Brücke bekommen dieselbe Art (Brückenzellen im Umkreis von 20 m gebündelt).
  - Highway und breite Zufahrten (`guard: 2`): Betonschutzwand mit Fuge und Rückstrahler.
  - Bergstraße und Rampen (`guard: 1`): Stahlschutzplanke mit W-Profil (kommt aktuell nur an Abbruchkanten vor; in der jetzigen Welt 0 Stück).
  - Laufrichtung je Segment aus den Nachbarzellen (Hauptachse), Mitte auf die ausgeglichene Linie geschoben, Länge gestreckt: Kurven und Diagonalen schließen ohne Sägezähne an.
- **Garage** (`src/garage.js`) komplett von 0,5 m auf 0,125 m: Ziegel mit Fugen und Farbvarianten, Dehnfugen/Riss/Ölfleck im Betonboden, Fliesen mit Fugen, Rolltor mit Lamellen, Schienen und Kasten, Deckenträger, Lampen je Stufe (Glühbirne am Kabel, Leuchtstoffröhren, LED-Panels), Pixel-Poster 16×20 mit Auto-Motiv, Werkbank (Schraubstock, Schubladen, Hammer, Schraubendreher), Lochwand mit Schraubenschlüsseln/Hammer/Säge, Werkzeugwagen auf Rollen, 2-Säulen-Hebebühne mit Tragarmen, Kompressor, Reifenstapel, Ölfass, alte Couch mit Kissen, Ledersofa mit Steppnähten und Couchtisch (Tasse, Zeitschrift), Hantelbank, Kurzhanteln, Matte, Rack mit Langhantel, Boxsack an Kette.
- Geprüft im Browser (Garage auf höchster Stufe, alle drei Brückenarten, Betonwand in der Kurve), `npm run build` ok.

## Offen
- Punkte 3 und 4 der Liste: Fassadendetails (Fenster, Simse, Rinnen) und Gelände-Deko (Steine, Grasbüschel, Schilf).
- Brückenkörper/Pfeiler sind noch 1 m.
- An Brückenenden mit Höhensprung sitzen einzelne Segmente leicht versetzt.

# 2026-12-18 – Rennen und Drift-Strecken in der neuen Welt

## Gewünscht
Seit die 1280-m-Karte die Spielwelt ist, waren Straßenrennen, Drift-Strecken und Drag abgeschaltet, weil der alte Pool (`src/racepool.js`) an Koordinaten der 640-m-Welt hängt. Aufgabe: eigener Pool von etwa 30 Strecken für die neue Welt (Hafen mit Containergassen, Galerie 31, Tunnel Allee 16, Highway über Kleeblätter 8/26 und Trompeten 6/7, Brücken, Kreisel), `StreetRaces` in der neuen Welt wieder einschalten, 3 Angebote auf der Karte, mit Messung und Bildraster belegt.

## Umgesetzt
- `src/neuwelt/strecken.js`: 36 Strecken (20 Rennen, 16 Drift-Strecken), Format wie `racepool.js`. Der Highway hat nur in Richtung Nord/Ost an jedem Knoten Auf- und Abfahrten, daher laufen alle Highway-Strecken in diese Richtung. Containergassen-Parcours (`HAFEN_COURSE`, 2 Runden), 6 Kreisel.
- `SpielWelt.network()` füllt `world.ramps` aus den Rampen-Straßen (Fahrtrichtung, Auf/Ab, Highway-Richtung, Anschlusspunkt). `racepool.buildRoute` nimmt Highway-Enden auch als Rampe `{ ramp: i }` und fährt mittig auf der Richtungsfahrbahn (`world.hwLanes`).
- `StreetRaces` nimmt den Pool aus `ctx.pool`; `buildCourse` nimmt einen eigenen Parcours aus `spot.def`. `main.js` erzeugt `StreetRaces` in beiden Welten.
- Container im Hafen sind feste Hindernisse (`SpielWelt.collision`).
- Navi (`src/nav.js`): Ebenenwechsel auch am Brückenkopf (das Deck schließt stufenlos an die Fahrfläche der Nachbarzelle an), halbe Deck-Zellen am Brückenkopf zählen. Bodenebene: Höhe läuft stetig vom vorigen Punkt weiter (vorher immer die unterste Fläche, so landete die Route in Galerie/Tunnel). Der überdeckte Allee-16-Tunnel ist für die Navi eine eigene Ebene (`deckF`), Übergang an den Portalen.
- `welt.js pierBlocked`: kein Pfeiler mehr in die eigene, tief darunter liegende Spur (Kleeblatt-8-Abfahrt unterquert sich selbst; der Pfeiler stand in der unteren Spur).
- Prüfung: `scripts/strecken/messen.mjs` (Node, mit `--import ./scripts/strecken/hook.mjs`): alle 36 Strecken 0 % neben der Fahrbahn, keine Höhensprünge, keine Wand im Fahrweg. Im Browser: KI-Gegner fahren alle 20 Rennen mit echter Physik ins Ziel, alle 16 Drift-Strecken ohne Strafen und ohne „Strecke verlassen“ durchfahren, Start und Ergebnis-Dialog funktionieren. Bildraster: `scripts/strecken/raster.mjs` (playwright-core, 5 Winkel je Strecke, Streckenlinie magenta).

## Offen
- Drag-Rennen in der neuen Welt (`src/dragrace.js` hängt an der alten Dragstrip).
- Gegenrichtung des Highways hat nur am Kleeblatt 8 Rampen; mehr Highway-Strecken gingen erst mit weiteren Rampen.
- Navi: Straßen, die eine Galerie kreuzen, liegen weiter in einer gemeinsamen Bodenebene; die Höhe stimmt jetzt, aber die Wegsuche selbst kennt dort keine zwei Ebenen.

## Bilder
- `bilder/2026-12-18-strecken-raster1.jpg`: Containergassen, Trompete 6, Kleeblatt 26/8, Kreisel 4/5, Tunnel, Galerie (Übersicht, 5 Winkel, Strecke magenta, verdeckt halbdurchsichtig)
- `bilder/2026-12-18-strecken-raster2.jpg`: Nahaufnahmen Tunnelkurve, Galerie Ein-/Ausfahrt, Kleeblatt-8-Abfahrt, Trompete 7, Straße 32/Boulevard 5 über den Fluss

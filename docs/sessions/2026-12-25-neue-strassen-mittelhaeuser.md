# 2026-12-25 – Neue Straßen, überall Mittelhäuser

## Gewünscht
Julius (Kartenbild mit grünen Linien): „mach aus allen bereichen mit kleinen häusern mittelgroße häuser, die grünen linien neue straßen, wenn sie weiterführungen von alten sind, dann die breite übernehmen, sonst vierspurig“.

## Umgesetzt
- **Straßen** (`src/neuwelt/layout.js`):
  - Weiterführungen in alter Breite: Boulevard 6 gerade bis Straße 20 (Ostast heißt jetzt `6o`), S1045 nach Westen bis Boulevard 6, Straße 13 bis Straße 28 (`13s`), N1060 bis in die Kurve der Straße 23 (dort war eine Lücke).
  - Neu und vierspurig: Allee 39 (z 973, Küstenstraße bis Auffahrt Trompete 6), Allee 40 (x 160, Allee 39 bis Straße 20).
- **Häuser** (`src/neuwelt/haeuser.js`): Zone `low` wird `mid`. Große Blöcke behalten innen Wohngassen (Häuser mit 3–4 Geschossen) oder den Gewerbehof. Bauernhöfe auf dem Land bleiben. Die zwei kaufbaren „Häuser mit Garage“ (`HAUS_GARAGEN`) bleiben als einzige kleine Häuser.
- **Portalpfeiler** (`welt.js` `portalCols`): Wo eine Straße schräg unter dem Highway läuft, stehen die Stützen neben der Straße. Kollision dazu in `spiel.js`.
- **Behobene Fehler:** Häuserzeilen fielen an langen Kanten weg, wenn ein Ende schräg oder eng war; der Hof-Asphalt übermalte auf der Karte Gewerbehallen; Grasfleck zwischen zwei Einmündungen (`medianOk`).
- Neue Werkzeuge: `tools/kartenbild.mjs` (Draufsicht als PNG), `tools/garagenweg.mjs` (kommt man mit dem Auto zu jedem Ort?).

## Geprüft
- Neue Straßen: kein Messpunkt neben der Fahrbahn, keine Stufen, Navi findet alle. Alle Strecken aus `messen.mjs` liegen auf der Fahrbahn, Längen höchstens 6 m anders.
- Läden und Garagen erreichbar (die Startgarage auf dem Plateau kann das Werkzeug nicht prüfen, vorher wie nachher).
- Im Spiel: Verkehr, Ampeln und Fußgänger auf dem neuen Boulevard, rund 49 fps am PC, keine Konsolenfehler.
- Bilder: `bilder/2026-12-25-neue-strassen-*.`

## Offen
- Auf dem Handy nicht gemessen; es stehen etwa doppelt so viele Mittelhäuser wie vorher.
- Einzelne kurze Lücken in Zeilen direkt neben Highway-Parkplätzen.
- Ein Makler, die Hausgaragen und die Gewerbe-Garagen stehen bis etwa 20 m neben ihrem alten Platz.

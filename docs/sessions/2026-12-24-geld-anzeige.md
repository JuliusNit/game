# Geld-Anzeige und Verdienst pro Nacht (2026-12-24)

## Gewünscht
- Kontostand sichtbar, wenn man auf Pause drückt, oben links.
- Das Plus neben dem Kontostand nach einem Sieg schöner und prägnanter.
- Ziel: Mit dem Geld einer Nacht etwa 2 Teile kaufen können. Erst nur ausrechnen, nichts ändern.

## Umgesetzt
- Pause: `#p-money` (Bargeld, darunter Bank, wenn etwas drauf ist).
- Ergebnis-Fenster: `src/geldblock.js` für Straßenrennen, Drag und Drift; bei niedrigem Bildschirm einzeilig, 12 Fahrer passen ohne Scrollen (844 × 390).
- Einblendung beim Fahren: Betrag als eigenes Feld `#money-d`.

## Rechnung (nichts am Spiel geändert)
- Uhr: 1 Spieltag = 20 echte Minuten, 12 Stunden Nacht = 10 Minuten. Annahme (nicht gespielt): etwa 3 Minuten je Rennen mit Anfahrt und Polizei, also 3 Rennen pro Nacht, davon 2 Siege.
- Teile (MX-5, 102 Kaufteile): Median 1.600 €, Leistungsteile 2.250 €, teuerstes 29.050 €.

| Klasse | mittlerer Sieg | Nacht (2 Siege, 1 Niederlage) |
|---|---|---|
| D | 1.850 € | ca. 3.300 € |
| C | 3.550 € | ca. 6.400 € |
| B | 8.110 € | ca. 15.400 € |
| A | 13.750 € | ca. 26.100 € |
| S | 20.150 € | ca. 38.600 € |
| S+ | 30.560 € | ca. 59.200 € |

## Offen
- Julius entscheidet, ob das Geld der höheren Klassen angepasst wird. Festnahme kostet 30 % des Bargelds, Tod mit Fahndung alles Bargeld.
- Im Testmodus „Unendlich Geld“ ändern Rennen den Kontostand nicht, dann erscheint nach dem Rennen kein Plus beim Fahren.

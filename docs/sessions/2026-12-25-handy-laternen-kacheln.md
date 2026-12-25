# 2026-12-25 – Handy: Laternen/Bäume zusammengefasst, Stadt früher gröber

## Gewünscht
Julius: Punkte 3 (Laternen und Bäume) und 4 (Stadt auf dem Handy früher gröber) aus der Liste umsetzen.

## Umgesetzt
- `src/neuwelt/welt.js` `DekoFeld`: Laternen, Palmen, Bäume und Tunnellichter aller Kacheln liegen in gemeinsamen Instanz-Meshes, nur Kacheln im Blickfeld (mit Schatten auch nahe hinter der Kamera). Vorher je Kachel eigene Meshes, Lichtkegel und Tunnellichter immer gezeichnet. Lichtkegel der Laternen entfallen am Tag ganz.
- Stadt-Kacheln (`chunkGroup(d, false)`) tragen ihre Lampen nur noch als Liste in `userData.deko`; die Garage kopiert sie mit `W.kopie()` samt eigener Laternen.
- `src/props.js`: Palmen in 16, 8 und 4 Voxeln/m (20.800, 5.300, 1.300 Dreiecke); gilt auf allen Geräten.
- `src/neuwelt/spiel.js`: auf Touch-Geräten Detailstufen ab 40 und 100 m (`W.lodAb`), sonst weiter 64 und 160 m.

## Gemessen (PC, Handygröße, Touch, Schatten aus; vorher → nachher)
| Ort | Zeichenaufrufe | Dreiecke |
|---|---|---|
| Autohaus | 1.060 → 553 | 1,71 → 1,24 Mio. |
| Promenade | 669 → 458 | 1,69 → 1,18 Mio. |
| Startgarage | 647 → 502 | 1,44 → 1,47 Mio. (Kacheln noch nicht alle geladen, nicht direkt vergleichbar) |

Bilder Tag/Nacht vorher/nachher gleich. Palmenstufen: `bilder/2026-12-25-palmen-stufen.png`.

## Offen
- Am echten Handy testen (Pause → Messung).
- Größter Rest: feine Kacheln (bis ~590 Tsd. Dreiecke) und ferne Kacheln (4/m: bis ~650 Tsd. Dreiecke, ~280 Aufrufe) → ferne Kacheln zusammenfassen oder noch gröber.
- Losfahren und Start (je ~15 s am PC), Speicher.

# Garage frei einrichten (Raster)

## Gewünscht (Julius)
Gekaufte Garagen haben eine feste Fläche aus Quadraten (ca. 1 m²). Hebebühne, Sofa, Poster usw. frei aufstellen, nichts überschneidet sich. Unter „Garage“ drei Knöpfe, dann Leiste Boden / Wand / Beleuchtung / Interieur. Objekt ziehen, Drehen (R), Haken, X. Mehrere Bühnenstufen, nötiges Werkzeug. Vor dem Tor nur die Bühne, das Auto fährt immer darauf.

## Umgesetzt
- `garagenRaster.js`: Boden 1 m, Wand 0,5 m, Belegung, Torzone, Fahrweg zur Bühne.
- `garagenKatalog.js`: 65 Objekte, Preise, Bedarf je Tuningteil (`bedarf`), Umwandlung alter Spielstände (`altZuNeu`).
- `garagenModelle.js`, `lift.js`: Modelle, fünf Bühnen (Wagenheber, Schere, Zwei-Säulen, Vier-Säulen, Unterflur).
- `anpassen.js`: Bedienung. Tasten: R drehen, Enter platzieren, Entf ins Lager, Esc abbrechen.
- Kamera-Ansichten beim Tuning drehen sich mit der Bühne. Möbelhaus verkauft dieselben Objekte (gehen ins Lager).
- Zusätzliche Kategorie „Werkstatt“ für Bühnen und Werkzeug.
- Prüfhilfe: `tools/garagentest.js` (Browser-Konsole).

![Platzieren](bilder/2026-12-23-garage-platzieren.jpg)
![Alle Garagen](bilder/2026-12-23-garage-alle-typen.jpg)

## Entscheidungen
- Eine Bühne je Garage; eine neue tauscht die alte aus (alte ins Lager). Das Lager gilt für alle Garagen.
- Werkzeug-Bedarf gilt auch im Testmodus „unendlich Geld“ (alles kostet nichts, muss aber stehen).
- Boden- und Wandbelag gelten für den ganzen Raum.

## Offen
- „Haus mit Garage“ (3 m breit, 2,2 m hoch): nur Bühne Stufe 1 und Wandobjekte passen.
- Nicht auf einem echten Handy getestet (nur Browser mit 900 × 420).

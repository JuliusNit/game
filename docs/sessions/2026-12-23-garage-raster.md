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

## Nachtrag: mehr Farben, Designs, Größen
Julius: „mehr Farben für Sofas und mehr Designs für Tische, mehrere Größen usw. und das für alles“.
- Objektfamilien: `fam()` im Katalog legt je Farbe eine eigene id an. Die alten ids gelten weiter (Standardfarbe).
- `garagenDesigns.js`: Modelle nach Größe (`it.w`, `it.d`, `it.h`) und Farbe (Palettennummern A, B, C). Alte Modelle werden über `um` umgefärbt.
- Leiste zeigt ein Bild je Design und Größe; Farbfelder erscheinen, sobald man das Objekt in der Hand hat. Umfärben kauft die neue Farbe, die alte kommt ins Lager.
- Große Ausführungen zählen als Werkzeug (`als`), z. B. Werkzeugwagen XL = Werkzeugwagen.
- Prüfen: `messen()` und `bogen([...])` in `tools/garagentest.js`.

![Möbel](bilder/2026-12-23-garage-moebel.jpg)
![Wand, Licht, Werkstatt](bilder/2026-12-23-garage-wand-licht-werkstatt.jpg)
![Beispiele](bilder/2026-12-23-garage-beispiele.jpg)
![Farbwahl](bilder/2026-12-23-garage-farbwahl.jpg)

## Nachtrag: weniger Werkzeug
Julius: „weniger generelles Werkzeug, das nimmt zu viel Platz ein, reduziere auf 60 Prozent“.
- Zum Tunen nötig sind 5 statt 8 Geräte (Boden: 5 statt 8 Kacheln). Bedarf je Teil: `REGEL` im Katalog.
- Danach: „ästhetische alle behalten“. Die zuerst gestrichenen 6 Geräte sind wieder da, als freiwillige Deko.

## Entscheidungen
- Eine Bühne je Garage; eine neue tauscht die alte aus (alte ins Lager). Das Lager gilt für alle Garagen.
- Werkzeug-Bedarf gilt auch im Testmodus „unendlich Geld“ (alles kostet nichts, muss aber stehen).
- Boden- und Wandbelag gelten für den ganzen Raum.

## Offen
- „Haus mit Garage“ (3 m breit, 2,2 m hoch): nur Bühne Stufe 1 und Wandobjekte passen.
- Nicht auf einem echten Handy getestet (nur Browser mit 900 × 420).

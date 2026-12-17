# 2026-12-17 – Palmen statt Küstenhäuser

## Gewünscht
Julius (Screenshot der Häuserzeile am Strand südlich vom Hafen): „die Küstenhäuser weg, dafür Palmen“.

## Umgesetzt
- `src/neuwelt/haeuser.js`: Blöcke, die bis 24 m an die Wasserlinie reichen (`bl.strand`, Sand geht 20 m landeinwärts), bekommen keine Häuser mehr. Stattdessen Palmen in einem 10-m-Raster mit ±2,5 m Versatz, nur wo der Block mindestens 3 m von der Straße weg ist; Sorte (2 Palmenformen) und Drehung per Hash. 34 Palmen, Häuser 1407 → 1391.
- `src/neuwelt/welt.js` `setTowers`: Lampen/Palmen werden neu in die Kacheln einsortiert, weil die Palmen erst nach dem Welt-Bau dazukommen.
- Geprüft in `tools/neuwelt.html` (`shots()`): Julius' Blickwinkel, schräg, oben, nah von zwei Seiten, vom Strand. Alle Palmen stehen genau auf dem Gelände (Abstand 0,00 m), keine Warnungen.

## Offen
- Boden des Streifens ist Rasen; falls Julius lieber Sand oder einen Weg will, in `setTowers` bzw. `walk` ergänzen.

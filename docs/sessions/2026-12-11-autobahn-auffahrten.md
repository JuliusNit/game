# 2026-12-11 – Autobahn-Auffahrten (neue Welt)

**Gewünscht (Julius):** „fixe bitte die Autobahn-Auffahrten“.

**Gefunden (Messung je Rampe: Abstand des Endes zur Highway-Kante, Höhenunterschied):**
- Alle Rampen endeten mit der Mitte 1 m außerhalb der Highway-Kante: stumpfes Rampenende halb neben der Fahrbahn, dazu bröckelnde Schutzwand-Stücke im schmalen Spalt.
- Kleeblatt 26: die zwei Schleifen auf derselben Seite liefen nur ineinander, ohne Verbindung zum Highway.
- Kleeblatt 26 außen und Trompete 6: die geraden Rampenstücke folgten nicht der Highway-Kurve (Ende 2,5 m bzw. 10 m außerhalb).

**Umgesetzt (`src/neuwelt/welt.js`, buildRoads/structures/ribbons):**
- `HM = 6`: Rampe endet ganz in der Highway-Fahrbahn; Übergang über `TP = 75` m (Einfädel-/Ausfädelstreifen).
- `hwAt()`: Ortskoordinaten (entlang/quer) auf dem echten Highway-Verlauf statt auf einer Geraden.
- Schleifenpaar: gemeinsamer Verflechtungsstreifen in der äußeren Highway-Spur.
- Nachbardeck wird an drei Abständen erkannt (bis 1,6 m Spalt), dort keine Schutzwand und Platte bis in den Spalt; Highway-Markierungen bleiben, Randlinie an Einfädelstreifen gestrichelt.
- Prüfskript in der Flug-Ansicht: `shots()` streamt nur noch 180 m (sonst zu langsam mit 24er-Voxeln).

**Ergebnis:** alle 11 Rampenenden 5 m innerhalb der Highway-Kante auf gleicher Höhe, 0 Warnungen; Bilder von Kleeblatt 8, Kleeblatt 26 (außen, Schleifen), Trompete 6.

**Offen:** Rampen steigen bis 13 % (11 m Höhe auf ~120 m Schleife).

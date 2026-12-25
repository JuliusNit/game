# 2026-12-25 – Café-Platz statt orangem Eckhaus

## Gewünscht
Julius (Bild von der Kreuzung): „entferne das orangene haus und mach dort mittig einen baum und darum stühle und cafetische hin und in die innen wand des pinken hauses auch ein cafe, dort sind auch menschen“.

## Umgesetzt
- Oranges Eckhaus (Haus 802, Mitte x 811,6 / z 677,4) entfernt, erst nach der Vergabe der Hausnummern und Hofeinfahrten: alle anderen Häuser, Läden und Garagen bleiben gleich.
- `src/neuwelt/cafeplatz.js` (24 Voxel/m): Platz 14,8 × 14,7 m mit Baum, runder Holzbank, sieben Tischen mit Stühlen (vier mit Sonnenschirm), Blumenkästen zur Straße, zwei Laternen, Hecke vor der Lücke zum Hof. Die Bauteile malt `fussgaengerzone.js` mit.
- Café in der Ostwand des rosa Hauses (Haus 807): echter Raum 10 × 5,8 m, offene Tür und Fenster, Markise, Leuchtschrift, Theke mit Kuchenvitrine, Kaffeemaschine, Regale, Tafel, drei Tische. Begehbar, Theke und Tische sind fest.
- `src/neuwelt/cafegaeste.js`: 21 Leute, 18 sitzen (neu: Figur mit angewinkelten Beinen), zwei Kunden, eine Bedienung. Feste Körperteile in einem Mesh, nur ein Arm je Figur bewegt sich; ab 110 m ausgeblendet.
- Kamera zu Fuß bleibt im Café unter dem Türsturz und schaut durch die Tür (`kameraMax` in `spiel.js`).

## Geprüft
- Vergleich aller Häuser vorher/nachher: nur 802 weg, 804 und 807 geändert (Fenster in der freien Wand, Café); alle Orte gleich.
- `tools/fuzocheck.mjs`: Fußgängerzone unverändert frei.
- Im Spiel aus sechs Winkeln bei Tag, dazu Nacht, Herbst und Winter; Figur läuft durch die Tür bis an die Theke.
- Bilder: `bilder/2026-12-25-cafeplatz-tag.jpg`, `bilder/2026-12-25-cafeplatz-nacht.jpg`.

## Offen
- Auf dem Handy nicht gemessen.
- Die Gäste reagieren nicht auf Autos oder Schüsse; kaufen kann man im Café nichts.

# Session 2026-12-25: Motorhauben

## Gewünscht
- Hintere Haubenkante biegt sich um die Windschutzscheibe, Seitenlinien weiter außen (nach Skizzen und echten Fotos).
- Klappscheinwerfer eckig ausschneiden; beim Mercedes geht der Kühlergrill mit hoch.
- Nachträge: Supra-Haube endet an der gebogenen Linie zwischen den Scheinwerfern; BMW-Haube endet hinter dem Logo, Logo und Grill bleiben am Auto.
- Nur das dünne Blech klappt hoch: keine Wände, keine Radkastenteile. Karo- und Carbon-Haube nur auf der Haube.
- Dasselbe für Delta Integrale, Impreza 22B und Sport Quattro.

## Umgesetzt
- `src/hauben.js` (neu): Umriss je Auto (`seite`, `hinten`, optional `grill` und `vorn` = Vorderkante, wenn die Nase am Auto bleibt). Alle 16 Autos sind drin.
- `src/carModel.js`: Fuge, Karo, Carbon und das Aufklappen nutzen denselben Umriss. Die Haube ist je Spalte nur das oberste Voxel, an Stufen bis zur tieferen Nachbarspalte. Scheinwerfer bleiben am Auto.
- `tools/haubecheck.mjs` (neu): prüft alle Autos mit allen Haubenformen auf lose Teile, Dicke und Symmetrie.
- NSX: Fronthaube bleibt ohne sichtbare Fugen (Entscheidung vom 2026-12-24), der Umriss gilt dort für Karo.

## Offen
- Neue Autos brauchen eine Zeile in `src/hauben.js`, sonst gilt der alte, gerade Umriss.

# Session 2026-12-25: Motorhauben

## Gewünscht
- Hintere Haubenkante biegt sich um die Windschutzscheibe, Seitenlinien weiter außen (nach Skizzen und echten Fotos).
- Klappscheinwerfer eckig ausschneiden; bei Mercedes und BMW geht der Kühlergrill mit hoch.
- Nur das dünne Blech klappt hoch: keine Wände, keine Radkastenteile. Karo- und Carbon-Haube nur auf der Haube.
- Dasselbe für Delta Integrale, Impreza 22B und Sport Quattro.

## Umgesetzt
- `src/hauben.js` (neu): Umriss je Auto (`seite`, `hinten`, optional `grill`). Alle 16 Autos sind drin.
- `src/carModel.js`: Fuge, Karo, Carbon und das Aufklappen nutzen denselben Umriss. Die Haube ist je Spalte nur das oberste Voxel, an Stufen bis zur tieferen Nachbarspalte. Scheinwerfer bleiben am Auto.
- `tools/haubecheck.mjs` (neu): prüft alle Autos mit allen Haubenformen auf lose Teile, Dicke und Symmetrie.
- NSX: Fronthaube bleibt ohne sichtbare Fugen (Entscheidung vom 2026-12-24), der Umriss gilt dort für Karo.

## Offen
- BMW E24: Auf Fotos scheint die Niere bei offener Haube am Auto zu bleiben. Umgesetzt ist es wie gewünscht (Niere klappt mit).
- Neue Autos brauchen eine Zeile in `src/hauben.js`, sonst gilt der alte, gerade Umriss.

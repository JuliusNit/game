# 2026-12-09 – Straßenrennen: Route verkehrsfrei

## Gewünscht
Wenn ein Straßenrennen beginnt, soll die Route komplett vom Verkehr befreit sein – aber nur die Fahrtrichtung, in der man fährt.

## Umgesetzt
- `src/traffic.js`: `setClear(route)` baut ein Raster (16 m) aus den Routensegmenten; `onRoute(x,z,y,h)` prüft: bis 9 m neben der Linie, Höhe ±4 m (Brücken/Highway darüber zählen nicht), Fahrtrichtung in Rennrichtung (cos > 0,3).
- Beim Start werden alle Autos auf der Route in Rennrichtung abseits (> 80 m vom Spieler, nicht auf der Route) neu eingesetzt; in `update` passiert das auch für jedes Auto, das später trotzdem drauf gerät.
- `crossNode`: An Kreuzungen werden Abzweigungen, die in Rennrichtung auf die Route führen, ausgelassen (wenn es Alternativen gibt).
- `src/streetrace.js`: `setClear(route)` beim Start, `setClear(null)` in `cleanupStreet`.

## Geprüft
- Zwei Rennen per Skript: während des Rennens 0 Verkehrsautos in Rennrichtung auf der Route, Gegenverkehr weiterhin da (bis 5 gleichzeitig), nach Rennende ist das Freihalten aus. Keine Konsolenfehler.

## Offen
- Drift-Wertung und Drag-Rennen sind nicht betroffen (Drag hat eigene Strecke).
- Umgesetzte Autos tauchen abseits einfach auf (kein Ein-/Ausblenden).

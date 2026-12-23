# Renngegner auf der Minimap (2026-12-23)

**Gewünscht:** Die Gegner eines Rennens sollen auch auf der Minimap zu sehen sein.

**Umgesetzt** (`src/main.js`, `rennGegner()` und `gegnerPfeil()`):
- Straßenrennen und Drag: jeder Gegner ist ein roter Pfeil in Fahrtrichtung, etwas kleiner als der weiße Spielerpfeil.
- Gegner außerhalb des Kartenausschnitts kleben kleiner und blasser am Kartenrand und zeigen so die Richtung.
- Auf der großen Karte sind sie ebenfalls zu sehen.
- Im Spiel geprüft: Straßenrennen mit 6 Autos (nah, am Kartenrand, große Karte) und Drag-Rennen.

**Offen:** nichts. Das gescriptete Intro-Rennen hat eigene Autos und zeigt keine Pfeile.

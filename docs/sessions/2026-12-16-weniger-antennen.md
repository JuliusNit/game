# 2026-12-16 – Weniger Antennen und Wassertanks

**Gewünscht:** 90 % der Antennen und 60 % der Wassertanks auf den Häusern der Neuen Welt entfernen (Screenshot Flug-Ansicht: zu viele rot-weiße Masten).

**Umgesetzt:**
- `src/neuwelt/hochhaus.js`: Fällt die Krone auf „mast“, bleibt sie nur mit Wahrscheinlichkeit 10 % (eigener Hash `h(97)`), sonst wird es „gear“ (Dachtechnik-Kisten).
- `src/neuwelt/mittelhaus.js`: Wassertank nur noch, wenn zusätzlich `h(97) < 0.4` (60 % weniger).
- In der Flug-Ansicht (Überblick) geprüft: nur noch vereinzelte Masten.

**Offen:** nichts.

# Doppelt so viele Lackfarben, mehr Unterboden-Neon (2026-12-25)

**Gewünscht:** Doppelt so viele Lackfarben, angelehnt an echte Lacke (z. B. Irischgrün), dazu mehr Farben für die Unterbodenbeleuchtung.

**Umgesetzt**
- `PAINTS` (`src/tuning.js`): 13 → 26. Neu: Irischgrün, Sepiabraun, Miamiblau, Gulfblau, Rubinsteinrot, Kreide (Porsche), Imolarot (BMW), Nauticblau, Rauchsilber (Mercedes), Nardograu (Audi), Midnight Purple (Nissan), Montego Blue (Mazda), Sublime Green (Dodge). Gelten auch als Akzentfarbe und für Gegner/Verkehr.
- `NEONS`: 5 → 16, jetzt mit Namen (`NEON_NAMES`) statt „Neon 1“.
- Neue Farben immer hinten anhängen, der Spielstand merkt sich die Nummer.

**Offen:** Farbwerte sind nach Augenmaß an die echten Lacke angenähert, nicht aus Lackcodes gemessen. Nicht auf einem echten Handy getestet.

![Neue Lacke und alle Neonfarben](bilder/2026-12-25-lackfarben.jpg)

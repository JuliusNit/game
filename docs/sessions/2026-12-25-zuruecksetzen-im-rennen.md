# Zurücksetzen im Rennen (2026-12-25)

**Gewünscht:** Julius: Wer während eines Rennens das Auto zurücksetzt, soll in der Rennstrecke stehen, und zwar dort, wo er rausgeflogen ist.

**Ursache:** `resetCar()` (`src/main.js`) nahm immer den nächsten Straßenpunkt der Stadt, egal ob er zur Strecke gehört, und behielt die alte Blickrichtung.

**Umgesetzt:**
- `resetPos()` in `src/streetrace.js` (Straßenrennen, Drift) und `src/dragrace.js`: Während der Fahrt wird die letzte Stelle auf der Fahrbahn gemerkt (`on`), dorthin geht es in Fahrtrichtung zurück. `resetToSafe()` fragt zuerst dort nach, gilt also auch nach dem Fluss.
- Straßenrennen: höchstens bis 6 m vor das nächste offene Tor; steht dort ein Gegner, ein Stück weiter hinten. Im Countdown bleibt man am Startplatz.
- Drift: nicht in eine Pylone, laufende Kette ist weg. Drag: eigene Spur.
- Nitro wird beim Zurücksetzen im Rennen nicht mehr aufgefüllt.

**Geprüft (im Browser, per Skript):** 3 Straßenrennen je 4 Stellen (auch Tunnel), verpasstes Tor, Gegner im Weg, Wasser, 3 Drift-Strecken, Drag, ohne Rennen wie bisher. Abweichung zur Ausflugstelle höchstens 1 m.

**Offen:** nichts bekannt.

# 2026-12-18 – Verkehrs-Knäuel behoben

**Wunsch (Julius):** Den Fehler beheben, den die Session zu den Verfolgungsjagden gefunden hat: Der Stadtverkehr verknäuelt sich mit der Zeit an Kreuzungen.

**Ursache:** In `blockedAhead` (`src/traffic.js`) zählt ein Auto alles als Hindernis, was 2 m hinter bis 11 m vor ihm und höchstens 1,9 m seitlich liegt. Kreuzen oder vereinen sich zwei Abbiegebögen in einer Kreuzung, sieht jedes Auto das andere „vorn“, und beide bleiben für immer stehen. Nach 8 min Simulation waren alle 5 gefundenen Knäuel solche Zweier-Schleifen, alle in Kreuzungen (onEdge = false). Dahinter staute sich der übrige Verkehr. Ohne Jagden standen nach 4, 8 und 12 min 29 %, 62 % und 82 % der Stadtautos.

**Fix:** Sehen sich zwei Autos gegenseitig, wartet nur das, das wirklich weiter hinten ist (größerer Abstand nach vorn als umgekehrt). Bei Gleichstand entscheidet eine feste Nummer (`tid`). Normales Hintereinanderfahren ist davon nicht betroffen, weil der Vordere den Hinteren nicht vor sich sieht.

**Gemessen (Spieler abseits geparkt):** Ohne Jagden standen nach 4, 8 und 12 min 15 %, 14 % und 15 % (Autos an roten Ampeln), mit Jagden 15 %, 17 % und 16 %. Danach waren keine Schleifen mehr übrig. Was noch stand, waren Schlangen an roten Ampeln oder hinter dem stehenden Spielerauto.

**Offen:** Das Testlink-Skript `scripts/publish-testlink.sh` scheitert unter Windows an `SINGLE=1` in `npm run build:single`. Bis das geändert ist, von Hand mit `SINGLE=1 npx vite build` in Git Bash bauen.

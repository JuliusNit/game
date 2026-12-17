# 2026-12-17 – Strecken-Pool für Rennen und Drift

**Gewünscht:** Julius: viele interessante Strecken für Drift- und Straßenrennen suchen, auch über den Highway und durch den Hafen. Auf der Karte immer nur 3 anzeigen; nach einer gefahrenen Strecke kommen 3 neue. Unterschiedlich lang, unterschiedlich viel Geld.

**Umgesetzt:**
- `src/racepool.js`: 30 Strecken als Wegpunkte (17 Rennen, 13 Drift). Wegpunkte `[x, z, y?]` verbindet die Navi; `HWY(x0, z0, x1, z1)` nimmt ein Highway-Stück exakt aus `world.hwPath` auf der rechten Fahrbahn (+s = Westen = +n), `RAMP(i)` eine Rampe aus `world.ramps` (Nummern im Kommentar). Grund: Die Navi kommt vom Highway-Anschluss nicht die Rampe hoch und fährt auf dem Highway teils auf der Gegenfahrbahn. Kehren an Wegpunkten werden herausgeschnitten. `buildTour` macht aus einer Route eine offene Drift-Strecke (1-m-Raster, Tor etwa alle 45 m).
- `src/streetrace.js`: `prep` (Route, Länge, Klasse, Marker-Position), `pickOffers`/`initOffers`/`setMarkers`/`reroll` (3 Angebote im Spielstand `raceOffers`, letzte 6 in `raceRecent`), Startaufstellung auf der Strecke vom rechten Bordstein aus, Einsatz nach Länge (`bet`), Preisgeld (`prize`), Straßen-Drift (Tore = Linie über ganze Fahrbahn in Lila mit Fahnen; „auf der Strecke“ = auf Fahrbahn, `isRoad`), Medaillen-Grenzen `tourNeed` enthalten den Zeitbonus, den man ohne Driften bekäme. Alte feste Rennorte (`findSpots`, zufälliges Ziel `pickFinish`) entfernt.
- `src/driftcourse.js`: `resampleOpen`, `locate` für offene Strecken.
- `src/main.js`: Karte zeichnet für die Angebote den Verlauf blass und ein Schild (Name, Art, Länge, bis … €).
- Geprüft im Browser: alle 30 Strecken bauen, keine Kehren, Highway nur auf der richtigen Fahrbahn (2 Punkte am Ausfahrt-Keil), Startplätze aller Rennen auf der Fahrbahn; KI-Gegner fahren „Highway Ost“ inkl. Trompete bis ins Ziel; Rennen und Straßen-Drift bis ins Ziel durchgespielt (per Teleport), danach 3 neue Angebote; Karte mit Schildern.

**Offen:**
- Medaillen-Grenzen der Straßen-Drifts (7/4,2/2 Punkte je Meter + Zeitbonus) sind geschätzt, nicht von Hand gefahren – nach Julius' Rückmeldung nachjustieren (`tourNeed` in `src/racepool.js`).
- Der große Hafen mit Containergassen steht nur in der neuen Welt (noch nicht im Spiel). Sobald die neue Welt spielbar ist, eigenen Pool dafür anlegen (Hafen-Drift durch die Containergassen, Galerie, Tunnel).
- Abbruch (Zeit abgelaufen, Strecke verlassen, nicht im Ziel) würfelt nicht neu – man kann es nochmal versuchen.

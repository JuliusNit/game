# 2026-12-09 – Drift-Strecke (Pylonen-Parcours, Kreisel-Runden)

## Gewünscht
Julius: „Mache das Driftzonen-Ding auch mit einer Strecke, zum Beispiel um ein Autobahnkreuz, oder stell beim Drift-Ding mit Pylonen einen Parcours dar.“

## Entscheidung
Pylonen-Parcours auf dem Driftplatz (frei, flach, kein Verkehr, genug Platz für Slalom/Donut), dazu Kreisel-Runden am Sternplatz. Ein Kurs am Autobahnkreuz wäre auf Stelzen/Rampen mit engen Leitwänden und Verkehr schlecht driftbar und viel aufwendiger.

## Umgesetzt
- `src/driftcourse.js` (neu): Streckendefinition (`COURSES`), geschlossene Spline-Linie (1 m), Tore, Rand-Pylonen (alle 6 m, nicht auf anderen Streckenteilen, nur im Platz), `locate()` (Fortschritt + seitlicher Abstand), `ConeField` (2 InstancedMeshes, Treffer-Test im Fahrzeug-Rechteck, Flug + Liegenbleiben), `buildGateLine()`.
- Pylone: 9×9 Grundplatte + Kegel, 12 Voxel hoch bei 16 Voxel/m (Regel 5); Tor-Pylonen lila.
- `src/streetrace.js`: Drift-Teil umgebaut (Angebot, Start, Tore/Runden, Abzüge, Zeitbonus, Ergebnis mit Aufschlüsselung, `R.last` für Tests, `cleanupDrift`, Karte zeigt nächste 60 m). Medaillen: Driftplatz 11000/7000/3500, Kreisel 7000/4500/2000.
- Strecke während der Wertung verkehrsfrei per `traffic.setClear`, danach wieder frei.

## Geprüft (Preview, `window.__game.races`, simulierte Fahrten)
- Saubere Fahrt Driftplatz (12 m/s, 29° Drift): 2 Runden in 36 s, 0 Abzüge, 11 868 Punkte; Kreisel 3 Runden 25 s, 7 620 Punkte.
- Abschnitt 7 m daneben: 1 Tor verpasst + 1 Ausflug. Fahrt auf der Pylonenlinie: 7 Pylonen. Dauerhaft daneben: Abbruch „Strecke verlassen“ nach 5 s.
- Geometrie per Skript: keine Pylone näher als 3,95 m an der Mittellinie, engster Radius 5,4 m, alles im Platz. Stehende Pylonen exakt auf dem Boden, liegende mit Seite am Boden.
- Bilder: `bilder/2026-12-09-drift-parcours-nah.jpg`, `bilder/2026-12-09-drift-parcours-oben.jpg`.

## Offen
- Mit echter Fahrphysik von Hand durchfahren und Medaillen-Grenzen nachjustieren (Simulation fährt konstant 12 m/s).
- Kurs am Autobahnkreuz/Stelzen-Highway als dritte Strecke denkbar.

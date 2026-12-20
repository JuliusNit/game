# 2026-12-20 – Alle Garagen freigeschaltet, Teleport per Karte

## Gewünscht
Mit „Unendlich Geld“ sollen alle Garagen freigeschaltet sein; auf der Karte eine Garage anklicken = dorthin teleportieren.

## Umgesetzt
- `src/neuwelt/spiel.js` `placesFrom`: alle Garagen aus `orte` (nicht nur die Startgarage) werden Orte, die weiteren mit `extra: true`.
- `src/main.js`: `syncGarages()` legt für die weiteren Garagen Kartensymbole an, solange `state.infinite` an ist (und entfernt sie beim Ausschalten). `game.curGarage` merkt sich die aktuelle Garage; `leaveGarage` startet vor ihr, das Vorladen der Welt läuft um sie herum.
- `mapTap`: Antippen innerhalb ~16 px eines Garagen-Symbols → `teleportGarage()` (Karte zu, Auto an die Garage, Einfahrt-Animation). Gesperrt bei Fahndung und laufendem Rennen. Garagen-Titel zeigt den Namen (z. B. „Hof-Garage“).
- Getestet: Kartenklick auf die Hof-Garage → Garage „Hof-Garage“, Losfahren bei (437, 563); alle 5 weiteren Garagen: Auto steht nach 1 s Physik stabil am Ort.

## Offen
- Garagen kaufen ohne Testmodus (Makler), eigene Einrichtung je Garage (alle nutzen dieselbe Garagen-Szene).
- In der Garage selbst gibt es keinen Wechsel-Knopf; gewechselt wird über die Karte beim Fahren.

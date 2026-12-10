# 2026-12-10 – Restliche Teile: Hologramm = Auto

## Wunsch
Julius: die restlichen abweichenden Teile angleichen (Licht-Hologramm, Getriebe/Unterboden, Nitro, Federbeine).

## Umgesetzt
- `src/partsModel.js`: gemeinsame Bau-Funktionen `nitroBottleMesh(lb, heater)`, `strutMesh(o, hM)`, `gearboxMesh(lenM, o)` (alle 32 Voxel/m, Ursprung unten Mitte). `nosBottle` neu in Fein-Zellen (Maße wie im Kofferraum), `strut` und `gearbox` neu. Laden-Anzeigen für nitro/suspension/gearbox nutzen sie.
- `src/carModel.js`: Flaschen, Federbeine und Getriebe als `partMeshes` aus diesen Funktionen (Federbein oben unter Haube/Kotflügel begrenzt; Getriebe mit `clip` nur bis knapp in den Wagenboden). Ölwanne, Kardanwelle, Differenzial, Tank im Fein-Raster `fineU` (Unterkante wie vorher, MIN_CLEAR gleich). Neu: `opts._pick` und `buildCarLampModel(st)` (vordere linke Ecke des Autos).
- `src/holo.js`: Licht-Hologramm nimmt das ausgeschnittene Modell; Neon-Leiste 24, Sprühdose 32 Voxel/m. `src/main.js`: `holoModel('lights')`.
- `src/tuning.js`: `susAdj`, `susStiff` in computeStats.
- Geprüft: alle Autos × 3 Setups ohne Fehler, tiefster Punkt 3,0 cm; Renders Hologramme Fahrwerk/Nitro/Getriebe, S14 Kofferraum, Radhaus, Unterboden, Licht-Ecken von 4 Autos.

## Offen
- Garage nicht im Spiel durchgeklickt.

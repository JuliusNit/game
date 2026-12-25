# 2026-12-25 – Lancia Delta HF Integrale Evoluzione

## Gewünscht
Neues, voll spielbares Auto nach Fotos und Maßzeichnung: kantiger Fünftürer mit steilem Heck, ausgestellte Kotflügel, vier runde Scheinwerfer, Lancia-Grill, Haubenschlitze, Dachflügel, helle Vielspeichenfelgen, Rot als Serienfarbe, neuer 2.0 16V Turbo mit Modell und Klang.

## Umgesetzt
- `src/deltaForm.js`: Karosserie (24 Voxel/m), Leuchten als hohle 3D-Teile, Grill mit Wappen, echte Schlitze und Fugen, Dachspoiler mit Luft darunter, Spiegel.
- `src/carModel.js`: neue Schalter in der Karosserie-Tabelle, auch für andere Steilheck-Autos nutzbar: `hatch` (Heckklappe samt Scheibe), `wingY` (Flügel auf der Dachkante), `quer` (Motor quer), `seatZ`, `cutMax` (Grenze für runde Kit-Ecken). Felge `delta`.
- `src/cars.js`: Motor `lampredi`, Auto `delta`, Abstimmung `CAL.delta`. `src/audio.js`: Klang `lampredi`.
- Allrad wie beim R34 nur über Grip und Wirkungsgrad, die Fahrphysik ist unverändert.

## Geprüft
- Nachgemessen: 5,70 s auf 100, 220 km/h.
- `tools/kitcheck.mjs delta`: 165 Kombinationen, 0 fehlerhaft. `tools/wingcheck.mjs delta`: alle Flügel fest.
- Bodenfreiheit über 168 Kombinationen: mindestens 3,2 cm. Keine losen Voxel in 5 geprüften Ausbauten.
- Im Spiel: Garage, Losfahren, Autohaus ohne Konsolenfehler.

![Delta](bilder/2026-12-25-delta-integrale.jpg)

## Offen
- Lage des Turbos (vorn) ist nicht durch eine Quelle belegt.
- Klang nicht angehört, nur nach dem Muster der anderen Vierzylinder eingestellt.

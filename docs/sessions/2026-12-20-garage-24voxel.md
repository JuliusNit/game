# 2026-12-20 – Garage in 24 Voxel/m, Möbel in echter Größe

## Gewünscht
- Garage so fein wie das Auto (24 Voxel/m).
- Vor allem: Einrichtung realistisch klein – das Sofa war viel zu groß im Vergleich zum Auto.

## Umgesetzt
- `src/garage.js`: Raumgitter jetzt 24 Voxel/m (vorher 16, Möbel sogar in 8er-Grobraster). Alle Möbel neu in **Metern** (Weltkoordinaten) über `mb()/cylY()/cylX()`; Raum unverändert (x −6..6, Decke 4,5 m, Rückwand z −4).
- Maße: Sofa 2,0 × 0,9 m, Sitz 45 cm, Lehne 85 cm (vorher 4 m lang, 1,6 m hoch, Sitz 75 cm); Ledersofa 2,2 m + Couchtisch 110 × 60 × 46 cm; Werkbank 2,0 × 0,7 × 0,9 m; Lochwand 2 × 1 m mit Werkzeug 12–45 cm; Werkzeugwagen 70 × 45 × 100 cm; Kompressor Ø 36 × 70 cm; Reifen Ø 63 cm × 20 cm (gerundete Flanken); Ölfass Ø 58 × 88 cm; Flachbank 1,2 m × 30 cm, 45 cm hoch; Kniebeugenständer 2,1 m, Stange 2,2 m, Scheiben Ø 45 cm; Boxsack Ø 35 × 120 cm; Poster A0 (84 × 117 cm); Leuchtstoffwannen 1,5 m; LED-Panels 62 cm; I-Träger 21 cm; Rolltor 3,0 × 2,75 m (vorher 5 × 3,4 m).
- Ziegel 21 × 8 cm mit 4-cm-Fugen, Fliesen 75 cm, Schachbrett 50 cm, Epoxid-Linien 12 cm.
- `src/lift.js`: Hebebühne in 24 Voxel/m (gleiche Maße in Metern).
- Bauzeit des Raums ~0,65 s, ~540k Dreiecke bei voller Einrichtung.

## Offen
- Der Raum selbst ist mit 12 × 10,5 m eine große Werkstatt; falls er kleiner wirken soll, müssten Kamera-Grenzen und Ansichten mit angepasst werden.

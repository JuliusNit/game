# Session 2026-12-07 – Garage in Auto-Auflösung, Feinheits-Regel

## Gewünscht
- „auto und die garage haben doch nicht die gleiche auflösung“ → Garage und Einrichtung auf die Auflösung des Autos bringen, Artifact neu veröffentlichen.
- „regel zur feinheit von gegenständen erstellen“ → feste Regel in CLAUDE.md, Abweichungen in docs/objekte-aufloesung.md.

## Umgesetzt
- `src/garage.js`: Gitter jetzt 0,0625 m (208 × 88 × 176). Möbel sind weiter in Grob-Koordinaten (0,125 m) beschrieben, `box()`/`cset()` verdoppeln sie; `fb()`/`fs()` setzen direkt feine Voxel. Boden, Wände (Ziegel 6 × 3 Voxel mit 1-Voxel-Fuge), Poster (32 × 40), Deckenträger, Rolltor, Licht, Lochwand und alle Zylinder sind fein gerastert.
- Meshen mit eigenem `get`: alles außerhalb des Raums gilt als massiv, dadurch keine Außenflächen (≈ 308k statt 555k Dreiecke, Bauzeit ≈ 0,8 s in Node).
- `CLAUDE.md` Regel 5 (Feinheit), `docs/objekte-aufloesung.md` mit Regel und Abweichungstabelle.

## Offen
- Abweichungen laut Tabelle: Welt-Texturatlas auf 16 px/m, Verkehr/Polizei, Props, Geländer, worldfx, Läden innen auf 0,0625 m.
- Garage-Bauzeit auf schwachen Handys prüfen (ggf. Gitter nur im Raumbereich iterieren).

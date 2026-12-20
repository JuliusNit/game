# 2026-12-20 – Springen und Zielansicht zu Fuß

## Gewünscht
Julius: Mit der Figur springen können; beim Zielen bzw. Schießen ist die Ansicht fest, man sieht die Figur immer von hinten (beim normalen Laufen nicht).

## Umgesetzt
- `src/controls.js`: `controls.jump` (Leertaste oder Knopf `#btn-jump`), Pixel-Pfeil-Icon `drawJumpIcon`.
- `index.html`/`src/style.css`: Sprung-Knopf nur zu Fuß, rechts neben dem Schussknopf über „Nachladen“ (Seiten-Tausch-Layout beachtet).
- `src/main.js` `updateFoot`: Sprung mit `JUMP_V = 6` m/s (Schwerkraft 20 → ca. 0,9 m), nur vom Boden, Flanke (Halten hüpft nicht dauernd), nicht im Zielfernrohr, nicht wenn umgeworfen. Beine in der Luft angewinkelt.
- Zielen: `f.aimT` = 0,8 s, solange Feuer gedrückt; dann Bewegung relativ zur Blickrichtung ohne Drehen (Strafen, Gehtempo), Kamera in `updateFootCamera` zieht schnell auf `f.h`, Wischen dreht `f.h` mit.
- Gemessen: Sprunghöhe 0,85 m, Kamerafehler beim Schießen 0 rad, Figur dreht beim seitlichen Laufen nicht.

## Offen
- Zielen nach oben/unten außerhalb des Zielfernrohrs gibt es weiter nicht.
- Eigener Zielen-Knopf (ohne zu schießen) wäre möglich, falls gewünscht.

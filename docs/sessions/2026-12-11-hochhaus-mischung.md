# 2026-12-11 – Hochhaus-Stile stärker durchmischen

## Gewünscht
Julius: „die Hochhäuser doch mehr durchmischen“. Bisher bildeten die sieben Stile (siehe `2026-12-11-hochhaeuser.md`) zusammenhängende Viertel, sodass Nachbartürme fast gleich aussahen.

## Umgesetzt
- `src/neuwelt/hochhaus.js`: `styleAt` bekommt optional einen Zuschlag je Stil (`jit`). `towerJit(id)` würfelt pro Turm je Stil ±4,5 (log-Gewicht, unten voll, oben ×0,6). Die Stil-Viertel sind 1,6× breiter (`SPREAD`). Der Gitterturm hat keinen Zuschlag und bleibt ein Einzelstück an seinem Platz.

## Geprüft
- Gezählt in `tools/neuwelt.html`: 145 Türme, Hauptstile 36/36/11/24/21/3/14. Bei 66 % der Türme hat der nächste Nachbar einen anderen Hauptstil.
- Raster aus vier Richtungen gerendert: Weiß, Bronze, Dunkel-, Blau- und Grünglas stehen gemischt nebeneinander.

## Offen
- Lamellen (11) und Grünglas (14) sind seltener. Wenn gewünscht, kann man sie über `sig` oder ihre Mittelpunkte häufiger machen.
- Gleichzeitig lagen fremde, nicht committete Änderungen einer anderen Session im Ordner (Hochhäuser kleiner und eckig in `haeuser.js`, `hochhaus.js`, README, Kernidee). Die sind nicht in diesem Commit.

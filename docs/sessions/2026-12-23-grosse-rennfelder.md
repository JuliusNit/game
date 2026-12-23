# 2026-12-23 – Rennen mit 4 bis 12 Autos, kleiner Karten-Kasten

## Gewünscht (Julius)
Kasten am Rennen viel kleiner, ohne Fahrer-Beschreibungen, als Konkurrenz nur die Autos. Nur „Hinfahren“, kein „Annehmen“. Rennen mit insgesamt 4 bis 12 Teilnehmern, immer gerade: driftige Strecken weniger, lange Strecken 12.

## Umgesetzt
- `TEILNEHMER` in `src/neuwelt/klassenrennen.js`, berechnet mit `scripts/strecken/messen-feld.mjs` (Länge, ab 65° Kurve je 100 m zwei weniger).
- `src/gegner.js`: `fahrerfeld` (weitere Fahrer passend zur Klasse), `startplatz` (Zweierreihen), `spielerPlatz` (zu viert hinten, sonst Mitte). Mittelfeld (Rang ab 3) lässt den Spieler leichter vorbei, die Spitze bleibt in großen Feldern näher.
- `buildMatch(…, { oft })` nimmt das seltenste passende Modell. Autos werden hinter dem Ladebild einzeln gebaut, Mittelfeld mit 16 Voxel/m.
- Startgeld = Grundeinsatz × 3 / Gegnerzahl, der Topf bleibt wie mit drei Gegnern.
- In Feldern über 4 verschwinden Autos 2,5 s nach dem Ziel, sonst ist der Auslauf (24 m) voll.
- Kasten 230 px breit (`src/karteSeite.js`); das Annehmen von der Karte ist ganz entfernt.
- Drag bleibt 1 gegen 1 (zwei Spuren), Drift-Strecken bleiben allein auf Punkte.

## Gemessen
- `rennsim-alle.sh 2 0.58` (72 Rennen, Bot): 25 % Siege, alter Stand mit 2–3 Gegnern 31 %.
- Im Spiel ein 12er-Rennen bis zur Ergebnistafel. Am Start mit 12 Autos: 447 Zeichenaufrufe, mit 4 Autos 299; Dreiecke 2,34 statt 2,10 Mio.

## Offen
- Bildrate mit 12 Autos auf einem echten Handy nicht gemessen.

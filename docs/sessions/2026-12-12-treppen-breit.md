# 2026-12-12 – Promenaden-Treppen über die ganze Breite

## Gewünscht
- Die Treppen an der Flusspromenade sollen die ganze Breite einnehmen (Screenshot von Julius: Fläche zwischen Galerie-Pfeilern und Treppe).

## Umgesetzt
- `layout.js`: `RIVERWALK.sz0` 448,8 → 435,3, die Treppen reichen vom Galerie-Rand bis zur Kaikante.
- `promenade.js`: Brücke 11/5 steigt quer zur Treppe um ~1 m. Höhe oben jetzt je Reihe z aus den Straßenpunkten der Brücke interpoliert (`yAt`/`YtAt`), Stufen als Höhenanteil gespeichert, so liegen die Stufenkanten in allen Reihen gleich und der Austritt ist überall bündig. Brüstungsöffnung und Handlauf folgen der Höhe je Reihe. Geländer an Galerie- und Wasserseite.
- Geprüft in der Flug-Ansicht (beide Treppen von oben, von der Promenade, vom Brücken-Gehweg, Nordecke oben, Galerie-Seite): keine Lücken, 0 Warnungen.
- Getestet in einem eigenen Worktree, weil ein anderer Chat gleichzeitig in `vox.js`/`welt.js` arbeitete.

## Offen
- Nichts Bekanntes.

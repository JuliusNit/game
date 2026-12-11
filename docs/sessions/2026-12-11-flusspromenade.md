# 2026-12-11 – Flusspromenade am Nordufer (neue Welt)

## Gewünscht
- Die beiden Häuser am Fluss zwischen den Brücken (vor der Galerie 31) weg.
- Stattdessen den Boden gerade machen: Fußgängerzone als Flusspromenade.
- An den Seiten Treppen hoch zu den beiden Brücken (Brücke 11 im Westen, Brücke 5 im Osten).

## Umgesetzt
- `layout.js`: `RIVERWALK` (x 306–470, z 435 bis Kaimauer z 452) und `inRiverwalk()`.
- `welt.js` `terrain()`: Promenade eben auf Stadtniveau (14 m, Pflaster `PLAZA`), vor der geraden Kaimauer Wasser statt Böschung; Kaikante und Stirnwände unter den Brücken aus Kaistein (`quay`).
- `haeuser.js`: Promenade ist nicht bebaubar, die zwei Häuser (bei x 307–324 und x 451–469) fallen weg. Das Haus westlich von Brücke 11 bleibt.
- Neues Modul `src/neuwelt/promenade.js` (24 Voxel/m): je Brücke eine Steintreppe an der Kaikante (Stufe 1/6 m hoch, 1/3 m tief, 48 Stufen, Podest nach je 16 Stufen, Austritt 1,5 m), Höhe oben aus dem Brücken-Gehweg berechnet. Geländer aus Stahl beidseitig mit Handlauf, Knieleiste und Pfosten, folgt der Stufenkante. Oben eine 3,2 m breite Öffnung in der Brückenbrüstung, Austritt bündig mit dem Gehweg. Geländer an der ganzen Kaikante und an den Promenaden-Enden zur tieferen Böschung. Laternen alle 18 m an der Kaikante.
- Geprüft in der Flug-Ansicht: von oben, schräg auf beide Treppen, Fußgängerhöhe nach Osten und Westen, Austritt auf beiden Brücken von oben und von der Treppe. 0 Warnungen, keine Häuser mehr im Bereich.
- Bilder: `bilder/2026-12-11-flusspromenade.jpg`, `bilder/2026-12-11-flusspromenade-treppen.jpg`.

## Offen
- Unter den Brücken bleibt die alte Böschung (Gras/Erde) sichtbar; könnte man noch pflastern oder mauern.
- Keine Bänke, Bäume oder Cafés auf der Promenade – die Fläche ist frei.

# 2026-12-12 – Tunnelbeleuchtung

## Gewünscht (Julius)
Nach dem Nachtlicht (Fenster, Laternen) auch die Tunnelbeleuchtung machen – im Tunnel war es nachts fast schwarz, die Deckenlampen leuchteten nicht.

## Umgesetzt
- Deckenlampen in Tunneln/Galerien: statt kleiner 0,7 × 1 m Platten (B.LAMP, nicht leuchtend) jetzt Leuchtbänder 0,6 × 2,5 m alle 8 m, ragen 2 Voxel unter die Decke. Eigene Farbe 120 (Gruppe `tun`) → eigener Puffer in `vox.js` (`lmp`) → `tunMat()` in `src/neuwelt/welt.js`: leuchtet immer (0,8), nachts heller (1,2).
- Lichtfelder: je Lampe ein additives Feld über die ganze Tunnelbreite (8,4 m lang) auf Fahrbahn und Gehweg plus Lichtschein auf beiden Wänden (bis 4,9 m hoch); Stärke bei Tag gering, nachts stärker (`NEON.value`). Lampenpositionen sammelt `structures()` in `C.tl` (je Lampe einmal, in der Kachel der Lampenmitte), `chunkGroup` baut daraus InstancedMeshes. Bei Galerien fehlt der Wandschein an der offenen Seite.
- Geprüft in `tools/neuwelt.html`: Tunnel 16 bei Tag und Nacht, Galerie 31 innen und von außen.

## Offen
- Keine echten Lichtquellen: Autos im Tunnel werden nicht angeleuchtet (nur Fläche/Wände per Lichtfeld).
- Decke zwischen den Lampen bleibt dunkel.

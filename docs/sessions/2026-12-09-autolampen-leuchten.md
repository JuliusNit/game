# 2026-12-09 – Autolampen leuchten, zwei Rücklicht-Quellen

## Gewünscht
- Das rote Rücklicht soll nicht aus einer Quelle in der Heckmitte kommen, sondern aus den beiden Rückleuchten (zwei Quellen).
- Die Lampen-Pixel selbst sollen leuchten, je nach Lampe: Halogen gelblicher als Xenon.

## Umgesetzt
- `src/voxel.js`: neues Material `lamp` (MeshBasic, `toneMapped: false`, ohne AO/Schatten) für Autolampen.
- `src/tuning.js`: Beleuchtung hat jetzt `pix` = Pixelfarbe der Lampe (Halogen `0xffcc66`, Xenon `0xe2ecff`, LED `0xf6faff`); Halogen-Lichtkegel etwas gelber (`0xffd08a`).
- `src/carModel.js`: HEAD, LED (heller Kern = Lampenfarbe + 45 % Weiß), TAIL, BLINK im `lamp`-Material; neue Farbe `C.LAMPL` ersetzt die graue Linse `L` im Scheinwerfer-Raster. Rücklicht: Mittelpunkt der roten Rückleuchten-Voxel wird beim Bau gesammelt, je Seite eine PointLight dort (8 cm vor der Leuchte, bei rundem Heck nie im Auto). `tailLight.intensity` setzt beide (je die Hälfte), `main.js` unverändert.
- Geprüft in `tools/carview.html` im Dunkeln: RX-7 hinten, 190 E Halogen/Xenon vorn, Mustang rund vorn, keine Konsolenfehler.
  Bilder: `bilder/2026-12-09-ruecklicht-zwei-quellen.jpg`, `-halogen.jpg`, `-xenon.jpg`, `-halogen-rund.jpg`.

## Offen
- Die Supra hat kaum sichtbare Rücklicht-Pixel (`tail: 'supra'` fällt auf `rect` zurück, das runde Heck verdeckt die Leuchte fast ganz) – war schon vorher so, eigene Supra-Rückleuchten fehlen.
- Nur in der Prüfansicht fotografiert, nicht im echten Spiel bei Nacht mit Tonemapping.

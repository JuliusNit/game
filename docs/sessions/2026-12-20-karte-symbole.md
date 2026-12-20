# 2026-12-20 – Karte ganz rausgezoomt, Kartensymbole kleiner

## Gewünscht (Julius)
- Klick auf die Minimap: große Karte direkt ganz rausgezoomt.
- Kartensymbole etwas kleiner und besser; vor allem das Auto (Autohaus) war hässlich, Tuning unklar.

## Umgesetzt (`src/main.js`)
- `openBigMap`: Mitte der Karte, Zoom = `MAP_ZMIN` (ganze Welt).
- `ICON_ART.autohaus` neu: Auto von der Seite mit Dach, Fenstern, Radläufen und zwei Rädern.
- `ICON_ART.tuning` neu: Schraubenschlüssel (Maul oben links) und Schraubendreher gekreuzt. Gilt auch für das schwebende 3D-Symbol über dem Laden.
- `drawIcon` nimmt jetzt eine Zielgröße in Gerätepixeln: große Karte 24 px (ab Zoom 2: 30 px) × Pixeldichte, Minimap 13 × Maßstab. Gezeichnet mit ganzzahligem Kunst-Pixel, dann sauber verkleinert. Bei 1 Kunst-Pixel = 1 Gerätepixel (Minimap auf Bildschirm mit Pixeldichte 1) wird nicht weiter verkleinert, weil es sonst matschig wird.

## Offen
- Garagen-/Tuning-Menü-Icons (`src/icons.js`) nicht geändert – falls Julius die meinte.

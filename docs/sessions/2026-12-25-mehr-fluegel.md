# 2026-12-25 – Vier neue Heckflügel nach Fotos

## Gewünscht (Julius, 4 Fotos)
- „Baue daraus noch mehr Flügel-Varianten.“

## Umgesetzt (`src/wings.js`, 24 Voxel/m)
- **Geschwungener Carbon-Flügel (2.400 €):** Blatt in der Mitte hoch, außen tiefer und weiter vor, hinten hochgezogen; große schräge Endplatten, Stütze mit Strebe und Fußplatte.
- **Alu-Doppeldecker (2.700 €):** zwei schwarze Blätter mit Spalt, schräge Endplatten mit vier Schrauben, Dreieck-Stützen mit Löchern auf Klemmfüßen.
- **Clubsport-Flügel (3.300 €):** breites gerades Carbon-Blatt, nach hinten gezogene Schwertstützen, tief hängende Endplatten mit Langlöchern.
- **Rahmen-Flügel / Time Attack (5.400 €):** hohes Blatt, Lochplatten hinter der Stoßstange, Stangen mit Kreuz, Querrohr und Streben auf die hinteren Kotflügel. Bleibt stehen, wenn Kofferraum oder Motordeckel aufgeht; die anderen drei klappen mit dem Deckel.
- Füße suchen sich selbst Blech (F-150: Boden der Ladefläche), Lochplatte sitzt unter dem Kennzeichen.
- Die neuen Flügel werden erst nach den Karosserie-Details gebaut, damit Schriftzüge und Leuchten nicht am Flügel landen.
- Gegner ab Klasse mit Flügeln können die neuen Varianten auch haben (`src/klassen.js`).

## Nachtrag: Rahmen-Flügel nach Skizze
- Julius: Löcher der Lochplatten sollen von der Seite zu sehen sein. Jetzt zwei Platten längs zum Auto: unten waagrecht aus der Stoßstange, im Bogen nach hinten und oben bis unters Blatt, vier Löcher (2 × 2 Voxel) im Bogen. Blatt hinten hoch, vorn tief. Dazu Stangenkreuz, zwei Querrohre, Streben auf die Kotflügel. Die alte Querplatte ist weg.
- Das Voxel-Raster ist nur bei diesem Flügel hinten 25 cm länger (`PAD` in `src/carModel.js`).

## Nachtrag: F-150
- Julius: Flügel sollen hinten in der Ladefläche stehen, Füße entsprechend länger. Gilt für GT, Schwanenhals, hoher Doppeldecker, Carbon, Alu, Clubsport. Rahmen-Flügel bleibt an der Stoßstange, Entenbürzel auf der Heckklappe.

## Geprüft
- `node tools/wingcheck.mjs [auto,…]` (neu): alle 13 Autos × 4 Flügel × 3 Aufbauten, keine losen Voxel, tiefster Punkt über 3 cm.
- Sichtprüfung mit `wingShots([5, 6, 7, 8], 's14')` in `tools/carview.html`: S14, Supra, F-150, 964, RX-7.

## Offen
- Urteil von Julius.

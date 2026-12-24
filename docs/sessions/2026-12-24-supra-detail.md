# 2026-12-24 – Toyota Supra nach Fotos neu

## Gewünscht (Julius, 6 Fotos)
- Supra soll echt aussehen: alle Details, Lichter, Tiefe der Teile, echte Einkerbungen und Linien.

## Umgesetzt (`src/supraForm.js`, Haken `b.form` in `src/carModel.js`)
- **Form aus den Fotos ausgemessen** (Seitenfoto 307 px/m, Frontfoto 145 px/m): Seitenprofil, Dach, Scheiben, abfallende Haube, Taille an den Türen (`plan`), eingezogene Flanke (`sect`), Bug- und Heckprofil über die Höhe (`noseIn`, `tailIn`).
- **Scheinwerfer:** eingelassenes dunkles Gehäuse hinter Glas, drei runde Töpfe (großer Reflektor, Linse, kleine Leuchte).
- **Front:** Einlass mit Ladeluftkühler, seitliche Schächte, Blinker, schwarze Lippe, Emblem.
- **Heck:** vier runde Leuchten je Seite (Blinker, 2× Rot, Rückfahrlicht), Kennzeichenmulde „SUPRA“, dritte Bremsleuchte, Emblem, schwarze Unterseite, Bogenflügel mit geschwungenen Stützen.
- **Seite:** Lufteinlass vor dem Hinterrad (echt vertieft), Türgriffe, runde Spiegel, Rückstrahler, Tankdeckel rechts.
- **Blechfugen als echte Rillen:** Karosserie-Voxel auf der Linie wird entfernt und in 48/m bis auf einen 2 cm schmalen Spalt wieder gefüllt, in der Farbe, die dort lag (auch mit Folie).
- **Auflösung:** Karosserie 24 Voxel/m wie bisher; Leuchten, Emblem, Kennzeichen, Kühler, Fugen 48 Voxel/m (`fineL`, liegt auf dem Karosserie-Raster).

## Geprüft
- `tools/kitcheck.mjs supra`: 165 Teile-Mischungen, 0 Fehler. Die Prüfung zählt Treppenstufen einer schrägen Oberseite nicht mehr als Sprung/Rinne, der Lufteinlass ist wie andere Einlässe ausgenommen.
- Die 10 anderen Autos sind Voxel für Voxel unverändert.
- Bodenfreiheit: 7 Fahrwerke × 3 Bodykits, tiefster Punkt 3,0 cm.

## Offen
- Urteil von Julius; andere Autos könnten nach demselben Muster (eigene Form-Datei) folgen.

## Nachtrag: alles in 24 Voxel/m (Julius: „alles 24 voxel was nicht tunigteile sind“)
- Alle 48er-Einsätze der Supra entfernt und im Karosserie-Raster neu gebaut. Töpfe und Rückleuchten sind rund aus 4 × 4 Voxeln (Ecken fehlen), Leuchtmittel bzw. Gehäuse liegen tiefer.
- Fugen 1 Voxel breit und tief; wo das Blech nur eine Schicht dick ist, bekommt die Rille einen eigenen Grund.
- Kennzeichen: Schrift „SUPRA“ passt in 24 nicht, dort steht ein Zeichenmuster.
- Tuningteile 32, Räder und dünne Auspuffrohre 48 wie bisher.
- Geprüft: kitcheck 165 Mischungen 0 Fehler, tiefster Punkt 3,0 cm, Sichtprüfung aus allen Winkeln.

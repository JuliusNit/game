# 2026-12-11 – Hochhäuser aus den dunkelgrünen Blöcken

## Gewünscht
Julius hat vier Fotos geschickt (Shinjuku-Skyline, Tokio mit Grünglas-Turm, Frankfurter Skyline, dunkles Glashochhaus mit Steinband). Aus den dunkelgrünen Platzhalter-Blöcken sollten Hochhäuser in diesen Stilen werden, in Vierteln mit fließenden Übergängen: nicht nur durch Abwechseln der Häuser, sondern auch durch Verschmelzen der Architekturformen.

## Umgesetzt
- `src/neuwelt/hochhaus.js` (neu): `planTower` (Hauptthread, reine Zahlen, geht per postMessage an die Worker) und `towerVox` (malt spaltenweise in die Kachel wie das Bankhaus, 24 Voxel/m, in der Ferne 8/4).
- Sieben Stile als Zahlenvektoren mit Mittelpunkt (`STYLES`): Glasanteil, Bänder, Lamellen, Rippen, Steinkern, Diagonalgitter, Eckradius, Fase, Turmstufen, Rücksprung, Sockel, Scheibenmix, Achsbreite, Schild, Höhenfaktor, Farben und Kronen-Gewichte. Die Mischung erfolgt nach Abstand über ein verzerrtes Feld. Unten gilt die Mischung mit Schärfe 2 (der nächste Stil dominiert), oben mit 0,6 (stärker gemischt); jede Stufe nimmt die Mischung ihrer Höhe. Die Farben werden auf feste Paletten gerundet (IDs 224–253, `facadeId` geht jetzt nur bis 223).
- Fassade: Lochfenster bis zur Vorhangfassade, Bänder, Pfosten, Lamellen, Rippen, Steinkern, Diagonalgitter (läuft um die Ecken), runde und gefaste Ecken, Rücksprünge und Sockelbau. Erdgeschoss mit Glasfront hinter Pfeilern, Brüstung oder Glasschirm. Rote Schilder bei der Shinjuku-Weiß-Mischung.
- Kronen: Mast (rot-weiß), Schrägdach (Glas), Gitterkrone, Rundkrone (mit Landeplatz bei großem Radius), Hubschrauber-Landeplatz mit H, Dachtechnik-Kisten.
- An Nachbarhäuser anliegende Kanten (`planPend` in `haeuser.js`): keine Vorsprünge, Fenster erst über dem Nachbarn.
- Hochhaus-Höhen 30–140 m (vorher 26–92 m), Stilfaktor 0,9–1,2.
- `vox.js`: Schlüssel der senkrechten Flächen als Zahl statt 32-Bit-Wert, weil Material ≥ 128 negativ wurde und Höhen über 149 m überliefen.
- `welt.setTowers` verteilt die Türme auf die Kacheln und schickt sie an die Worker. `tools/neuwelt.js` ruft es nach `buildHouses` auf.

## Geprüft
Gerendert über `shots()` aus allen Richtungen, nah und von oben: Landeplatz, Rundkrone, Schilder, Gitterturm, Steinkern, Bronze und Übergänge. Gefunden und behoben: braune Treppenstufen am Schrägdach (jetzt 0,6 m Glas), Bronze als Mischfarbe (nur noch im Bronze-Viertel), abgeschnittene Kronen. Live-Ansicht mit 59 fps. Die schwerste Kachel braucht im Worker etwa 0,55 s bei 24/m, 0,17 s bei 8/m und 0,06 s bei 4/m.

## Offen
- Nachtbeleuchtung der Fenster gibt es noch nicht.
- Eingänge sind nur als Glasfront angedeutet, Vordächer fehlen.
- Die Neue Welt ist noch nicht im Spiel, nur in `tools/neuwelt.html`.
- Stil-Mittelpunkte und Höhen mit Julius abstimmen.

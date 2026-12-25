# Brücke mündet in die Uferstraße Nord (2026-12-25)

**Gewünscht:** Die Straße der Brücke soll in die Straße hineinlaufen, nicht als Spur daneben (Bild mit grüner Linie).

**Ursache:** Die Gasse F6 (Bogenbrücke bei x 831–905, z 459–540) lief nach dem Fluss rund 50 m parallel zur Uferstraße Nord
(nur 11 m daneben) und traf erst an Allee 10 auf die Kreuzung.

**Umgesetzt:**
- `layout.js`: F6 endet jetzt bei (866, 459) schräg in der Uferstraße Nord, das Parallelstück ist weg.
- `welt.js` `stamp()`: Schalter `ufer` an einer Straße glättet die Böschung am ersten Brückenkopf (sonst Zacken bei schrägen Brücken).
- `klassenrennen.js`: Wegpunkte von „Tunnelblitz“ (c1) auf die neue Einmündung gelegt.

**Geprüft:** Ansichten der Flug-Ansicht aus mehreren Winkeln; alle 36 Klassenrennen ohne „neben“, „Wand“, „Stufe“.

**Offen:** Direkt am Brückenpfeiler bleibt eine kleine Kante in der Böschung. Nicht im Spiel selbst probegefahren.

# 2026-12-23 – NOS-Pedal und Sprungknopf

**Gewünscht:** NOS-Knopf soll in Garage und Karte verschwinden und so sein wie die Pedale; Sprungknopf pixelig.

**Ursache:** Der NOS-Knopf hing direkt am `body` (z-index 20) statt in der Fahranzeige und wurde nur im Stadt-Update ein- und ausgeblendet. In der Garage läuft dieses Update nicht, also blieb er stehen.

**Umgesetzt:**
- `index.html`: `#btn-nos` steckt jetzt im `#left-pad` bei Gas und Bremse und ist damit nur da, wo auch die Pedale sind (nicht in Garage, Karte, zu Fuß, Zwischenszenen; am PC wie die Pedale ausgeblendet, dort Taste N).
- `src/controls.js`: `drawPixelNos` (24×24, Platte wie das Gaspedal, blauer Füllstand = Rest in der Flasche), `setNos(an, füllstand)`, kippt beim Drücken wie die Pedale.
- `drawJumpIcon`: runder Pixel-Knopf 22×22 mit Metallring, Pfeil mit Schatten; der glatte graue CSS-Kreis dahinter ist weg.
- Geprüft bei 844×390: Fahren, Karte, zu Fuß, Garage; Nitro zündet und wird leer.

**Nachtrag (Julius: kein Pedal):** NOS ist wieder der runde Knopf wie vorher (erst 96 px, dann auf Wunsch 72 px, mittig mit Abstand (ca. 50 px) über dem Gas; `drawNosButton`), grau, gedrückt blau, leer halb durchsichtig. Bleibt im `#left-pad`, also nur sichtbar, wenn Gas und Bremse da sind. `drawPixelNos` ist weg.

**Kombiinstrument (Julius):** Mitte unten als drei Kreise. Neu `src/tacho.js` (Canvas 132×54, 2-fach vergrößert, 3-fach auf großen Bildschirmen, 1-fach unter 640 px Breite). Drehzahlskala folgt `maxRpm` (rot ab 92 %), Tachoskala der rechnerischen Spitze des Autos. Hintergrund wird nur bei neuer Skala gezeichnet, Vordergrund nur bei sichtbarer Änderung. Ladedruck- und Nitro-Balken nur, wenn eingebaut. Die alten Elemente `#spd`, `#gear`, `#rpm`, `#boost` gibt es nicht mehr.

**Offen:** Auf echtem Handy ansehen.

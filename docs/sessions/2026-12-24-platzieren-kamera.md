# Ansicht bleibt beim Platzieren stehen (2026-12-24)

**Gewünscht:** Wenn man in der Garage Sachen platziert, soll sich die Ansicht nicht drehen.

**Ursache:** `inHand()` (`src/anpassen.js`) rief bei jedem gekauften oder angetippten Objekt `dekoZiel(p)` auf. Das setzte die Kamera in eine andere Raumecke (bei Wandsachen vor die Wand) und verwarf die selbst gedrehte Ansicht.

**Umgesetzt**
- Die Kamera wird nur noch einmal beim Öffnen von „Anpassen“ gestellt. Danach drehen und zoomen nur noch die Finger bzw. die Maus.
- Neue Sachen starten auf einem freien Platz, der gerade im Bild ist (`imBild`, `suche(…, sicht)`). Ist dort nichts frei, erscheinen sie rot in Blickrichtung (`mitteImBild`). Ausnahme: Die Hebebühne startet immer vor dem Tor.
- Antippen mit bis zu 8 px Wackeln dreht die Ansicht nicht mehr.

**Gemessen:** Startgarage, halle1 und haus1, je 54 Objekte: Kamera vor und nach Kaufen, Ziehen, Drehen, Platzieren, Antippen und Weglegen gleich (Abweichung unter 1e-10).

**Offen:** nicht auf einem echten Handy getestet. In der kleinsten Garage (haus1, 3 m breit) können Wandsachen bei stark gedrehter Ansicht außerhalb des Bildes starten.

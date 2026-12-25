# Unsichtbare Wand beim Hochfahren (2026-12-25)

**Gewünscht:** Beim Hochfahren von Hügeln fühlt es sich ab einem bestimmten Tempo an, als fahre man gegen eine Wand.

**Ursache:** Alles, was mehr als 1,1 m über dem Auto liegt, gilt als Wand. Die Autohöhe wurde nur einmal pro Bild
weich nachgezogen (`dt * 14`). An steilen Straßen hinkte sie bei Tempo über 1 m hinterher, dann zählte die Straße
vor der Nase als Wand.

**Umgesetzt (`src/car.js`):**
- Die Höhe wächst in jedem Teilschritt mit Tempo × Steigung mit; über 90 km/h wird die Steigung je Teilschritt neu gelesen.
- Am Hang (bis 34 %) zählt die Mitte zwischen Vorder- und Hinterachse statt des höchsten Punkts, das Auto schwebt weniger.
- Bei wenig Bildern und hohem Tempo mehr Teilschritte (höchstens 0,7 m je Schritt).

**Gemessen:** Vollgasfahrten an allen Hängen mit 162/234/288 km/h (285 Fahrten): vorher 27 Aufpralle, jetzt 2, beide an
Rampe 102 und mit alter Physik genauso. Festes Tempo 72–300 km/h bei 20/25/60 fps: 0 Wände (vorher bis zu 7 Fahrten).
Lkw-Schanze und Aufprall an Häusern unverändert.

**Offen:** An steilen Flussufern kann eine Autoecke kurz in der Böschung stecken (39 von 2400 Zufallsfahrten, vorher 28).

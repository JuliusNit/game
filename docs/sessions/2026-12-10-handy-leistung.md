# 2026-12-10 – Handy-Leistung und Abstürze

## Gewünscht
Julius: Spiel ist auf dem Handy langsam und bricht oft ab – warum, was hilft (z. B. externer Server)?
Danach: Sichtweite nur so groß, dass man alles sieht, aber nicht mehr; zu Fuß gern mehr rendern.

## Ursachen (aus dem Code, nicht am echten Handy gemessen)
- Schatten 2048×2048 PCF auch auf dem Handy (Standard „Pixel“), ganze Szene wird doppelt gezeichnet.
- Kamera zeichnete bis 330 m, Nebel endet aber bei 150–240 m: alles dahinter unsichtbar, trotzdem gezeichnet.
- Kein Handler für verlorenen WebGL-Kontext → schwarzes/hängendes Bild.
- Speicher: Welt 640×84×640 (~34 MB Array) + Meshes; der Testlink läuft zusätzlich im claude.ai-iframe.
- Externer Server macht das Spiel nicht schneller (gerechnet wird am Handy), spart nur den claude.ai-Rahmen.

## Umgesetzt
- `src/main.js`: `camera.far` = Nebelende + 6 m (jeden Frame aus `city.fog.far`).
- `src/effects.js`: Wolken-Tiefe auf Fernebene geklemmt, damit sie trotz kürzerer Sicht bleiben.
- `src/main.js`: `setShadowRes` – auf Touch-Geräten im Auto 1024, zu Fuß 2048.
- `src/main.js`: Absturzschutz `webglcontextlost` (Spielstand sichern, 4 s warten, sonst neu laden).
- Messung (Browser, Nacht, Startposition): 530 → 489 Zeichenaufrufe pro Bild (−8 %). Am Tag/bei mehr Blick in die Ferne mehr.

## Offen
- Am echten Handy testen (FPS, Abstürze).
- Eigener Link (z. B. GitHub Pages) statt claude.ai, wenn der iframe zu viel Speicher frisst.
- Weitere Hebel: Schattenbereich/Zeichenaufrufe zusammenfassen, Weltdaten kleiner halten.

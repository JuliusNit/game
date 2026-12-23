# Eigener Charakter (2026-12-23)

## Gewünscht
- Neues Spiel: nach der Cutscene, vor der Autowahl, baut man seinen Charakter. Drehbare Voxel-Figur (24 Voxel/m) von vorn, vier Bereiche (Kopf, Oberkörper, Beine, Schuhe) mit Pfeilen, Speichern unten.
- Kopf antippen: Haut, Augen, Haare frei wählbar, dazu Kopfbedeckung und Brille kombinierbar (nie zwei Brillen).
- Am Anfang nur 3 Jacken, 3 Hosen, 3 Schuhe und weißer Rennhelm oder keiner. Zu Hause umziehen. Figur sieht überall im Spiel so aus.
- Nachtrag: Beine etwas kürzer.

## Umgesetzt
- `src/charakter.js`: Figur aus einem „look“ (Zahlen, `state.char`). 10 Oberteile, 8 Hosen, 8 Schuhe, 7 Kopfbedeckungen, 4 Brillen, 10 Frisuren, 4 Bärte. `START` = Auswahl im neuen Spiel. Listen nur hinten erweitern.
- Beine 15 statt 18 Voxel (0,625 m): `KURZ` nennt die weggelassenen Reihen. Figur 1,67 m ohne Haare.
- `src/charakterEditor.js`: Umkleide-Szene und Oberfläche. Ziehen dreht, Antippen fährt heran; Tastatur: Pfeile, Enter, Escape. Speichern in einem Bereich führt zur ganzen Figur zurück, dort ist man fertig.
- `main.js`: `neuerCharakter()` nach dem Intro, `umziehen()` über Garage → Kleidung. Weitere Kleidung kostet dort Geld (`state.kleidung` = gekauft); mit „Unendlich Geld“ alles frei.
- Zu Fuß, beim Aussteigen und in den Läden steht die eigene Figur (`buildSpieler`). Passanten und Verkäufer bleiben `buildPerson`.
- Prüfansicht: `tools/charview.html` (`alles('top', 10)`, `raster([...])`).

## Offen
- Im Auto sitzt wie bisher niemand sichtbar (gilt für alle Autos).
- Preise (Julius): T-Shirt 1.000 €, Jacken und Besonderes mehr, Schuhe ab 5.000 € steigend, Kopfbedeckungen 2.000 bis 10.000 €. Hosen und Brillen hat er nicht genannt, die sind passend gewählt.
- Am echten Handy noch nicht getestet.

# 2026-12-25 – Audi Sport Quattro (1984, Straßenversion) als neues Auto

## Gewünscht (Julius, Fotos, 3D-Modell und Zeichnung)
- Sport Quattro als Serienauto, erkennbar an kurzem Radstand, breiten Kotflügeln, Grill mit Ringen, Schlitzen auf der Haube, schwarzem Spoiler, dunklem Leuchtenband und weißen Felgen. Maßgeblich sind die Fotos, nicht die Zeichnung.

## Umgesetzt (`src/quattroForm.js`)
- **Form:** Seitenlinie am Seitenfoto ausgemessen (Radstand 2,204 m als Maßstab), Länge 4,16 m. Tür schmal, davor und dahinter eckige Kotflügel, ausgestellter Schweller, Mulde vor dem Hinterrad. Unterkante lackiert ab 22 cm, darunter zurückgesetzter Unterboden.
- **Vorn:** tiefer Grill mit Lamellen und vier Ringen, hohle Scheinwerfer mit Birne vor Reflektor, Blinker um die Ecke hinter Glas, sechs Einlässe mit Stegen, drei Schlitze in der Haubenkante.
- **Hinten:** Leuchten hinter dunklem Glas, schwarze Blende mit Lamellen, Kennzeichen in seiner Mulde, schwarze Stoßleiste mit Rückstrahlern, Spoiler auf zwei Füßen mit Luft darunter, zwei Endrohre links.
- **Räder:** neue Felge `ronal15` (15 Speichen, weiß, 48 Voxel/m).
- **Motor:** `audi5` (2.1 20V Turbo), neue Bauart `I5` im Motormodell (fünf Zylinder, Zündspulen, Krümmer, Trompeten, Zoomies).
- **Klang:** neue Bank `i5`: Vierzylinder-Aufnahme so umgestimmt, dass die Zündfrequenz stimmt, dazu eigene Färbung. Nachgemessen: 125 Hz bei 3000/min, 250 Hz bei 6000/min.
- **Werte:** 306 PS, 350 Nm, 1298 kg, 4,9 s, 250 km/h, im Spiel nachgemessen. 103.000 €. Preise der anderen Autos unverändert. Allrad wie beim R34 nur über Grip und Wirkungsgrad.
- Neuer Lack „Tornadorot“ (Serienfarbe).

## Geprüft
- `tools/kitcheck.mjs quattro`: 165 Teile-Mischungen, 0 Fehler. `tools/wingcheck.mjs`: alles fest. Lose Teile: keine (Serie, Kits, Hauben, Turbos).
- Bodenfreiheit: alle Fahrwerke, Serie und Kit, tiefste Höhe: kleinste Luft 3,2 cm.
- Verkehr, Polizei, Detailstufen, Garage mit offener Haube und alle Tauschmotoren bauen ohne Fehler.
- Im Spiel: Garage angesehen und kurz gefahren (Anfahren, Beschleunigen). Nicht in einem Rennen gefahren.
- [Bild](bilder/2026-12-25-audi-sport-quattro.jpg)

## Offen
- Urteil von Julius.
- Die Ringe sind etwa doppelt so groß wie im Vorbild: kleiner sind sie in 24 Voxel/m nicht als Ringe lesbar.
- Die Oberkante der Kotflügel sitzt eine Voxelreihe höher als am Vorbild, damit der Reifen beim tiefsten Fahrwerk Platz hat.
- Schriftzüge „Audi“ und „quattro“ am Heck fehlen, in 24 Voxel/m sind sie nicht lesbar.

# 2026-12-12 – Nachtlicht: Fenster und Laternen

## Gewünscht (Julius)
Fenster sollen nachts realistisch leuchten: nie alle, bei Hochhäusern viele, bei mittleren Häusern nur vereinzelte. Straßenlaternen sollen auch leuchten.

## Umgesetzt
- Neue Glas-IDs mit Gruppe `win` (128–139 Hochhaus-Glasfarben, 140–141 Mittelhaus-Glas): gleiche Farbe wie normales Glas, landen in `vox.js` in einem eigenen Puffer und werden mit `winMat()` (`src/neuwelt/welt.js`) gezeichnet; nachts kommt warmes Innenlicht dazu (Stärke = `NEON.value`, derselbe Nachtregler wie für die Neon-Schilder).
- Hochhäuser (`hochhaus.js`, `litT`): Grundrate je Turm 40–75 %, je Geschoss ±35 %, höchstens 88 %, dann Zufall je Fensterachse; Lobby-Glas zu 75 % an.
- Mittelhäuser (`mittelhaus.js`): je Fenster 14 %, Schaufenster 45 %; Kantenindex `ed.ei` neu, damit Fenster an verschiedenen Fassaden unabhängig sind.
- Laternen: je Laterne additiver Lichtfleck (r = 6,5 m) unter dem Leuchtenkopf und schwacher Lichtkegel, InstancedMesh pro Kachel, nur sichtbar wenn `NEON.value` > 0.
- Flug-Ansicht: nachts beginnt der Nebel später (0,7 statt 0,45 der Sichtweite), damit ferne Lichter sichtbar sind.
- Geprüft in `tools/neuwelt.html` (Plateau-Ansicht) bei Nacht und Tag: Fenster tagsüber unverändert, nachts Hochhäuser etwa halb, Mittelhäuser vereinzelt, Lichtflecken an den Straßen.

## Offen
- Laternen beleuchten Autos/Fassaden nicht wirklich (nur Lichtfleck); echte Lichter für die nächsten Laternen wären möglich, wenn die Welt ins Spiel kommt.
- Bankhaus und Lagerhallen haben noch keine beleuchteten Fenster.
- Einzelne Türme mit glatter Fassade ohne Fensterraster bleiben nachts dunkel (haben auch tagsüber keine Fenster).
- Nachtmodus gibt es bisher nur in der Flug-Ansicht; im Spiel muss `NEON.value` später an den Tag-Nacht-Zyklus gekoppelt werden.

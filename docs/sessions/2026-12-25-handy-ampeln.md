# 2026-12-25 – Handy unspielbar: Ursachen gemessen, Ampeln entlastet

## Gewünscht
Julius: Das Spiel ist auf dem Handy unspielbar, woran liegt das? Danach: nur die Ampeln beheben.

## Ursachen (gemessen am PC, RTX 4060, Testlink-Datei, 844×390, Schatten aus)
- 1,7–3,3 Mio. Dreiecke pro Bild. Davon 1,48 Mio. Ampelmasten: alle 362 der Stadt wurden immer gezeichnet (`frustumCulled = false`), je 4.100 Dreiecke.
- Start: ~15 s am Stück auf dem Hauptthread (SpielWelt ~7 s, davon buildHouses 3,7 s).
- Losfahren: ~15 s, davon 11 s Kacheln im 70-m-Umkreis synchron (`updateStreaming` mit `Infinity` in `src/neuwelt/spiel.js`). Danach ~18 s, bis alle Kacheln stehen (1 Worker auf Touch-Geräten).
- Speicher des Seitenprozesses 1,4–1,7 GB.
- Laternen/Bäume: bis zu 485 von 989 Zeichenaufrufen.

## Umgesetzt
- `src/worldfx.js`: Ampelmasten in drei Detailstufen (16/m bis 64 m, 8/m bis 160 m, 4/m darüber). `TrafficLights.sicht()` zeichnet je Bild nur Masten im Blickfeld, mit Schatten auch nahe hinter der Kamera. Ausblenden bei Rennen läuft über dieselbe Auswahl.
- Ergebnis an 6 Kreuzungen: 8–38 Tsd. statt 1.484 Tsd. Dreiecke für Ampeln; gesamt 0,2–1,2 Mio. (Welt dabei noch nicht überall fertig geladen).
- Vergleich der Stufen (vorne, schräg links/rechts, Seite): `bilder/2026-12-25-ampel-stufen.png`. Der fernsten Stufe fehlt der gelbe Rand.

## Offen
- Am echten Handy testen (Pause → Messung).
- Losfahren und Start aufteilen, Speicher senken, Laternen zusammenfassen, dichte Viertel (Kacheln bis 1,55 Mio. Dreiecke) auf dem Handy früher gröber.

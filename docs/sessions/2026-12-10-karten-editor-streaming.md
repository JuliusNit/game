# 2026-12-10 – Karten-Editor und Welt-Streaming

## Gewünscht
- Julius will die Karte neu machen: quadratisch, 4× so groß. Frage: kostet eine größere Karte Leistung?
- Streaming einbauen, damit die Größe nicht bremst.
- Eine Fläche zum Einzeichnen: Straßen nach Hierarchie, Wasser, Zugstrecke, als Geraden und mit Pinsel. Danach erklärt Julius, was auf welcher Ebene liegt.

## Umgesetzt
- `tools/karteneditor.html` (eigenständige Seite, ohne Abhängigkeiten): 1280 × 1280 m, Raster 10/50/100 m, Norden oben.
  - Arten: Highway, Boulevard, Allee, Straße, Gasse, Landstraße, Zug (Linien mit echter Breite), Wasser (2-m-Raster), Radierer.
  - Werkzeuge: Linie (Klick-Punkte, Shift = 15°, Doppelklick/Enter/Rechtsklick beendet), Pinsel (frei, Straßen werden vereinfacht, Form „kurve“), Auswahl (Art, Form, Ebene, Notiz, Punkte ziehen/einfügen/löschen).
  - Einrasten an Punkten und Linien (Kreuzungen/Einmündungen) und am 5-m-Raster; Nummern an jeder Linie, damit Julius sie beim Erklären nennen kann.
  - Speichern: automatisch im Browser; „Speichern“ schreibt `docs/karte/layout.json` über ein Dev-Server-Plugin in `vite.config.js` (`/__karte`); Export/Import als JSON.
  - Alte Karte (`docs/karte.png`) kann mittig (320–960 m) eingeblendet werden.
- Streaming in `src/world.js`: `buildMeshes()` baut nur noch die festen Teile; `buildChunk()` + `updateStreaming(x, z, r, budgetMs)` bauen 32-m-Kacheln im Umkreis Sichtweite + 16 m (nahe < 64 m sofort, sonst 4 ms Budget je Bild) und geben Kacheln weiter als r + 48 m frei. Aufruf jedes Bild in `main.js` an der Kamera.
- Gemessen (PC): Start 215 statt 400 Kacheln, 1,67 statt 3,24 Mio. Eckpunkte; Bau einer Kachel ≈ 5 ms; nach Sprung ans andere Ende 152 Kacheln, keine Löcher im Bild.

## Offen
- Julius zeichnet die neue Karte und erklärt die Ebenen.
- Weltgenerator auf das Layout umstellen. Dabei die Voxel-Daten selbst kachelweise erzeugen/halten (1280² × 84 B ≈ 140 MB als ein Block wäre fürs Handy zu viel); feste Meshes (Hänge, Decks, Bordsteine, Dächer) ebenfalls kachelweise.
- Verkehr/NPCs weit weg nur grob simulieren, wenn die Karte größer ist.

## Links
- Editor online (eigenes Artifact, nicht der Testlink): https://claude.ai/artifact/YJjXC2xKeHR34tcEQEAmGY (Slug `fd852591-898a-4034-aac4-67f62323960d`). Dort geht „Export“ nicht (Artifacts dürfen nichts herunterladen), dafür „Kopieren“ und den Text in den Chat einfügen. Speichert im Browser.
- Testlink aktualisiert auf main 3d80472.

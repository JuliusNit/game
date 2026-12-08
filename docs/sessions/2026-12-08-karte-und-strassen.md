# Session 2026-12-08 – Kreuzungen, Rampen, Brücke, Zoom-Karte

## Gewünscht
- Straßen sollen sich nicht überschneiden.
- Brücke soll nicht schon über Land anfangen und dabei Dinge überschneiden.
- Autobahnauffahrten sollen von der Straße abzweigen statt auf ihr zu liegen.
- Karte zoombar, Orte mit weißen Symbolen (Garagentor = Garage, Auto = Autohaus, Geldschein = Bank usw.).

## Umgesetzt
- **Überschneidungen gefunden per Skript** (Zelle gehört zu zwei Straßen außerhalb einer Kreuzung) und behoben:
  - Diagonale neu geführt (`citygen.js`), West-Ost-Straßen enden an der Uferstraße, Nord-Süd-Straßen (`vertPieces`) enden an echten Querstraßen (`stops`) statt schräg in die Uferstraße zu laufen.
  - Spitzwinklige Kreuzungen: Freiraum `clear = (h_i+h_j)/sin(Winkel)+1` (max. 24 m) in `world.js`.
  - Alle Pfade mit 0,5 m Punktabstand (vorher übersprungene Zellen).
  - `roadmarks.js`: Markierungen auf fremder Fahrbahn werden ausgelassen (`foreign`). Rest: wenige Zellen an Boulevard-Ecken.
- **Diagonale** endet am Sternplatz (205,300); der Abschnitt nach Nordosten zur Brückenallee ist weg, dort sind jetzt zwei ganze Blöcke (Wunsch von Julius: "zwei Blöcke, nicht die Fitzel").
- **Hängebrücke** (`landmarks.js`): Hänger nur über Wasser, Seitenfeld-Seile fallen zur Kaimauer ab und enden in Betonankern.
- **Rampen** (`citygen.js` `FEEDERS`, `world.js`): Rampen erreichen den Boden in der Achse eines eigenen Zubringers (Ost x=514, Süd x=372, Südwest x=248), der als T-Kreuzung ins Netz geht. Tiefe Deck-/Geländerzellen über Straße werden entfernt.
- **Karte** (`main.js`, `index.html`, `style.css`): `mapView` mit Zoom 1–8, Ziehen verschiebt, Mausrad/Pinch/+/− zoomt, Antippen setzt/löscht Wegpunkt, ✕ schließt. 12×12-Pixel-Symbole (weiß auf farbigem Abzeichen) auf großer und Minikarte. Alte Farblegende entfernt.
- **Bugfix**: Endlosschleife in `RoadMarks.strip` (Strich-Grenze, Schritt kleiner als Gleitkomma-Auflösung) – Mindestschritt 1 mm.
- `setPointerCapture` in try/catch (wirft bei ungültiger Pointer-ID).

## Geprüft
- Node-Renderer der Karte (PNG) und Überschneidungs-Skript; Init-Zeiten (RoadMarks 46 ms).
- Browser: Karte öffnet, zoomt, verschiebt, Symbole sichtbar, Antippen setzt Wegpunkt + Route, keine Konsolenfehler.

## Offen
- Auf dem Handy (Pinch-Zoom) nicht getestet.
- Wenige Restzellen an Boulevard-Ecken, wo Fahrbahnen leicht ineinander laufen.
- Zubringer-Enden: Verkehr wendet dort (kein Ziel dahinter).
- Rampen nicht im Fahrspiel durchgefahren, nur auf gerenderter Karte geprüft.

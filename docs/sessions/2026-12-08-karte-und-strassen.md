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
- **Diagonale**: erst nördlich des Sternplatzes entfernt (Missverständnis), dann auf Julius' Skizze hin richtig umgesetzt: „Diagonale Nord“ gerade vom Sternplatz (205,300) zur Brückenallee am Ufer; W265 endet an der Westachse, WV248 hat keine Stücke zwischen z = 230 und 300. Ergebnis: zwei dreieckige Blöcke statt Splitter.
- **Hängebrücke** (`landmarks.js`): Hänger nur über Wasser, Seitenfeld-Seile fallen zur Kaimauer ab und enden in Betonankern.
- **Rampen** (`citygen.js` `FEEDERS`, `world.js`): Rampen erreichen den Boden in der Achse eines eigenen Zubringers (Ost x=514, Süd x=372, Südwest x=248), der als T-Kreuzung ins Netz geht. Tiefe Deck-/Geländerzellen über Straße werden entfernt.
- **Karte** (`main.js`, `index.html`, `style.css`): `mapView` mit Zoom 1–8, Ziehen verschiebt, Mausrad/Pinch/+/− zoomt, Antippen setzt/löscht Wegpunkt, ✕ schließt. 12×12-Pixel-Symbole (weiß auf farbigem Abzeichen) auf großer und Minikarte. Alte Farblegende entfernt.
- **Bugfix**: Endlosschleife in `RoadMarks.strip` (Strich-Grenze, Schritt kleiner als Gleitkomma-Auflösung) – Mindestschritt 1 mm.
- `setPointerCapture` in try/catch (wirft bei ungültiger Pointer-ID).

- **Echte Anschlussstellen** (Wunsch nach Fotos realer Autobahnausfahrten, „Trompete“):
  - `citygen.js` `highwayLayout`: `exitRamp`/`entryRamp` bauen einspurige Rampen (half 3,5) rechts der Fahrtrichtung (dir = +1 fährt in +s, rechts = +n = Stadtseite). Keil 7,3 → 11 m, Parallelstreifen bei 11 m, Trenninsel bei 14,5 m. Höhen über Schlüsselpunkte (`mk`), Profil 30 % Smoothstep + 70 % linear.
  - 8 Rampen: Ost Aus/Auf (Halbanschluss), Süd Aus (Stadtseite) / Auf (Außenseite), Südwest Auf (Stadtseite) + Trompete (Schleife r = 16 m um (230, 580), Bogenrampe außen herum), West Aus zur Wüstenpiste. Aux-Streifen: Auffahrt Ost → Ausfahrt Süd, Auffahrt Südwest → Ausfahrt West.
  - Zubringer (`FEEDERS`): Süd und Südwest unterqueren den Highway; Anschluss-Stücke bei z = 528.
  - `world.js`: Deck-Breite je Rampe (`r.half`); `relaxMin`-Feld senkt Gelände unter/neben Decks (max. Deckhöhe − 1,5 m, Böschung 0,6).
  - `roadmarks.js`: Highway-Randlinie wird an Rampen zum unterbrochenen Breitstrich; Rampen mit Randlinien statt Mittellinie. `landmarks.js`: Schilderbrücken nur vor Ausfahrten.
  - Steigungen 9–12 % (mehr Platz gibt die Stadt nicht her; echte Rampen hätten ~6 %).

- **Kleeblatt und 90°-Abfahrt** (Wunsch: „cloverleaf-artige Kreise als Abfahrt und 90-Grad-Kurven als Abfahrt, wo Platz ist“): Süd-Außenseite = Schleife (`arc(388, 581, 16, -90, 180)`) statt Parallel-Auffahrt; Ost = 90°-Bogen (`arc(490, 315, 20, 0, 90)`) auf den Ring bei z = 335 statt Parallelrampe zum Zubringer. Zubringer Süd jetzt gerade bis z = 588, Zubringer Ost nur noch südlich des Hafenboulevards.
- **Sand auf Fahrbahnen** (Julius: „nur auf den Straßen weg“): `deckLim` = Deckhöhe − 2,2 m mit Böschung 0,3; Zwickel zwischen zwei tiefen Rampen (< 1,6 m) werden asphaltiert (`gore`). Prüfung: keine Zelle mit Gelände über der Deckhöhe (außer Tunnel am Weltrand).

- **Karten-Symbole** (Wunsch: „die weißen Sachen dicker, aber keinen Hintergrund, keinen orangenen Kasten, und genau“): `iconSprite(kind, p)` in `main.js` baut aus `ICON_ART` (12×12) ein Sprite: jedes Kunst-Pixel p×p, um p−1 verdickt, weiß, mit 1–2 px schwarzer Kontur; Cache pro Größe. Große Karte zeichnet mit p = 2,2–2,8 × DPR, Leinwand wird beim Öffnen auf Geräte-Pixel gesetzt. Bank und Paket neu gezeichnet.

## Geprüft
- Rampen-Simulation im Browser (Pure-Pursuit-Autopilot mit `player.update`): alle 8 Rampen ohne Aufprall durchfahren, Endhöhen stimmen.
- Node-Renderer der Karte (PNG) und Überschneidungs-Skript; Init-Zeiten (RoadMarks 46 ms).
- Browser: Karte öffnet, zoomt, verschiebt, Symbole sichtbar, Antippen setzt Wegpunkt + Route, keine Konsolenfehler.

## Offen
- Auf dem Handy (Pinch-Zoom) nicht getestet.
- Wenige Restzellen an Boulevard-Ecken, wo Fahrbahnen leicht ineinander laufen.
- Zubringer-Enden: Verkehr wendet dort (kein Ziel dahinter).
- Rampen nicht im Fahrspiel durchgefahren, nur auf gerenderter Karte geprüft.

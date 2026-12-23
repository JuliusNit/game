# 2026-12-23 – Karte klar, alle Rennen, Info-Karten

## Gewünscht
Julius: Auf der Karte erkennt man nichts. Highway und Rampen klar zeichnen und vom Gewerbe trennen, Häuser nicht grün, sondern in echter Farbe von oben. Alle Rennen anzeigen, Sachen ein- und ausblenden. Rennen antippen: Startgeld, Zielgeld, Gegner mit kleinen Avataren, dann annehmen und hinfahren. Symbole antippen ohne Teleport, nur Garagen mit „Unendlich Geld“ teleportieren, sonst Ziel setzen.

Nachtrag von Julius: Die Infos nicht in der rechten Leiste, sondern in einem Kasten direkt am Symbol (rechts, links, darüber, je nach Platz), mit benötigtem Level.

## Umgesetzt
- `src/neuwelt/karte.js`: Kartenbild 2 px/m. Straßen als Linien (Tunnel, Boden, Brücken, Bahn, Rampen, Highway). Dachfarben kommen aus denselben Bauplänen wie die 3D-Häuser; das kostet rund 2,5 s und läuft deshalb nebenbei (Startbild, Garage, offene Karte). Bis dahin sind die Häuser graubraun.
- `src/streetrace.js`: kein Würfeln von 3 Angeboten mehr, alle Strecken bekommen Marker (`marke`, nebenbei vorbereitet mit `schritt`). Andere Klassen: blasses Symbol, kein Kreis in der Welt. Gegner-Treff nur noch am nächsten Rennen.
- `src/karteSeite.js`: Info-Kasten (`#map-box`, `platz()` sucht den Platz am Symbol) und Filter rechts (`#map-seite`, `state.karteAus`). Das Level ist die Leistungsklasse (D bis S+): „Benötigt“ neben „Dein Auto“. `src/avatar.js`: Porträts aus der Spielfigur (`FAHRER_LOOK`).
- `src/main.js`: `game.angenommen` startet das Rennen am Start ohne zweites Fragen. Dicht beieinander liegende Rennen teilen sich ein Symbol mit Zahl (antippen = Liste).

## Geprüft
Im Browser: Annehmen und Start bei Straßenrennen, Drag (ausgesuchter Gegner) und Drift, zu wenig Geld, Garage mit und ohne „Unendlich Geld“, Filter. Kästen aller Rennen in 1280×800 und 844×390: ganz im Fenster, keiner verdeckt sein Symbol.

## Offen
- Auf einem echten Handy noch nicht gemessen, wie lange die Dächer zum Nachzeichnen brauchen.

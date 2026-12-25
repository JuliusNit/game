# Rennlinien auf der großen Karte (2026-12-25)

**Gewünscht:** Ein Bild der Karte mit den Linien aller Rennen, danach dieselbe Darstellung im Spiel.

**Umgesetzt**
- Bild `docs/karte-alle-rennen.png`: alle 71 Rennen mit Nummer, Name, Länge und Runden.
- `src/kartenLinien.js` (`RennLinien`): Farbe je Rennen, Versatz für Rennen auf derselben Straße, Zeichnen auf der großen Karte. Rechnet nur neu, wenn sich die sichtbaren Rennen ändern (gemessen 30 ms für alle 71).
- `drawBigMap` in `src/main.js` zeichnet die Linien unter die Symbole; während eines Rennens sind sie aus.
- `src/karteSeite.js`: Schalter „Rennlinien“ (gespeichert in `state.karteAus`), Linienfarbe im Infokasten und in der Liste.

**Offen**
- Bei bis zu 17 Rennen auf einer Straße ist das Bündel breiter als die Straße. Ausweg: Schalter „Rennen anderer Klassen“ aus.
- Minimap unverändert, ohne Rennlinien.

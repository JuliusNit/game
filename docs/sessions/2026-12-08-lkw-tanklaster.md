# Session 2026-12-08 – LKW, Tanklaster, Explosionen, Schießen

## Gewünscht
„Füge LKWs hinzu, vor allem auf der Autobahn aktiv, manchmal Tanklaster, welche explodieren, wenn man mit einer gewissen Geschwindigkeit reinfährt oder sie anschießt.“

## Umgesetzt
- **LKW-Modelle** (`src/trucks.js`): Koffer-LKW und Tanklaster, 3-Achser mit Fahrerhaus, 9,6 × 2,5 × 3,7 m, in **16 Voxel pro Meter** (Feinheits-Regel). Doppelbereifung hinten, Kühlergrill, Scheinwerfer, Spiegel, Trittstufen. Koffer mit Firmenstreifen und Hecktüren; Tank mit Verstärkungsringen, Laufsteg, Domdeckeln, Leiter, orangen ADR-Warntafeln und rotem Gefahrzettel. Geometrie wird je Typ/Farbe einmal gebaut und geteilt. Ausgebrannt = dunkles Material.
- **Verkehr** (`src/traffic.js`): 8 LKW auf dem Highway (rechte Spur, ~80 km/h), 4 in der Stadt (~30 km/h); jeder dritte ist ein Tanklaster. Abstandshalten rechnet die LKW-Länge mit ein. Massen: Koffer-LKW 12 t, Tanklaster 24 t; Trägheitsmoment aus den Maßen (Kasten). Ein Pkw prallt also von einem Tanklaster ab und schiebt ihn kaum.
- **Explosion**:
  - Rammen: ab **50 km/h Aufprallgeschwindigkeit** (aus dem Stoßimpuls berechnet: v = j / ((1+e)·m_red)). Getestet: 35 km/h → kein Knall, 65 km/h → Explosion.
  - Beschuss: **3 Treffer** → Explosion.
  - Effekte (`src/explosion.js`): Feuerball aus Voxel-Partikeln (weiß-gelb → orange → rot → dunkel), schwarzer Rauch, glühende Trümmer mit Schwerkraft, Lichtblitz, 22 s nachbrennendes Wrack, lauter Knall, Kamerawackeln.
  - Druckwelle (24 m): schleudert Spieler und Polizei weg und hebt sie an (Stoß ~ 1/Masse), schiebt Verkehr weg; Tanklaster in < 14 m zünden kettenartig mit.
  - Wrack bleibt 25 s als festes Hindernis stehen, dann kommt der Laster neu (Highway: aus dem Tunnel).
  - Fahndung +1, wenn der Spieler die Explosion verursacht hat.
- **Schießen** (gab es vorher nicht): Taste **F** oder Handy-Button **SCHUSS** (über der Handbremse). Schuss nach vorn aus dem Auto, 150 m, ~7 Schuss/s, Leuchtspur, Mündungsfeuer, Funken, Treffer an Wänden/Fahrzeugen. Getroffene Autos bremsen; Schuss auf Polizei = Fahndung +1.
- Fehler behoben: Die Vorprüfung in `Traffic.collide` nahm feste 6 m an und übersah dadurch Heck-Aufpralle bei langen LKW.

## Offen
- Kein Leben/Schaden für den Spieler (Explosion schleudert nur).
- Zielen nur geradeaus nach vorn (kein freies Zielen).
- Polizei schießt nicht zurück.
- LKW untereinander/mit Verkehr: keine Kollisionen (wie bei den Autos).
- Am Handy prüfen: Platz und Größe des SCHUSS-Buttons, Leistung bei Explosionen.

# 2026-12-20 – Immobilienmakler

## Gewünscht (Julius)
- Neuer Laden „Immobilienmakler“: hinfahren, reingehen, innen 24 Voxel/m.
- Immobilien mit Pfeiltasten wechseln, mit dem Finger ein 3D-Modell drehen. Kein Dach, die zwei Wände zur Kamera fehlen (man sieht Boden + zwei hintere Wände). Blick von links oben, etwas rausgezoomt.
- Immobilien kaufen, relativ teuer.
- Nur die Anfangsgarage ist eine echte Garage. Die anderen sind z. B. alte Fabrik, Garage in einem Haus, modernes Lagerhaus – erstmal diese 4 Varianten.
- Jede an einem anderen Ort, Karte oben rechts zeigt ungefähr, wo.

## Umgesetzt
- `src/immobilien.js`: Liste `IMMO` (Startgarage 0 €, Haus mit Garage 180.000 €, Alte Fabrik 420.000 €, Modernes Lagerhaus 950.000 €), Innenausbau je Immobilie (`shellWall`, `shellExtras`, `shellFloor`, Palette ab Nr. 50) in 24 Voxel/m, Modell `buildImmoModel()` aus Boden + 4 Wänden als getrennte Teile.
- `src/garage.js`: `build(state, style)` – Startgarage wie bisher (Wände aus der Einrichtung), sonst Wände/Fenster/Türen der Immobilie; Haus mit weißer Decke ohne Stahlträger. Boden, Licht und Möbel bleiben Einrichtung.
- `src/makler.js`: Büro innen (24 Voxel/m): Parkett, Logo-Wand IMMOBILIEN, zwei Bilder, Ordnerregal, Wasserspender, Pflanzen, Schreibtisch mit Bildschirm, Kundenstühle, Modelltisch 2 × 2 m (Platte auf 20/24 m, damit nichts beim Rastern verrutscht).
- `src/interior.js`: Laden-Art `makler`; `setImmo()` stellt das Modell (1:9) auf eine mitdrehende schwarze Sockelplatte; `updateImmo()` blendet die zwei Wände aus, deren Außenseite zur Kamera zeigt.
- `src/main.js`: Makler-Ansicht wie Autohaus (Leiste unten, Pfeile, Wischfläche), Finger/Maus dreht, Pfeiltasten wechseln, Kauf-Knopf, Stadtplan oben rechts (`#mk-map`, Kreis um die Lage). Besitz in `state.homes`; gekaufte Garagen bekommen eine Karten-Markierung und sind betretbar; `enterGarage` baut den passenden Innenausbau. Neues Karten-Symbol (Haus, türkis).
- `src/neuwelt/spiel.js`: Makler-Läden sind jetzt Orte (betretbar). Zusatz-Garagen heißen wie die Immobilie und haben `size`; pro Immobilie genau ein Ort (die zweite „Große Garage“ und das zweite „Haus mit Garage“ sind keine Garagen-Orte mehr).
- `src/tuning.js`: `homes: ['start']` im Spielstand, alte Stände bekommen es beim Laden; „Unendlich Geld“ (`unlockAll`) gibt alle Immobilien.
- Geprüft im Browser: 4 Modelle × 3 Drehwinkel, 3 Garagen-Innenräume × 3 Kamerawinkel, Kauf (Geld weg, Karte, Garage betretbar mit richtigem Ausbau), Eingang zu Fuß („Betreten: Immobilienmakler“).

## Offen
- Außen sehen die Gebäude noch aus wie vorher: die „Alte Fabrik“ ist außen die einstöckige Hof-Garage, das „Modernes Lagerhaus“ die Große Garage im Gewerbe. Außenansicht passend umbauen (Backstein-Werkhalle mit Bogenfenstern, moderne Paneelhalle).
- Alle Immobilien sind innen gleich groß (12 × 10,5 m wie die Startgarage); echte Größen (Haus kleiner, Lagerhaus größer) bräuchten eine Garage mit variabler Raumgröße.
- Fenster leuchten als Tageslicht, auch nachts.
- Verkaufen von Immobilien gibt es nicht.

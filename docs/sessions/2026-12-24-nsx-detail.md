# 2026-12-24 – Honda NSX nach Fotos neu, Klappscheinwerfer

## Gewünscht (Julius, 5 Fotos)
- NSX verbessern: soll echt aussehen, alle Details, Lichter, Tiefe der Teile, echte Einkerbungen und Linien.
- Scheinwerfer klappen beim Fahren hoch, auch getunte, sonst eingefahren.

## Umgesetzt
- **`src/nsxForm.js`** (Muster wie Supra/R34/S14, gemeinsame Werkzeuge `src/formTools.js`): Form aus dem Seitenfoto ausgemessen, schwarzes Dach mit Säulen, dreieckige hintere Seitenscheibe, Lufteinlass hinter der Tür (läuft tief ein, schwarze Lamellen), Kühleröffnung mit Strebe, seitliche Schächte, Blinkerband, Seitenleuchten, durchgehendes Leuchtenband, Spoiler mit Luft darunter, Kennzeichenmulde, ovale Endrohre, Emblem, Fugen und Sicken.
- **Klappscheinwerfer:** `model.popup` in `src/carModel.js`: `set(0…1)`, `zu(dt, auf)`, `fahrt(tempo, licht)`. Eingeklappt ist der Deckel die Karosseriehaut (bündig, Spalt rundum, auch mit Folie). Ausgeklappt: Kasten mit Halogen, Xenon-Linse oder zwei LED-Feldern je nach Licht-Tuning.
- **Wann:** `Car.syncModel` ruft `fahrt` auf (Spieler und Gegner). Ab 3 km/h auf, nach 2 s Stand zu. Nachts bleiben sie beim Spieler auch im Stand oben, sonst wäre das Licht weg. In der Garage zu, im Menü „Licht“ zum Ansehen auf.
- Neue Form-Werte: `wellArc` (Kotflügel folgt dem Rad als Bogen), `tipOwn`/`tipZ`/`tipEnd` (eigene Endrohre), `tailDiff` (Heck unten voll mit Diffusor), `seat` (Innenfarbe).

## Geprüft
- `tools/kitcheck.mjs nsx`: 165 Teile-Mischungen, 0 Fehler. Die 10 anderen Autos sind Voxel für Voxel gleich wie vorher auf `main`.
- Bodenfreiheit: alle Fahrwerke × 3 Bodykits, tiefster Punkt 3,3 cm.
- Im Spiel: Garage, Licht-Menü, losfahren, stehen am Tag, Nacht. Gegner im NSX wurden nicht in einem Rennen angesehen.

## Offen
- Urteil von Julius. MX-5 und RX-7 haben im Original auch Klappscheinwerfer, im Spiel sind sie noch aufgemalt.

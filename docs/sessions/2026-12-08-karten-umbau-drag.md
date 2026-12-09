# 2026-12-08 – Karten-Umbau: Drag-Strecke, Bahn-Viadukt, Highway-Ende, Baumarkt, Grünflächen

## Gewünscht (Julius)
- Gameplay realistischer: Baustellen-Aufträge mit Baumarkt, Menschen in Verkehrsautos, Polizei nach Sternen (1 normal, 2 dicke Wagen, 3 Hubschrauber, 4 SWAT, 5 Militär, schießen, aussteigen; Tod = Garage, Bargeld weg), Rennen (Drag-Strecke mit Tunern, Musik, Wette; lila Drift-Flaggen; grüne Straßenrennen-Flaggen). Map NICHT vergrößern.
- Erst eine Karte mit Planquadraten, dann nach Julius' Ansage:
  - Highway am Ost-Ende (Hafenplatz) auf den Boden absenken und in die Straße münden lassen, nördlicher Teil kein Highway mehr.
  - Bahn an der Highway-Kreuzung rechts nach Süden, auf Stelzen durch die Blocks, unten raus (über/unter dem Highway).
  - Berg weg, dort Straßen und Blocks; Drag-Halle J2, Drag-Strecke K2–L5 bzw. K2–L7, Häuser K8/L8, Baumarkt C8.
  - Grünflächen (wie G7) beleben: Brunnen, Café-Stühle usw.

## Umgesetzt (Branch claude/karte-umbau)
- `tools/mapgen.mjs` → `docs/karte.png` (Draufsicht, Raster A–M × 1–13, je 50 m).
- `geo.js`: FLATS/inFlat/flatDist (ebene Flächen statt Berg), DRAG, BAUMARKT, railLayout (Bogen R 36 m, Viadukt x=405 auf 17 m über Stadtniveau).
- `citygen.js`: Serpentine/Touge/Gipfel/Zubringer Ost entfernt; Highway endet bei (531,428) ebenerdig (Höhe über 110 m weich abgesenkt), Hafenboulevard bis x=604, neue Straßen im Ostviertel, Dragzufahrt, Baumarktstraße; Pads für Strecke, Fahrerlager, Zuschauer- und Baumarkt-Parkplatz.
- `world.js`: Berg weg, Bahndamm mit Erd-/Grasböschung, Viadukt (Platte, Brüstung, Pfeiler alle 15 m, Tunnel in der Südwand, Gehweg darunter), Chunk-Höhe berücksichtigt das Viadukt.
- `dragstrip.js` (neu): Leitwände, Reifenstapel, zwei Tribünen mit Dach (7 Reihen, Zuschauer), START-/ZIEL-Brücke, Christmas Tree, Halle „DRAG CLUB“ (J2) mit Toren, Pflasterflächen; Baumarkt mit Schaufenstern, Warenannahme, Schild, Paletten.
- `dragprops.js`/`parkprops.js` (neu, 16 Voxel/m): Zuschauer (teils jubelnd), Startampel, Boxen, Flutlicht, Reifen, Paletten; Brunnen groß/klein, Café-Tische mit Schirmen, Kiosk, Schaukel, Rutsche.
- `buildings.js`: `furnish()` belebt Parks und Höfe (Abstandsregel, Abwechslung).
- `roadmarks.js`: Drag-Markierungen; `traffic.js`: Highway-Verkehr dreht vor dem ebenerdigen Ende außer Sicht um; `worldfx.js`: Zuggleis-Höhe/Kollision fürs Viadukt.
- Geprüft im Browser aus mehreren Winkeln: Strecke (Fahrersicht, schräg, oben), Halle, Highway-Abstieg, Viadukt in der Stadt und über dem Highway, Südportal, Häuser K8/L8, Spielplatz G7, Café-Plätze. Keine Konsolenfehler.

## Offen
- Alle Gameplay-Teile (Baustellen, Baumarkt innen, Menschen in Autos, Polizei-Stufen/Militär/Schießen/Tod, Drag-Rennen mit Tunern/Wette/Ladebildschirm/Ampel, Drift- und Straßenrenn-Flaggen).
- Reihenfolge Sterne 3/4 (Hubschrauber/SWAT) von Julius noch zu bestätigen.
- Tribünen/Viadukt sind 1-m-Blöcke (docs/objekte-aufloesung.md).

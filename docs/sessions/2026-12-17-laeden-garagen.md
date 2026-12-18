# 2026-12-17 – Läden im Erdgeschoss, ebene Hinterhöfe, Garagen

## Gewünscht
Julius (zwei Screenshots der Flug-Ansicht: Tokio-Häuserzeile mit „TUNING“ eingezeichnet, schräger Hinterhof bei x 454 / z 308):
- Läden nicht als eigene Gebäude, sondern im Erdgeschoss bestehender Häuser (egal welcher Stil). Autohaus mit Glasfront, man sieht Autos drin, „AUTOHAUS“ drüber; 2 Autohäuser in der Stadt; Tuning-Läden mit Schild wie im Bild. Kreis auf dem Gehweg (aussteigen, reinlaufen). Gut verteilt, Icons auf der Karte – aber viel kleiner.
- Hinterhöfe flach auf der Höhe, auf der man reinfährt; Häuser und Gelände drumherum dürfen schräg bleiben, Lücken bleiben (Durchfahrt). In Höfe gerne Tuning-Treffen und Garagen (Optik).
- Garagen nach Größe: 2 große in den Industriegebieten an der Autobahn, eine im Hinterhof (einstöckig im hinteren Drittel, offene Tore, Autos drin, davor geparkt – Tuner und normale), 1–2 Einfamilienhäuser mit Garage. Start mit einer kleinen Garage im Hinterhof aus Bild 2.
- Neuer Laden: Immobilienmakler (später: Garage upgraden, mehr Stellplätze/Hebebühnen/Sofas). Erst mal nur Orte festlegen und bauen.

## Umgesetzt
- `src/neuwelt/orte.js` (neu): Voxel mit 24/m.
  - `planLaden`/`ladenOps`: Laden-Umbau über ein fertiges Mittelhaus (malt über die Hausspannen, daher jeder Stil). Autohaus: Glasfront mit Pfosten und Tür, heller Boden, 2–3 Autos schräg (eins auf Podest), Theke, Schild AUTOHAUS. Tuning: schwarze Front mit zwei offenen Rolltoren (Warnstreifen-Zargen, aufgerolltes Tor), Auto auf gelber Hebebühne, zweites Auto, Werkzeugwagen, Reifen, Schild TUNING (rot). Makler: Glasfront mit Aushängen (Haus-Bildchen), zwei Schreibtische mit Stühlen, Schild IMMOBILIEN (petrol). Schilder mit erhabenen 5×7-Buchstaben (pixelfont.js), nachts leuchtend; alte Markisen/Ladenblenden des Hauses werden entfernt; Schrift nie gespiegelt.
  - `carOps`/`makeCar`: Voxel-Autos (Karosserie mit Radhäusern, Kabine mit Scheiben, Lichter, Grill), Tuner tiefer und bunt mit Heckflügel, Streifen, farbigen Felgen, Schwellern.
  - `planGarage`/`dekoOps`: Garagenbauten (Putz, Flachdach mit Attika, offene Tore mit aufgerolltem Tor oder geschlossene Sektionaltore mit Textur, Trennwände, Deckenlicht, Werkbank/Schränke/Reifen hinten), offene Garage eines Einfamilienhauses (schneidet in kleinhaus.js hinein).
  - Neue Farb-IDs 94–96, 182, 183, 221–223, 253 (waren in der neuen Welt frei). Glas (94) ist durchsichtig: eigener Puffer in `vox.js`, Material `glasMat` in `welt.js`.
- `src/neuwelt/haeuser.js`:
  - `flatYard`: Hof jedes Mittel-/Hochhaus-Blocks = Zellen hinter der Häuserzeile. Höhe = mittlere Geländehöhe der größten Einfahrt (Lücke zur Straße). Ganzer Hof eben, in den Lücken Rampe von der Straße zur Hofhöhe (`pave.yy/yw`, `welt.js yardH` bilinear). Häuser am Hof bekommen ihr Fundament bis unter die Hofhöhe. 31 Höfe.
  - Läden: 7 Stück (2 Autohaus, 3 Tuning, 2 Makler), gierig möglichst weit auseinander, Stile gemischt (Putz, Tokio, NY, Loft).
  - Garagen: Startgarage (6,5 × 6,5 m, ein offenes Tor, orangener Streifen, ein Auto) im Hof aus Bild 2 (x 424 / z 308); Hof-Garage (17 × 7 m, 4 offene Tore, Autos drin, 3 davor) in einem großen Hof der Innenstadt; 2 große Garagen (22 und 36 m, 5,8 m hoch, Schild GARAGE) statt je einer Lagerhalle in Gewerbehöfen an der Autobahn; 2 Einfamilienhäuser mit offener Garage und Auto. Dazu Optik: 2 Tuning-Treffen (zwei Reihen Tuner gegenüber), 10 Reihengaragen-Zeilen in Höfen.
  - `hs.orte`: Liste aller Orte (Typ, Name, Kreis-Punkt, Höhe; Garagen mit Stellplätzen/Hebebühnen: Start 2/1, Haus 2/0, Hof 6/2, Halle 12/3) für den späteren Einbau ins Spiel und den Makler.
- `tools/neuwelt.js`: Kreise (Ring + schwacher Lichtstrahl) in Ladenfarbe vor Tür/Tor, Sprungknöpfe zu jedem Ort, kleine Symbole auf der Minikarte (Auto, Schraubenschlüssel, Haus, Garagentor; Startgarage mit weißem Ring), Farben wie in der alten Welt, Makler grün-petrol.
- Geprüft in der Flug-Ansicht (`shots()`, Bilder per lokalem Empfänger gespeichert): Hof aus Bild 2 eben, Startgarage vorn/schräg/oben, Tuning (Schild, Tore, Hebebühne), Makler, beide Autohäuser, Hof-Garage, große Garage (vorn, oben), Reihengarage, Einfamilienhaus mit offener Garage, Tuning-Treffen, Hof am 7-m-Hang, Minikarte.

## Offen
- Alles nur in der neuen Welt (Flug-Ansicht), noch nicht im Spiel: Aussteigen/Reinlaufen, Laden-Menüs, Makler-Menü (Garagen kaufen/upgraden, Stellplätze, Hebebühnen, Sofas) fehlen noch. Die Daten stehen in `hs.orte`.
- Höfe am Hang: Liegt die Einfahrt unten, wird der Hof bis zu 7 m tiefer als das Gelände; die Häuser zeigen dort hinten hohe Sockel, und Lücken auf der hohen Seite werden steile Rampen. Falls das stört: Hof auf eine mittlere Höhe legen oder steile Lücken schließen.
- Läden nur in Mittelhäusern (alle vier Stile), nicht in Hochhäusern.
- Bilder: `docs/sessions/bilder/2026-12-17-laeden/`. Flug-Ansicht (https://claude.ai/artifact/RDXBvkbQzmQ3MWTuNquTyN) neu hochgeladen (main c2d1576); Testlink war schon auf demselben Build (Spiel unverändert).

## Nachtrag 2026-12-18: Hoffassaden bis zum Boden, Höfe am Hang
- Julius: „ja, aber die Häuserfronten im Hof bis zum Boden“.
- Liegt der Hof tiefer als das Erdgeschoss eines Hauses, geht die Hoffassade jetzt bis zum Hofboden hinunter (`orte.js downSpec/downOps`): Wand im Material des Hauses, Fensterreihen im Raster und Stockwerksmaß des Hauses (Laibung, Rahmen, bei Backstein/Putz Sturz und Sohlbank), unten eine Hoftür. Für Mittelhäuser und Hochhäuser, 36 Kanten, bis 6,9 m tief. Bilder: `hoffassade-backstein.jpg`, `hoffassade-fliesen.jpg`.
- Höfe mit mehreren Einfahrten auf verschiedener Höhe liegen jetzt auf der Mitte zwischen höchster und tiefster Einfahrt, damit keine Rampe steil wird. Höfe mit nur einer Einfahrt bleiben auf deren Höhe.
- Nach Merge von main (mehr Backstein-Gewerbe, weniger Lagerhallen) darf auch eine Werkhalle zur großen Garage werden, damit es wieder 2 sind.

# 2026-12-08 – Brücken und Auffahrten befahrbar

## Gewünscht
Julius: Man kann nicht über die Brücke fahren und auch nicht laufen (Screenshot auf der Hängebrücke mit rotem Fachwerkgeländer). Bei manchen Autobahnauffahrten beginnt die Auffahrt über der Straße statt daneben auf gleichem Niveau. Alle Brücken und alle Auffahrten prüfen.

## Ursachen
1. **Hängebrücke:** `world.top` (Bodenhöhe für Kollision) wurde am Ende als „oberster Block der Säule“ neu berechnet. Unter den Pylonen liegen Querriegel quer über der Fahrbahn (bis 40 m hoch), dadurch war die Bodenhöhe dort 54 statt 14 – eine unsichtbare Wand über die ganze Fahrbahnbreite, für Auto und Figur.
2. **Rampen:** Die Höhenkurve der Rampen erreichte den Boden erst ein Stück hinter dem Punkt, an dem die Rampe schon über Straßenzellen lag. Dort lag die Rampe als Platte (0,3–1,6 m hoch) auf der Straße, am Fuß blieb eine Kante von ~0,4 m. Betroffen: Rampen 0, 1, 2, 3, 5, 6 (Ost-Ausfahrt, Ost-Auffahrt, Ausfahrt Süd, Kleeblatt, Trompete Schleife + Bogenrampe).

## Umgesetzt (src/world.js)
- Neuberechnung der Oberkanten: Auf Straßenzellen zählen nur Blöcke bis 2 m über der Fahrbahn; Bauteile mit ≥ 3 m Durchfahrtshöhe sind Dach, kein Boden.
- Rampenfuß: Für jede Rampe wird der weiteste Punkt (vom Fuß aus) gesucht, an dem die noch niedrige Rampe (< 4,5 m) Straße berührt. Bis dorthin liegt die Rampe auf Bodenhöhe, die Steigung bis zum Highway wird gestaucht (max. Steigung jetzt 9–15 %, Rampe 2 am steilsten).

## Geprüft
- Fahrtest (Playwright, echte Fahrphysik, Vollgas bis 50–60 km/h) über alle 5 Brücken in beide Richtungen und über alle 8 Rampen (hoch bzw. runter): alle ok.
- Lauftest zu Fuß über alle Brücken und alle Rampen hinauf: alle ok.
- Höhensprünge am Rampenfuß (3 Spuren, 0,25-m-Schritte): vorher 0,39–0,44 m, jetzt keine Kante mehr.
- Bilder aus mehreren Winkeln (Seite links/rechts, von unten, oben) vorher/nachher für jede Rampe.

## Offen
- Testskript liegt jetzt in `scripts/fahrtest/` (bruecken.json, rampen.json) – nach Änderungen an Straßen/Brücken/Rampen laufen lassen.
- Auffällig, nicht angefasst: Zebrastreifen auf der Hängebrücke unter dem Westpylon (Kreuzungsmarkierung?) – bei Gelegenheit prüfen.

## Nachtrag: Driftplatz-Linien
Julius fragte „was ist das?“ zum Driftplatz: Die Markierungskreise waren dunkelbraun. Ursache: Die Kreis-Vierecke in `src/roadmarks.js` (pads) hatten den falschen Umlaufsinn, mit DoubleSide-Material wird die Rückseite mit umgedrehter Normale beleuchtet → fast schwarz. Umlaufsinn gedreht, jetzt weiß bzw. rot-weiß (auch Gipfelkreis).

# 2026-12-11 – Neue Welt: Häuser als grüne Blöcke

## Gewünscht (Julius)
- Erst keine echten Häuser, sondern einfache Blöcke (nicht aus Voxeln), die sich dem Baublock anpassen und die Stadt füllen.
- Eckhäuser eckig, auch dreieckig möglich.
- An der Autobahn niedrigere Häuser, auf dem Land mal Windmühle und Scheune, in der Stadt hohe Häuser.
- Nur die Größe zeigen: dunkelgrün = hoch, mittelgrün = mittel, hellgrün = klein.

## Umgesetzt
- Neues Modul `src/neuwelt/haeuser.js` (`buildHouses(welt)` → `{ group, mask, stats }`), eingebaut in die Flug-Ansicht `tools/neuwelt.js`; Minikarte zeigt die Häuser (`welt.house`).
- Verfahren: Abstandsfeld zur Gehweg-Außenkante (Ecken an Kreuzungen rund, Radius 4), gesperrt sind Wasser, Kai, Strand, Böschungen, Flächen unter Brücken/Hochstraßen, Kreisel-Inseln und 30 m um Highway/Rampen. Zusammenhängende Flächen = Baublöcke. Kontur per Marching Squares, Saatpunkte entlang der Kante (Ecken eigene Saat auf der Winkelhalbierenden), jedes Haus = Voronoi-Zelle ∩ Randstreifen (Tiefe je Zone) → Umriss wieder per Marching Squares → Prisma mit flachem Dach. Dadurch folgen die Häuser der Straße (schräg, rund) und Eckhäuser werden eckig bzw. dreieckig.
- Zonen nach Abstand zur Mitte (540, 600): hoch < ~210 m (26–90 m, Mitte höher), mittel < ~430 m (11–24 m), sonst klein (4–9 m, 3 m Vorgarten, Lücken zwischen Häusern). Neben dem Highway (< 70 m) klein (max. 6,5 m), < 140 m höchstens mittel.
- Land (Felder): alle ~200–320 m an der Straße ein Hof aus Scheune (Satteldach) und Wohnhaus, in 60 % mit Windmühle (Achteck-Turm, Kappe, vier Flügel).
- Ergebnis: ~2350 Häuser (219 hoch, 666 mittel, 1463 klein, 29 Höfe), Aufbau ~1,8 s im Hauptthread; geprüft in der Flug-Ansicht aus mehreren Winkeln (Überblick, Mitte, Diagonale, Highway, Felder, Hafen).

## Offen
- Höhen/Zonen mit Julius abstimmen (Mitte, Radien, Höhe der Hochhäuser).
- Aufbau ggf. in den Worker verlagern (1,8 s beim Start).
- Später echte Häuser statt Blöcke; Welt ins Spiel übernehmen.

## Bilder
- bilder/2026-12-11-haeuser-ueberblick.jpg, bilder/2026-12-11-haeuser-formen.jpg, bilder/2026-12-11-haeuser-hafen.jpg
- Hafengelände bleibt frei (Container/Kran aus dem Hafen-Thread).

## Teil 2 (gleiche Session): viereckig, Gewerbe, Wohngassen
- Julius: Häuser nicht fünfeckig, sondern viereckig und in realer Größe; in locker bebauten Flächen Gewerbegebiete mit Gassen und Lagerhallen zum Drumherumdriften; stadtnäher mehr kleine Häuser.
- Umgesetzt: Voronoi-Zerlegung ersetzt durch Vierecke entlang der Blockkante. Ecken der Kontur werden erkannt (runde Kreuzungsecken zusammengefasst, Eckpunkt = Schnitt der Kanten), Eckhaus = Parallelogramm (bei 90° Rechteck) bis ~110° Innenwinkel, nach innen geschoben, falls die Ecke rund ist. Dazwischen Rechtecke (dicht: gleichmäßig ohne Lücke, Reste < 0,55 × Breite gehen an die Eckhäuser; klein: 5 m Abstand, 4 m Vorgarten). Bei Überschneidung (Kurven) erst schmaler, dann flacher.
- Innenflächen der kleinen Zone (hinter dem Häuserstreifen): kleine Flächen bzw. stadtnah (< 560 m von der Mitte) Wohngassen 7 m mit Häusern beidseitig (erst nach den Straßenhäusern gesetzt), große Flächen außen/an der Autobahn Gewerbehof: ganz asphaltiert, Hallen gierig im 2-m-Raster mit 12 m Abstand untereinander und 9 m zum Hofrand, bis zu 2 Zufahrten zur Straße.
- Ergebnis: 1204 Häuser (89 hoch, 335 mittel, 780 klein), 32 Wohngassen-Blöcke, 8 Gewerbehöfe mit 31 Hallen, 29 Höfe; Aufbau ~1,4 s. Bilder: bilder/2026-12-11-haeuser-viereckig.jpg, bilder/2026-12-11-gewerbe-wohngassen.jpg.
- Offen: Gassen in Wohnblöcken sind nur Asphaltstreifen (kein Gehweg); Hallen-Raster richtet sich nach der längsten Hofkante; Testlink unverändert, weil die Flug-Ansicht nicht im Spiel-Build steckt.

## Teil 3: Häuser an der Straße statt Rauten
- Julius (mit Bild): schräge Rauten an Ecken statt Häusern, die sich der Straße anpassen.
- Ursache: Eckhäuser waren Parallelogramme mit Seiten entlang beider Straßen; an schrägen Ecken wurden daraus Rauten. Dazu Häuser über flache Knicke (20–70°) schräg gestellt, Häuser an Blockkanten ohne Straße (Highway-Abstand) und Innen-Raster nach einer solchen Kante ausgerichtet.
- Behoben: Eckhaus = Fronten an beiden Straßen, Seitenwände rechtwinklig zur jeweiligen Straße; unter 70° Keil-Haus. Knicke ab 20° trennen die Kanten. Häuser/Eckhäuser nur, wo die Front an einer Straße liegt (`atRoad`). Hauptrichtung für Gassen/Hallen = längste Kante an einer Straße.
- Ergebnis: 1076 Häuser, 33 Wohngassen-Blöcke, 8 Gewerbehöfe mit 33 Hallen. Bild: bilder/2026-12-11-haeuser-an-strasse.jpg.

## Teil 4: Saubere Brückenbögen
- Julius (mit Bild): aus dem Brückenbogen einen cleanen Bogen machen.
- Ursache: Der Bogen war eine Ellipse von der Wasserlinie bis unter die Fahrbahn – bei hohen Brücken und kurzer Weite hoch und eiförmig, unsauber an Pfeilern und Ufern.
- Behoben (supports() in welt.js): Kreisbogen mit Stich = halbe Weite (Halbkreis), wenn die Höhe nicht reicht flacher Segmentbogen; Kämpferlinie gleich auf beiden Seiten, darunter senkrechte Pfeiler; 0,7 m Mauerwerk über dem Scheitel.
- Geprüft an Straße 13, 11, Boulevard 5 (Seite, schräg, von oben). Bild: bilder/2026-12-11-bruecke-kreisbogen.jpg.

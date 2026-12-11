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

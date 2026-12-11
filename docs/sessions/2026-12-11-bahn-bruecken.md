# 2026-12-11 – Bahn: Betonviadukt und Fachwerkbrücken

## Gewünscht (Julius)
Zugtrasse aus Beton wie auf dem Foto der Neubaustrecke, aber mit einem mittigen Zylinderpfeiler. Brücke über den Fluss wie die Hamburger Fachwerkbrücke, unten gemauerte Pfeiler. Nachgereicht: Fachwerk an den Enden schräg und die Öffnungen eckig statt rund.

## Umgesetzt (`src/neuwelt/welt.js`, `src/neuwelt/layout.js`, `src/blocks.js`)
- Bahn bekommt den Stil `rail` (statt `brick`): `railSupports()` legt die Stützen, `railVox()` baut die Voxel, `pierVox()` hat einen Zweig für Rundpfeiler und gemauerte Pfeiler.
- **Betonviadukt:** Kragplatte 0,5 m, Hohlkasten mit schrägen Stegen bis 1,8 m tief, Randkappe 0,35 m, Stahlgeländer (Pfosten alle 2 m, zwei Holme). Liegt die Unterkante < 2,5 m über dem Boden, ist das Bauwerk massiv bis in den Boden (Rampe). Rundpfeiler Ø 2,2 m mittig, mit Stahllager; Abstand ~26 m, weicht Straßen aus (geprüft wird nur der Pfeilerfuß).
- **Fachwerkbrücken** über Wasser/Böschung (Fluss bei x 620: zwei Felder à 24 m mit Mittelpfeiler im Fluss; Seitenarm bei z 805: ein Feld 40 m): Untergurt, Obergurt, schräge Endpfosten, Pfosten alle ~3,6 m (oben 0,6, unten 1,1 m breit) mit geraden Knotenblechen, Querriegel und X-Verband oben, Portalriegel in der Endpfosten-Ebene. Höhe 7 m über dem Gleis, Lichte unter dem Portal ~5,3 m. Neuer Block `B.TRUSS` (71, dunkles Stahlgrau).
- **Gemauerte Pfeiler** (Sandstein-Quader): Sockel, Schaft mit Wellenbrechern quer zum Gleis, Gesims, Stahllager unter den Gurten.
- Geprüft: Bilder aus mehreren Winkeln (`bilder/2026-12-11-bahn-gesamt.jpg`, `bilder/2026-12-11-bahn-fachwerk.jpg`, `bilder/2026-12-11-bahn-viadukt.jpg`), keine Durchfahrtswarnungen in der Konsole.

## Offen
- Über Kreisel 7/5, Kreisel 4/19 und Boulevard 19/26 bleiben Felder von 54–60 m ohne Pfeiler (darunter überall Fahrbahn/Gehweg). Möglich: tieferer Kasten dort oder Pfeiler auf der Kreisel-Insel erzwingen.
- Oberleitungsmasten, Signale fehlen noch.
- Seitenarm-Graben bei z 805 ist dort trocken; die Fachwerkbrücke steht trotzdem.

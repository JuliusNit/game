# 2026-12-10 – Neue Welt schön machen (Straßen, Brücken, Tunnel, Laternen)

## Gewünscht (Julius)
Die neue Karte kosmetisch fertig machen: kein Gelände mehr, das sich mit Straßenoberflächen überschneidet; Brücken und Tunnel „perfekt“; Straßen mit runden Ecken; Brückenpfeiler detailliert; Brücken überschneiden sich nicht (Bahn und Autobrücke 32); 32 gerade statt schräg; realistisch: kein Pfeiler mitten auf einer Straße; Autobahnausfahrten münden in Straßen; Laternen an Straßen, nicht an Highways; Straßen und Flächen drumherum sauber.

## Umgesetzt (`src/neuwelt/welt.js`, `layout.js`)
- **Straßenflächen am Boden als Raster mit runden Ecken** (`surface()`): je Straße ein Abstandsfeld, Fahrbahnen mit Radius 7 m rund vereinigt (`ru`), Gehwege mit 3 m; 1-m-Gitter, Ränder per Clipping glatt (`clipF`), Bordstein, Fahrbahnkante und Gehweg-Außenkante bis zum Gelände. Nur Straßen auf gleicher Höhe (±0,5 m) werden rund verbunden.
- **Kein Gelände über Straßen:** Voxelsäulen unter Fahrbahn/Gehweg werden pro Kachel auf die Flächenhöhe abgesenkt; Straßenflächen und Markierungen haben eigene Materialien mit Tiefenversatz (kein Flimmern, wenn Asphalt fast auf Rasenhöhe liegt). Geprüft: 0 Flächen unter Geländeoberkante.
- **Höhen an Kreuzungen angeglichen** (`harmonize()`): Rangfolge Boulevard > Kreisel > Allee > Galerie > Straße > Gasse > Landstraße > Rampe; niedrigere übernimmt die Höhe und läuft über 15 m zurück.
- **Brücken als glatte Körper** (`bridgeBody()`): Bogenleibung statt Voxelstufen, Ansichtsfläche, Brüstung mit Abdeckplatte, Gesims, Bogenring (Stein/Ziegel); Beton: New-Jersey-Schutzwand, Randbalken, Längsträger. Brüstung fällt nur weg, wo eine Fahrbahn auf gleicher Höhe anschließt (nicht mehr unter dem Highway).
- **Pfeiler detailliert** (`pierMesh()`): Stein mit Sockel, Wellenbrechern im Wasser, Kämpfergesims; Beton mit Fundament, achteckigen Stützen, Hammerkopf-Querträger, Lagern. Pfeiler suchen sich ±6 m Platz, nie auf Straßen, Gehwegen oder tieferen Brücken (geprüft: Abstand ≥ 3,3 m zum Rand jeder tieferen Straße/Bahn). Bögen über tieferen Brücken lassen 5,2 m Luft.
- **Tunnel** (`tunnelBody()`, `stampTunnel()`): glatte Wände, helle Decke mit Leuchten, Wandkrone mit Abdeckung entlang des Einschnitts (ohne Stufen), Portal-Stirnwand 1,5 m vorgezogen, Galerie-Stützen und Stirnbalken. Decke ab 6 m Überdeckung.
- **Tunnel 16:** taucht hinter Straße N560 mit 10 % ab und ist ab dem Knick (602,170) ganz im Tunnel. Vorher kreuzten Boulevard 7 und N640 einen 1–6 m tiefen offenen Einschnitt.
- **Straße 32** gerade quer über den Fluss bei x 560 (vorher schräg und durch das Bahnviadukt).
- **Bahn** fällt ab x 860 gleichmäßig (4,4 %) auf Stadtniveau bei x 1040, damit sie unter dem Highway (x 955) mit genug Luft durchpasst. Vorher waren es nur 3,5 m.
- **Autobahnanschlüsse:** Alle Rampen enden jetzt mindestens 2,5 m in der Fahrbahn des Boulevards (vorher bis 9 m daneben im Gras). Jede Kleeblatt-Schleife mündet selbst ein, Rampen-Enden werden bei Bedarf in einem Bogen verlängert.
- **Laternen** (Modell aus `props.js`, `lampGeos()`): Boulevards und Alleen beidseitig alle 22–24 m, Straßen und Gassen versetzt alle 13 m, nicht an Kreuzungen, nicht unter Brücken, nicht an Highway, Rampen oder Landstraßen. Insgesamt rund 1000 Stück, je Kachel instanziert.
- `check()` meldet zusätzlich Brücke über tieferer Brücke/Bahn (< 4,2 m bzw. 5 m) und Straßen quer über offenen Einschnitten. Aktuell keine Warnung.
- Flug-Ansicht: `window.shots([...])` rendert mehrere Ansichten in ein Raster (Prüfhilfe).
- Gemessen: Erzeugung ~0,9 s, Kachel ~8 ms und ~12 000 Eckpunkte.

## Offen
- Hänge (Plateau, Böschungen) sind weiter 1-m-Voxelstufen. Neben eng beieinanderliegenden Rampen in verschiedener Höhe bleiben stellenweise kleine Grasstufen am Fahrbahnrand.
- Gehwege auf Brücken und in Tunneln sind noch gerade Bänder (keine runden Ecken nötig, aber bei einmündenden Rampen eckig).
- Laternen leuchten in der Flug-Ansicht nachts nicht (keine Nacht dort).
- Welt noch nicht im Spiel (Verkehr, Navi, Kollision mit den neuen glatten Brücken fehlen).

## Runde 2 (Julius: „alles schön machen, warum nicht in 24 Voxels alles?“, Bilder: Blockstufen am Ufer, Viadukt-Bögen laufen an Land spitz zusammen)
- Gelände (`terrainGrid()`, `terrainMesh()`): statt 1-m-Voxelsäulen eine feine Fläche, Höhen auf 1/24 m gerundet. Jede Zelle mittelt ihre Eckhöhen mit Nachbarn, die höchstens 2,5 m abweichen (glatte Hänge), größere Sprünge bleiben senkrechte Wände (Kaimauer, Galerie-Kante), unter Straßen als Steinmauer. Unter Fahrbahn/Gehweg liegt das Gelände 4 cm unter der Fläche. Offene Tunnel-Einschnitte sind Löcher, unter Galerie-/Tunneldecken enden Wände an der Decke; auf der offenen Galerieseite Boden auf Fahrbahnhöhe. Wasser als eigene Fläche (durchsichtig).
- Ein echtes 24er-Voxelgitter für 1280 × 1280 m wäre ~1 Mrd. Säulen, deshalb die feine Fläche. Pixel-Texturen bleiben 16 px/m (wären eine Umstellung fürs ganze Spiel).
- Bögen spannen von Pfeilerfläche zu Pfeilerfläche; an Land beginnen sie ≥ 1,2 m (30 % der Höhe) über dem Boden, Pfeiler werden dort gezeichnet.
- Kachel baut jetzt ~5 ms (vorher ~8 ms).

## Runde 3 (Julius: „es soll aus Voxeln gebaut sein … alles, außer die Straßen“)
- `src/neuwelt/vox.js` (`Cols`): Säulen-Voxel mit 24 Säulen/m und Höhen in 1/24 m. Jede Säule hat Geländeschichten (Oberfläche 1 Voxel, Erde 3 m, Stein) und Bauwerks-Spannen, die der Reihe nach darübergemalt werden (Material 0 = Luft). Beim Meshen werden waagrechte Flächen gleicher Höhe/Farbe zu Rechtecken und senkrechte entlang der Kante zu Streifen zusammengefasst.
- `welt.js`: `terrainVox()` (Gelände aus dem feinen Höhenraster), `structures()` (Brücken: Platte bis zur Bogenleibung, Brüstung, Abdeckplatte, Gesims, Bogenring bzw. Randbalken, Schutzwand, Längsträger; Tunnel: Aushöhlung, Boden, Wände, Decke mit Leuchten, Galerie-Stützen und Blende, Portale) und `pierVox()` (Pfeiler inkl. Wellenbrecher, Hammerkopf, Lager). Jede Säule nimmt das nächste Straßenstück; an Brücken-/Tunnelenden wird nicht überlappt. Glatte Flächen nur noch für Fahrbahn, Gehweg, Bordstein, Markierungen, Mittelstreifen, Gleisbett und Wasser.
- Leistung: eine 24er-Kachel (32 × 32 m = 590 000 Säulen) braucht 50–300 ms. Deshalb Bau in Web Workern (`worker.js`, bis zu 4 Threads, `initWorkers`), `chunkData` (Zahlenfelder) / `chunkGroup` (Three-Objekte). Detailstufen: bis 64 m 24/m, bis 160 m 8/m, sonst 4/m; Randsäulen 0,5 m tiefer als Schürze gegen Spalten zwischen Stufen. Flug-Ansicht: 60 fps bei ~4,3 Mio. Eckpunkten.
- Prüfung: kein Gelände über Fahrbahnen (Strahltest an 8 Orten), Bilder von Brücke 5, 32, Bahnviadukt, Ufer, Galerie, Tunnel 16.
- Offen: Texturen 16 px/m passen nicht genau auf das 24er-Raster (Fugen laufen quer über Voxelkanten).

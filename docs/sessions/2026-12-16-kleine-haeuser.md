# 2026-12-16 – Kleine Häuser der neuen Welt

## Gewünscht
Julius hat drei Fotos geschickt (US-Haus mit Siding und Doppelgarage, englisches Klinkerhaus mit Erker, deutsches Putz-Fertighaus) mit der Bitte: „die Baustile ein- und zweistöckig mit und ohne Garage für die kleinen Häuser“.

## Umgesetzt
- Neues Modul `src/neuwelt/kleinhaus.js`: `planKlein` (Hauptthread, aus `haeuser.js` → `house()` für Höhe < 11 m) und `kleinVox` (Kachel-Worker, über `towerVox` in `hochhaus.js`, Merkmal `T.klein`).
- Aufbau aus Körpern (Haupthaus, Garage, Zwerchgiebel) mit Sattel-, Pult- oder Flachdach. Wände werden bis zur Dachfläche gefüllt, Dächer überlappen sich zu Kehlen. Fenster und Türen sind echt eingetieft (Rahmen vor dem Glas, Kassetten am Garagentor).
- Stile: 0 US-Siding, 1 UK-Klinker, 2 Putzhaus. Der Stil hängt am Viertel (70-m-Raster), jedes vierte Haus weicht ab. Stockwerke: Höhe 4 m → einstöckig, sonst zweistöckig (beim Putzhaus mit Kniestock). Garage bei Grundstücken ab 10 m Breite, je nach Stil 45–70 %.
- Die Straßenseite kommt aus `haeuser.js` (`fe`: bei Wohngassen je nach Seite Kante 0 oder 2). Bei schiefen Vierecken wird das größte Rechteck an der Straßenkante genommen.
- Farben: IDs 97–99, 112–119, 123–127, 144–145 (72–96 belegt das parallel entstandene `fabrik.js`), beleuchtete Fenster 142–143 (Gruppe `win`). Damit sind die freien IDs der neuen Welt fast aufgebraucht (Rest: Lücken in fremden Bereichen).
- Geprüft in `tools/neuwelt.html` mit `shots()` aus mehreren Winkeln: alle 12 Kombinationen kommen vor (566 Häuser: 185 US, 214 UK, 167 DE), keine Fehler in der Konsole.

## Offen
- Die Farmhäuser auf dem Land sind noch grüne Platzhalter.
- Gärten, Zäune, Einfahrten und Briefkästen fehlen noch. Der Vorgarten ist Gehweg-Boden.
- Nachtbeleuchtung der Fenster ist eingebaut, aber nicht eigens angeschaut.

## Nachtrag 2026-12-17
- Flug-Ansicht der neuen Welt (https://claude.ai/artifact/RDXBvkbQzmQ3MWTuNquTyN) war seit 2026-12-11 nicht aktualisiert. Neu gebaut (`npx vite build -c vite.neuwelt.config.js` → `dist-neuwelt/tools/neuwelt.html`) und als neue Version desselben Artifacts hochgeladen (Stand main e400526).

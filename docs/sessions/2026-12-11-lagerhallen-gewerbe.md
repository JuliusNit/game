# 2026-12-11 – Lagerhallen im Gewerbegebiet

**Gewünscht (Julius):** Die Hallen im Gewerbegebiet nach einer Vorlage (Stahlhalle mit Laderampe, Rolltoren, Satteldach) bauen, Größe und Zubehör passend, mit Details wie Kisten, Reifen, Ölkannen und Arbeitern an den Häusern – so, dass man noch gut fahren kann. Gewerbegebiete teilweise umzäunt, Straßen ausgenommen.

**Umgesetzt:**
- Neues Modul `src/neuwelt/lagerhalle.js`: `planHall` (Hauptthread, Zahlen), `gewVox` (malt in den Kachel-Workern, aufgerufen aus `towerVox` für Einträge mit `gew: 1`), `planFence` (Zaunstücke ≤ 10 m, gemalt mit dem Hafen-Zaun aus `hafen.js`).
- `haeuser.js`: Gewerbehof-Hallen rufen `hall()` statt `house()` (vorher grüne Prismen; Hallen mit 12 m Höhe wurden versehentlich zu Mittelhäusern). Zufahrten werden gemerkt, Zaun um 70 % der Höfe 0,6 m innerhalb des Hofrands, Lücken an den Zufahrten.
- Halle: Rampe 3,6 m tief / 1,2 m hoch innerhalb des Grundrisses, Traufe 6–8,25 m, Dachneigung ~13 %, Tore im Abstand 5,2–6,4 m. Requisiten höchstens 1,6 m vor der Wand → Gassen zwischen Hallen mindestens ~8,8 m frei.
- Geprüft in der Flug-Ansicht aus vorne, schräg links/rechts, Giebel, hinten, oben, nah (Tor, Treppe, Rampenende, Arbeiter), Zaun mit Zufahrt, Ferne (LOD 8/m).

**Offen:**
- Der Hofboden zeigt Gehwegplatten statt Asphalt (die Gehweg-Voxel der Blöcke, Commit „Boden der Häuserblöcke ist Gehweg“, liegen über der Asphaltfläche des Hofs). Mit Julius klären, ob Gewerbehöfe Asphalt sein sollen.
- Die kleinen Häuser an der Straße vor den Höfen sind weiter hellgrüne Platzhalter.
- Keine Kollision (die neue Welt ist noch nicht im Spiel).

# 2026-12-16 – Backstein-Fabriken und Werkhallen im Gewerbegebiet

**Gewünscht (Julius):** Zwei Fotos (Backsteinfabrik mit Bogenfenstern, Schornsteinen und Tanks; Innenansicht einer alten Werkhalle mit Stahlbindern und Oberlichtern) ins Gewerbegebiet einbauen, das Gewerbegebiet insgesamt dichter machen, hauptsächlich mit den neuen Bauten.

**Umgesetzt:**
- Neues Modul `src/neuwelt/fabrik.js`: `planFab` (Hauptthread) und `fabVox` (Kachel-Worker, aufgerufen in `towerVox` für Einträge mit `fab: 1`). Farben fest auf IDs 72–94.
- **Werk** (Fabrik): 2–3 Geschosse à 4,2 m, Wandfläche 0,2 m hinter Lisenen/Sockel/Gesims, Achsen ~3,9 m, Segmentbogen-Fenster (Ziegelsturz, Steinsohlbank, Sprossenraster 0,42 × 0,4 m, 4 % Scheiben dunkel/zerbrochen), Tür mit Vordach, Fallrohre, gestuftes Kranzgesims mit Zahnschnitt, Satteldach (Neigung ~23°) mit Ortgang-Abdeckung, Giebel-Rundfenster, Kaminstutzen. Werkhof (9 m) am Giebel: 0–2 Schornsteine (26–38 m, Sockel, Ringbänder alle 7 m, Rußkopf, hohl, Blitzableiter), Tanks (r 1,5–2,2 m, Kegeldach, Schüsse, Rostfahnen, Steigleiter, Geländer, Rohr zur Giebelwand).
- **Halle** (Werkhalle): 36–66 × 18–26 m, Traufe 11–13,25 m, Wände 0,6 m, innen hohl; Tor 8,4 m breit in beiden Giebeln (durchfahrbar), Rundfenster darüber; innen Ziegelpfeiler, Kranbahn (I-Träger), Stahlstützen, Fachwerk-Binder an jeder Achse, Pfetten, Hängelampen; Dach aus rostigem Wellblech mit Oberlichtbändern und Dachreiter, bei 65 % der Hallen „verfallen“ (30 % Scheiben, ~7 % Dachplatten fehlen → Lichtflecken innen). Requisiten innen nur an den Längswänden, Mitte frei.
- `haeuser.js`: Zufahrten werden vor den Gebäuden angelegt und freigehalten; Rand 4 m statt 9 m, Gassen 10 m statt 12 m; Mischung überwiegend Halle/Werk, dazu Lagerhallen; zweiter Durchgang füllt Lücken mit kleinen Werken/Lagerhallen (8 m Abstand). Ergebnis: 55 statt 33 Gebäude (7 Werkhallen, 29 Werke, 19 Lagerhallen), bebaute Fläche 27.494 statt 21.740 m².
- `lagerhalle.js`: `propVox` und Farben (`LH`) exportiert.
- Geprüft in der Flug-Ansicht: vorne, schräg, Giebel, hinten, oben, nah (Tür, Fenster, Tank, Schornstein-Fuß und -Kopf), innen, Ferne. Bild: `docs/sessions/bilder/2026-12-16-fabriken.jpg`.

**Nachtrag (Julius: „vor der alten Halle mehr Gebiet, dass man da gut reinfahren kann“):** Vor einem Giebeltor jeder Werkhalle wird ein 12 m breiter Vorplatz bis zur Straße asphaltiert und freigehalten (keine Straßenhäuser, keine Hofgebäude, Lücke im Zaun). Eine Werkhalle wird nur gebaut, wenn so ein Vorplatz möglich ist; jetzt 5 Werkhallen, alle mit Vorplatz. Bild: `docs/sessions/bilder/2026-12-16-werkhalle-vorplatz.jpg`.

**Offen:**
- Keine Kollision (neue Welt noch nicht im Spiel) – bei Übernahme: Werkhallen innen befahrbar lassen.
- Nachts leuchten die Fabrikfenster noch nicht.
- Die Gebäude am Hofrand stehen teils nur ~3,4 m vor dem Hofzaun.

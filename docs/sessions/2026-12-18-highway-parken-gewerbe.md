# 2026-12-18 – Unter dem Highway: Gewerbe und Parkplätze

## Gewünscht
Julius: Unter den Autobahnen soll auf den noch grünen Flächen Gewerbe und Parkplätze hin, damit der Platz genutzt wird; als Gewerbe nur die neuen Bauten.

## Umgesetzt (`src/neuwelt/haeuser.js` → `hwPark()`, `src/neuwelt/welt.js`)
- **Flächen finden:** Zellen außerhalb der Baublöcke, unter einem Highway- oder Rampen-Deck oder bis 45 m von dessen Mitte. Ausgeschlossen sind Wasser, Kai, Sand, Hafen, Promenade, Felder, Kreisel und Steigungen. Unter dem Deck braucht es mindestens 4,5 m Durchfahrtshöhe. Glatte Ränder entstehen über das Feld `f` = min(Abstand zur Straße − 0,3, Abstand zu Highway/Rampe am Boden − 1,5, −F, Höhe). Böschungen werden abgeschnitten: Es zählt nur ±0,5 m um die häufigste Höhe der Fläche. Genutzt wird eine Fläche erst ab 250 m² und nur mit Zufahrt zu einer Straße.
- **Asphalt:** Jede Fläche ist ein Umriss mit Löchern (gerade/ungerade Regel in `paveAt`). Innenzellen werden direkt aus dem Raster gesetzt, nur Randzellen brauchen den Vieleck-Test. So dauert der Durchgang ca. 0,5–0,9 s statt vorher 4 s. Der Rand zum Gehweg wird befestigt (walk).
- **Gewerbe:** Nur `fab()` (Werkhalle/Werk aus `fabrik.js`), ausgerichtet nach der nächsten Highway-Richtung (`hT`). Die Bauten stehen nicht unter dem Deck (3 m Abstand), mit der Front zur Fahrbahn und 7 m Fahrgasse rundum: 42 Bauten.
- **Parkreihen:** Sie laufen längs jeder Highway-/Rampen-Achse beidseitig in Modulen „Stellplatz 5 m | Gasse 6,5 m | Stellplatz 5 m“ bis 80 m von der Fahrbahn. Die Stellplätze sind 2,6 m breit und frei von Pfeilerbändern. Eine Gasse davor muss frei sein, Überschneidungen verhindert ein Punkt-Raster. Weiße Linien (`B.LINE_W`, 12 cm) liegen in `pave.ln/lq` und werden über `paveLine` gefärbt. Zwischen Nachbarplätzen gibt es nur eine Linie. 38 % der Plätze haben ein Auto (`makeCar`, vorwärts eingeparkt, je 64 m eine Deko-Gruppe). Ergebnis: ca. 2300 Stellplätze, 900 Autos.
- **Geprüft** in `tools/neuwelt.html` mit `shots()`: Überblick an allen 4 Highway-Abschnitten, Draufsichten auf die Schleifen, unter der Hochstraße aus zwei Richtungen, Rand zur Straße, Gewerbe an der Rampe. Keine Konsolenfehler.

## Nachtrag: Optik des Gewerbes
Julius: „nur neue, nicht alte Gebäude, von der Optik her“. Gemeint war die Optik, nicht die Bau-Version. Die Backstein-Fabriken mit Schornsteinen und kaputten Scheiben wirken alt. Deshalb nutzt `hwPark` jetzt nur `hall()`: moderne Stahlhallen aus `lagerhalle.js`, 22–48 m lang, Laderampe zur Fahrbahn (`ds`). Ergebnis: 22 Hallen, ca. 2700 Stellplätze, 1000 Autos. Geprüft: Überblick an 3 Highway-Abschnitten, Schleife schräg, Hallenfront und Rückseite.

## Offen
- Kleine Böschungsreste an den Rampen-Enden und schmale Streifen neben den Rampen bleiben grün (gewollt: schräg).
- Parkplätze sind nur Optik, es gibt noch keine Kollision mit den geparkten Autos. Das Hauptspiel nutzt die neue Welt noch nicht.
- Hinweis: Auf `[::1]:5173` lief zwischendurch eine fremde App („CopyAnalyst“), die Flug-Ansicht daher über `127.0.0.1:5173` öffnen.

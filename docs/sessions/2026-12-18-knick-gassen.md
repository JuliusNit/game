# 2026-12-18 – Knick Allee 16/10 sauber, Gassen bis zur Fahrbahn

## Gewünscht
Julius: Der Knick links (Allee 16/10) ist immer noch hässlich, der Gehweg ist teilweise grün. Gassen sollen bis zur Straße gehen, der Gehweg soll dort weg.

## Umgesetzt
- **Ursache „hässlich/grün“:** Die Rampe von Allee 16 galt erst ab 2 m Tiefe als Einschnitt (`type -1`). Im flacheren Teil stempelte `stamp()` eine 3 m breite Erdböschung mit Schotter und treppigen Rasen-Voxeln. Jetzt gilt bei Tunnelstraßen (`spec.tunnel`) schon 0,6 m Tiefe als Einschnitt, und der Einschnitt hat Stützmauern mit Zaun (`src/neuwelt/welt.js`).
- **Folge davon:** Der Hof reichte danach bis an den Tunnelmund, und eine Werkhalle stand mit dem Tor vor dem Tunnel. Deshalb hält jetzt jedes Gebäude 16 m Abstand zu einem Portal (`noPortal` in `okIn`/`cornerOk`, `src/neuwelt/haeuser.js`).
- **Rasen neben Einschnitten:** Die Gehweg-Füllung (`walk`) reicht neben Einschnitten bis 10 m weit (nicht über Fahrbahnen, nicht in Senken).
- **Keilhaus:** An einer spitzen Ecke an einer Zonengrenze entsteht kein Eckhaus mehr.
- **Gassen bis zur Fahrbahn:** Für jede Gewerbe-Zufahrt, jeden Werkhallen-Vorplatz und jedes Wohngassen-Ende merkt `haeuser.js` ein Stück quer durch den Gehweg (`pv.lanes`). `fields()` macht dort aus dem Gehweg Fahrbahn, `max(Abstand zur Gasse, Wf − 0,6)`. An den Seiten entsteht ein gerader Bordstein. 68 Stücke.
- Geprüft: Knick von oben, aus Julius' Blickwinkel, von Süden aus Fahrerhöhe, von NO, SW und SO; vier Gassen/Zufahrten von oben und schräg. 0 Warnungen. Bilder: `bilder/2026-12-18-knick-gassen.jpg`, `bilder/2026-12-18-zufahrten.jpg`.

## Offen
- Im Mittelhaus-Block westlich der Rampe bleibt ein großer leerer Platz (Abstand zum Portal, Ecke ohne Keilhaus).
- Neben dem Tunnelmund steht ein Werk über dem überdeckten Tunnel (16 m Abstand eingehalten).

## Nachtrag: schwebende Häuser und Zäune über der Tunneleinfahrt
- Julius: „warum schweben Häuser über der Tunneleinfahrt“, „und Absperrungen auch“.
- Ursache: `buildHouses` übersprang beim Straßenabstand `dA` jedes Tunnelstück (`type -1`), auch die offenen. Seit die Rampe schon ab 0,6 m Einschnitt ist, war der offene Teil Bauland. Häuser und Hofzäune standen über dem Loch.
- Fix: Nur überdeckte Stücke (`cov`) werden übersprungen. Offene Einschnitte zählen wie Straße. Entlang aller Tunnelstücke wird der Rand (half + walk + 1) Gehweg statt Rasen.
- Geprüft: Ostende von oben, NW und Süden, Westende schräg. 0 Warnungen. Bild `bilder/2026-12-18-tunnel-frei.jpg`.

## Nachtrag 2: Einschnitt Allee 16 „bis es sauber ist“
- Julius: Der Einschnitt ist noch nicht sauber, keine Überschneidungen.
- Ursachen und Fixes:
  - Die Einschnittmauern standen 1,5 m neben der Fahrbahn, mitten im 3,5 m breiten Gehweg. Jetzt: Gehweg in voller Breite, Mauer an der Außenkante, oben bündig, Brüstung wächst mit der Tiefe.
  - Die Erdböschung neben der Rampe ist weg (`blend` = 0, wo die Tunnelstraße unter dem Gelände liegt).
  - Die Tunneldecke ragte bis 0,5 m aus dem Platz und bildete Stufen vor dem Portal. Sie ist jetzt auf Bodenhöhe gekappt.
  - Knick-Partner (`R.jm`) werden hart vereinigt, ohne `ru()`-Innenrundung (vorher Stufe in der Bordkante am Rampenbeginn). In `haeuser.js` zählen sie als eine Straße (`grp`), und am Stoß gibt es eine runde Kappe.
  - Eine Hofgasse mündete schräg neben dem Mauerbeginn. Gassen an Tunnelrampen und Knick-Ecken fallen jetzt weg (`offRamp`). Das betraf auch N640, wo ein Asphaltstummel in die Außenecke ragte.
- Nebenwirkung: Die Hausfarben im Viertel sind neu ausgewürfelt (Zufallsfolge).
- Offen: Am Knick 6s/S1045 reicht ein Hof-Asphalt bis an die Straße. Das war schon vorher so und ist noch nicht angefasst.
- Bild: `bilder/2026-12-18-einschnitt-sauber.jpg`.

## Nachtrag 3: Knick 6s/S1045 und Rampen unter dem Highway
- Julius: „Ja, aufräumen“ (Knick 6s/S1045).
- Befund: Die Ecke selbst war in Ordnung (Gehweg um die Außenecke). Unschön waren die Schotterböschung der Rampen R92/R93 mit Rasenflecken und Spitze, die V-Rinne zwischen den beiden Rampen und sich kreuzende Stellplatzlinien in der Rampenkurve.
- Fixes:
  - `stamp`: Rampen mit Hub > 5 cm haben keine Böschung mehr (`R.rw`). `structures` baut eine Stützmauer bei a ∈ (W, W+1] vom Gelände bis 0,9 m × min(1, Hub/1,2 m) über die Fahrbahn.
  - `this.rwc`: Diese Zellen werden bei der Eckenglättung des Geländes nicht mit tieferen Nachbarn gemittelt (vorher 1–2 m Treppenschräge).
  - Lücken ≤ 9 m zwischen zwei angehobenen Rampen werden mit Beton aufgefüllt.
  - `hwPark`: Krümmung × Reihenabstand ≤ 0,12, und es gibt eine Überschneidungsprüfung gegen bereits gesetzte Stellplätze. Knick-Außenecken zählen als Straße.
- Offen: Bei R85/R86 bleibt unter einer Brücke ein Schrägstück zwischen Rampenmauer und Brückenrand (Brücken sind kein `foot`, daher keine Füllung). Das war vorher auch so.
- Bild: `bilder/2026-12-18-knick-6s-rampen.jpg`.

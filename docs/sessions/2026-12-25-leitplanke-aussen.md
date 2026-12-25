# 2026-12-25 – Leitplanke im Rennen nur außen, von Hauswand zu Hauswand

**Gewünscht (Julius, mit Bild):** Bei Rennen die innere Leitplanke entfernen und die äußere von Kante zu Kante ziehen, damit man nicht vorbeifahren kann.

**Umgesetzt (`src/rennbarriere.js`):**
- `zonen`/`zu`: abgesperrt ist nur noch der äußere Rand jeder Kurve, innen steht nichts mehr und dort gibt es auch keine Kollision.
- `abschluss()`: An beiden Enden läuft die Bande im Bogen über den Gehweg bis an Haus, Mauer, Wasser oder Kartenrand. Kioske und Kübel zählen nicht als Haus. Sie darf nie die Strecke kreuzen. Steht neben dem Kurvenende kein Haus, läuft sie erst bis zu 45 m an der Strecke entlang.
- `insel()`: An Kreisverkehren und kurzen Geraden werden zwei Banden derselben Seite direkt verbunden.
- `collide()` rechnet jetzt mit den sichtbaren Banden-Elementen statt mit dem Streckenschlauch; `car.bandeVor` ersetzt `bandeAus`.
- Fußgänger halten auch zu den Abschlüssen Abstand (`nah()`).

**Geprüft:**
- `scripts/strecken/dicht.mjs` (neu, flutet jede Kurve mit einem 1,8 m breiten Auto): 48 Rennen, 535 Kurven, 15 Meldungen. 12 davon sind Umwege von 70 bis 115 m um einen Häuserblock oder Platz, 2 eine Rampenkante (k-s3, k-p4 bei 1042,644: man landet 2 m tiefer neben der Strecke), 1 eine Falschmeldung (k-s3 bei 453,260).
- `scripts/strecken/rammtest.mjs` (neu, Autos mit 15–50 m/s gegen die Bande): 4598 Schüsse, 0 durch.
- `rennsim.mjs` je Rennen 1 Lauf, vorher → nachher: Resets 51 → 25, harte Stöße in jeder Klasse weniger.
- Im Spiel auf k-b1 drei Kurven aus drei Winkeln.

## Nachtrag: großer Bogen statt Welle

**Gewünscht (Julius, mit grüner Linie im Bild von oben):** „lieber so“: ein glatter Bogen von Haus zu Haus statt der Welle am Bordstein.

**Umgesetzt:** `spannen()` in `src/rennbarriere.js` behandelt die Planke wie ein gespanntes Band: Enden fest an der Hauswand, dazwischen glatt und nach außen gewölbt (`BOGEN` = 17 m Radius), höchstens `WEIT` = 8 m hinter dem Streckenrand, 0,8 m Abstand zu Häusern. An Kreisverkehren bleibt die Verbindung über die Insel stehen. Verkehr wartet im Rennen 18 statt 13 m neben der Strecke (`traffic.js`), damit niemand in der Planke steht.

**Geprüft:** 13 von 535 Kurven nur über Umwege ab 72 m zu umfahren, 0 von 6251 Rammversuchen durch, harte Stöße je Rennen 1,0 bis 4,6 (vor dem Bogen 3,0 bis 18,5), Resets 15 (vorher 25). Höchste Klasse mit drei Läufen je Rennen: Test-Bot gewinnt 6 von 24.

## Nachtrag 2: gerade statt gebogen, nicht ins Wasser

**Gewünscht (Julius):** „gerade nicht gebogen, real und nicht ins wasser nur bis zu befahrbaren grund“.

**Umgesetzt:** `winkel()` in `src/rennbarriere.js` baut normale Ecken aus zwei geraden Stücken mit einer runden Ecke (Radius bis 12 m, `RAUM` = 5 m Auslauf). Jedes Stück endet an einem Haus neben der Zufahrt bzw. Ausfahrt. `ufer()` erkennt die Böschung: Dort ist oben an der Kante Schluss. Kreisverkehre, Doppelkurven und Plätze nutzen weiter `spannen()`, jetzt ohne Wölbung nach außen (`BOGEN` ist weg).

**Geprüft:** 14 von 535 Kurven nur über Umwege ab 70 m zu umfahren (die Uferböschung zählt dabei als dicht), 0 von 5814 Rammversuchen durch. Resets in sechs schnellen Rennen mit je drei Läufen: 37 statt 53. Aufbau je Rennen in der höchsten Klasse 0,6 bis 1,6 s.

## Nachtrag 3: perfekter Viertelkreis

**Gewünscht (Julius, mit Zeichnung eines Viertelkreises):** „halt eine perfekte kurve so“.

**Umgesetzt:** `winkel()` in `src/rennbarriere.js` legt an jede Ecke einen Kreisbogen mit einem Radius (8 bis 44 m), der so weit dreht wie die Straße und tangential bis Hauswand oder Uferkante weiterläuft. `umfahrbar()` prüft je Bogen, ob ein Auto auf unter 100 m Weg dahinter käme, und verwirft ihn dann. 375 von 535 Kurven sind Kreisbögen; der Rest (Kreisverkehre, Doppelkurven, Kehren, offene Wiese) nutzt weiter `spannen()`.

**Geprüft:** 13 von 535 Kurven nur über Umwege ab 58 m zu umfahren (Uferböschung zählt als dicht), 0 von 5409 Rammversuchen durch. Höchste Klasse, je drei Läufe: 38 statt 58 Resets, Test-Bot gewinnt 6 statt 4 von 24. Aufbau dort 0,6 bis 1,6 s je Rennen.

## Nachtrag 4: von Kante zu Kante

**Gewünscht (Julius, mit roten Strichen im Bild):** „clean, also von Kante zu Kante nicht in eine Wand, checke das bei jeder Option“.

**Umgesetzt in `src/rennbarriere.js`:**
- `kanten()` sucht Haus-, Mauer- und Uferecken rund um die Kurve, `vonKante()` spannt den Kreisbogen genau von einer zur anderen. Nur wenn eine Seite keine passende Ecke hat, darf das Ende an die Wand.
- Am Fluss zählt die Ecke, wo die Böschung neben dem Gehweg anfängt. Ihr flacher Rand (rund 5 m) ist befahrbar, deshalb schließt dort ein kurzes Stück bis zur steilen Kante oder Mauer.
- `strassen()` sammelt alle Straßen, die außen aus der Kurve führen; `umfahrbar()` verwirft jeden Bogen, der eine offen lässt. `anKante()` zieht auch Planken ohne Bogen an die Ecke.
- Kollision quer über Kreisverkehr-Inseln gilt jetzt auf ganzer Länge (vorher 45 m Streckenfenster).

**Geprüft** (`enden.mjs` neu): 988 Enden, davon 713 an einer Kante, 187 an glatter Wand (44 davon hätten eine Kante bis 12 m daneben, dort passte kein dichter Bogen), 88 frei (Wiese, Kartenrand, Platz). 378 von 535 Kurven sind Kreisbögen. 12 Kurven nur über Umwege zu umfahren, 4 Meldungen „Straße offen“ (k-d1 347,702; k-s3/k-p4 1028,628; k-sr2 913,696). 0 von 5054 Rammversuchen durch. Aufbau in der höchsten Klasse 0,6 bis 2,2 s.

![Kreisbögen von oben](bilder/2026-12-25-leitplanke-kreisbogen.png)

![Außen zu, innen frei](bilder/2026-12-25-leitplanke-aussen.jpg)

**Offen:** k-d1, zweite Runde bei 365,681: ein Ende steht frei auf dem Platz der Fußgängerzone.

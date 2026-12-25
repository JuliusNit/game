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

![Außen zu, innen frei](bilder/2026-12-25-leitplanke-aussen.jpg)

**Offen:** k-d1, zweite Runde bei 365,681: ein Ende steht frei auf dem Platz der Fußgängerzone.

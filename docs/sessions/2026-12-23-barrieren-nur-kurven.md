# 2026-12-23 – Absperrung der Rennen nur noch in Kurven

## Gewünscht (Julius)
Bei den Rennen Absperrungen nur in den Kurven, nicht an den Seiten von Geraden.

## Umgesetzt (`src/rennbarriere.js`)
- `zu[i]` sagt je Streckenmeter, ob abgesperrt ist: Kurven (`turns()`, Radius unter 40 m, ab 30°), dazu 10 m davor und 8 m danach (`KURVE`). Lücken unter 12 m zwischen zwei Kurven werden geschlossen.
- Banden, Pfeile und Reifen stehen nur dort. Die Querbande hinter dem Start ist weg.
- Kollision ebenso: auf Geraden kann man seitlich hinaus. Wer draußen ist (`car.bandeAus`), stößt in der Kurve von außen an Bande und Reifen. Am Anfang einer Bande wird das Auto sanft zur Seite geschoben.
- Verkehr bleibt wie bisher von der ganzen Strecke fern.

## Gemessen
- `scripts/strecken/barriere.mjs`, alle 36 Strecken: 0 Teile auf Geraden, in jeder Kurve Pfeile, Bande in den Kurven durchgehend (zwei Meldungen am Bandenende bei k-c1 und k-p2).
- Im Spiel auf k-d2: Gerade seitlich frei, Kurve hält auch bei 45 m/s quer.
- `rennsim-alle.sh 1 0.64` (je Strecke 1 Lauf): harte Stöße in S+ 54 statt 102 je Rennen, Resets 68 statt 46, Siege des Bots 11/36 wie vorher.

![Kurven abgesperrt, Geraden offen](bilder/2026-12-23-barrieren-nur-kurven.jpg)

## Offen
- Gegner kommen in S und S+ öfter von der Strecke ab und werden dann zurückgesetzt.
- Weite Bögen (Radius über 40 m) gelten als Gerade. Stellschrauben: `KURVE` und `turns()`.

# 2026-12-23 – Kaimauer am Meer, Zug kürzer und mit Fahrgeräusch

## Gewünscht
Julius: Fahrgeräusch für den Zug, nur drei Waggons lang. Der Hafen soll zum Meer nicht wie ein Strand abfallen, sondern an der äußersten Wasserlinie eine senkrechte Wand haben, dahinter direkt Boden; das Gleis kann dann weiter nach vorne.

## Umgesetzt
- `src/neuwelt/layout.js` `KAI`/`inKai`: zwei gerade Kaimauern (nördlich des Beckens x 125, z 345–405; südlich x 114, z 530–616). `welt.js` macht den Boden dahinter eben (Beton), Randzellen aus Kaistein, Stirnmauern zum Strand.
- `src/neuwelt/hafen.js`: Abdeckkante, Fender, Poller, Prellbock am Gleisende.
- Gleis beginnt 22 m weiter vorn (x 128 statt 150). Der haltende Zug steht damit nicht mehr auf dem Übergang Kai Nord.
- Zug: Lok, Wagen, Lok (46 m).
- Fahrgeräusch per WebAudio (`audio.zug`, Werte aus `Train.klang`): Rollen, Räder, Fahrmotor, „ta-tack“ je Achse und Schienenstoß (alle 30 m), Quietschen beim Bremsen. Hörbar bis 170 m, links/rechts verteilt.

## Geprüft
- Kai aus neun Winkeln angesehen: `bilder/2026-12-23-kaimauer.jpg`.
- Geräusch offline gemessen: 10 m neben dem Gleis etwa 60 dB lauter bei der Vorbeifahrt als aus 200 m, im Halt still.

## Offen
- Klang nur gemessen, nicht nach Gehör abgestimmt (Lautstärken in `audio.zug`).

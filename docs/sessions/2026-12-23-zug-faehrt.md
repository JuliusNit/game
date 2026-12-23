# 2026-12-23 – Zug fährt

## Gewünscht
Julius: „Und der Zug fährt nicht.“

## Ursache
In der neuen Welt war der Zug nur ein leerer Platzhalter (`train = { boxes: [], update() {} … }` in `src/main.js`); gefahren ist er nur in der alten Welt und auf dem Startbildschirm.

## Umgesetzt
- `src/neuwelt/spiel.js`: `railPath` = Gleismitte mit Höhe, endet am Kartenrand.
- `src/worldfx.js` `Train.updatePendel`: Pendelzug (Lok, 3 Wagen, Lok) vom Hafen über das Viadukt nach Osten und zurück, bis 19 m/s (68 km/h), bremst, hält 10 s, hupt beim Losfahren. Wagen liegen mit den Drehgestellen auf dem Gleis und neigen sich an der Rampe.
- Räder auf Spurweite der Schienen (±0,72 m) statt außen am Wagen; gilt auch für alte Welt und Startbildschirm.
- Drei Bahnübergänge (Hafen, Straße 22, Gewerbe) mit Halbschranken und Blinklicht; Verkehr hält davor (`haltVor`), Fußgänger drehen um (`gleisZu`).

## Geprüft
- Zwei volle Fahrten simuliert, kein Verkehrsauto getroffen; eingesetzte Autos halten an der Schranke und fahren danach weiter.
- Räder genau auf der Schienenoberkante (0,28 m), Spielerauto auf dem Gleis wird weggestoßen.
- Bilder: `bilder/2026-12-23-zug.jpg`, `bilder/2026-12-23-zug-uebergang.jpg`.

## Offen
- Kein Fahrgeräusch, kein Bahnhof, Mitfahren geht nicht.
- Beim Halt am Hafen steht der Zug auf dem dortigen Übergang, die Schranke bleibt so lange zu.

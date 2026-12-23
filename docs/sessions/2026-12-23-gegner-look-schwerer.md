# 2026-12-23 – Renngegner: Unterboden-Licht, Aussehen je Klasse, schwerere Rennen

## Gewünscht (Julius)
Unterbodenbeleuchtung der Renngegner verbessern, ihr Tuning-Aussehen ans Level (Klasse) anpassen (kein ultra krasses Auto in A), Rennen schwerer machen, schwerer zu S+ kommen.

## Umgesetzt
- **Unterboden-Licht** (`src/carModel.js`): Lichtschein aus den Leuchtröhren berechnet (Abstand zur Röhre) statt gleichmäßigem Fleck, passend zur Autogröße; dazu ein Schein an Schwellern und Stoßstangen. Stufen `glowLvl`: D/C nur Seitenröhren, B/A rundum, S/S+ kräftiger und pulsierend. Jeder Gegner im Rennen hat eine andere Farbe, tags schwächer. Auch Drag-Gegner, eigenes Auto und Verfolgungsjagden nutzen den neuen Schein.
- **Aussehen je Klasse** (`BAU` in `src/klassen.js`): feste Liste erlaubter Teile je Klasse (Schürzen, Flügel, Felgen, Fahrwerk, Haube, Folie, Lackart, Auspuff, Lader). D fast Serie, A sportlich, S+ wild. Bodykits nur als ganzes Set. Zoomies, Roots-Blower und T42 durch die Haube nur in S+. Ursache vorher: Teile wurden nach Listenplatz gewählt, hinten in den Listen stehen die Kit-Teile und Sonderauspuffe.
- **Klassengrenzen** 50/66/84/105/135 (vorher 50/65/80/95/115). Kein Serienauto wechselt dadurch die Klasse. S+ braucht jetzt einen Riesen-Turbo im Topauto oder einen Motortausch.
- **Gegner in S/S+ mit Motortausch:** Vorher kamen sie höchstens auf Index 148, ein voll getuntes Spielerauto auf bis zu 174 – S+ war dadurch die leichteste Klasse. Keine Drift-Reifen mehr als „Leistungsteil“.
- **Fahrer härter je Klasse** (`HART` in `src/gegner.js`): mehr Kurventempo, der Favorit will weiter vorn sein, wartet weniger, macht weniger Fehler, wird am Schluss weniger nervös. `raceForm` sinkt nur noch bis 0,96 (vorher 0,93).
- **Drag:** Reaktion am Start wird mit Klasse und Wette schneller, bei der großen Wette ist das Auto etwas stärker.

## Gemessen
- `rennsim-alle.sh` (Bot als Spieler): vorher 57 von 108 Siegen (Grip 0,58), jetzt 43 von 180 mit einem besseren Bot (Grip 0,64); je Klasse D 12, C 6, B 5, A 10, S 6, S+ 4 von 30. Schwankt je Lauf um einige Siege.
- Gegner-Autos treffen den Leistungsindex des Spielers im Mittel auf rund 1,5 Punkte, immer in der richtigen Klasse.
- Im Spiel: ein Klasse-A-Rennen bis ins Ziel der Gegner, Drag-Start, Tag und Nacht, keine Konsolenfehler. Bild: `bilder/2026-12-23-gegner-klassen.jpg` (links D bis rechts S+).

## Offen
- Mit einem Bot abgestimmt, nicht mit Julius' Fahrweise: Härte über `HART` in `gegner.js`.
- In S+ kommt weiter ab und zu ein Gegner von der Strecke ab (rund 0,7-mal je Rennen, wie vorher).

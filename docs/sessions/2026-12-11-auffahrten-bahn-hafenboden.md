# 2026-12-11 – Auffahrten, Bahnrampe, Hafenboden (neue Welt)

## Gewünscht
- Auffahrten reparieren (Dreiecks-Lücken in der Fahrbahn, zackige Leitwände, Screenshot an Kleeblatt 8).
- Zugstrecke im Hafen soll nicht in der Luft schweben.
- Hafenboden aus Beton.

## Umgesetzt (`src/neuwelt/welt.js`, `vox.js`, `layout.js`)
- **Ursache Lücken:** `hwAt` (Ortskoordinaten auf dem Highway) rundete auf ganze Highway-Punkte. Bei großem Querabstand sprang die Rampe dadurch zackig, die Richtung kippte von Punkt zu Punkt, Fahrbahn-Vierecke verdrehten sich (halbe Dreiecke weg, Platte darunter sichtbar). Jetzt wird zwischen zwei Highway-Punkten stetig interpoliert (Lage und Richtung).
- Brückenplatte unter dem Asphaltband einen Voxel tiefer (nicht bei bündigen Brücken): vorher blitzten in Kurven mit Steigung dünne Streifen der Platte durch.
- Bahn: Anstieg beginnt erst nördlich von Kai Nord (z 357 statt 382, bis z 284), Bahn gilt schon ab 0,3 m über Boden als Bauwerk → gemauerte Rampe aus Ziegeln wie der Viadukt statt Erdhügel mit schwebendem Gleis. Gleisanfang von x 140 auf 150 (lag über der Kaikante).
- Hafenboden `B.CONCRETE` statt `B.PLAZA` (Steinunterbau wie vorher).

## Geprüft
- Messung: keine verdrehten Fahrbahnstücke mehr auf Rampen-Brücken, 0 Durchfahrtswarnungen, Bahn-Bauwerk liegt nirgends unter 5 m über einer Straße.
- Bilder: `bilder/2026-12-11-auffahrten-kleeblatt8.jpg`, `bilder/2026-12-11-auffahrten-nah.jpg`, `bilder/2026-12-11-hafen-beton-bahn.jpg`.

## Offen
- Ostende der Bahn (Abstieg bei x 860–1040) nur kurz angesehen, ist jetzt ebenfalls gemauert statt Erdhügel.

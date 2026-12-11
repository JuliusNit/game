# 2026-12-11 – Hafen: Container, Containerkran, Zaun (neue Welt)

## Gewünscht
Julius: Container als Kosmetik an den Hafen, mit genug Fläche zwischen Stapeln und Straße, um drumherum zu driften; ein Containerkran an der Seite, wo Schiffe anlegen können; ein Zaun um den Hafen mit Lücken an den Straßen.

## Umgesetzt (`src/neuwelt/hafen.js` neu, eingehängt in `welt.js`; Farben in `src/blocks.js`)
- **Container** (24 Voxel/m, 40 Fuß, 12,19 × 2,44 × 2,59 m): Wellblechwände als echte 1-Voxel-Rippen, Türseite mit Verriegelungsstangen, dunkle Eckbeschläge. Drei Inseln (`STACKS`): zwei mit je 3 Reihen auf dem Platz zwischen Küsten- und Hafenstraße südlich von Kai Süd, eine mit 2 Reihen auf der Südkai. Stapel 1–4 hoch, Farben per Hash. Abstand zum nächsten Gehweg gemessen: 10,9 / 12,3 / 7,8 m.
- **Containerbrücke** (`CRANE`) an der Nordkai des Beckens: Portal mit 16 m Spur und 17 m Schienenabstand über dem Hafengleis, Fahrwerke mit Rädern auf zwei Kranschienen, Kopfbänder, Ausleger 34 m übers Wasser, Maschinenhaus hinten, A-Bock (27 m) mit Vor- und Rückabspannung, Katze mit Kanzel, Seile, Spreader mit hängendem Container. Alle vier Füße stehen eben auf Kaihöhe (gemessen), Gleis 3 m frei vom landseitigen Bein.
- **Zaun** entlang `HARBOR` als Doppelstabmatte (senkrechte Stäbe, 4 waagrechte Doppelstäbe, Pfosten alle 2,5 m und an jedem Lückenende). Lücken automatisch, wo Straße/Gehweg (1,5 m Abstand), Wasser, Strand oder ein niedriges Brückendeck ist: Straße 18, Galerie 31, Fluss, Uferstraße Süd, Hafenstraße, Küstenstraße.
- Flug-Ansicht: neue Sprungpunkte „Containerkran“ und „Container“.
- Bilder: `bilder/2026-12-11-hafen-kran.jpg` (4 Winkel), `bilder/2026-12-11-hafen-container-zaun.jpg`.

## Nachtrag: Container nur im Hafen
- Julius: „die container sollen im hafen sein, außerhalb des hafens nichts derartiges“. Die zwei Inseln hinter Kai Süd (jenseits der Straße) sind weg; jetzt stehen alle drei Inseln (je 2 Reihen) auf der Südkai zwischen Becken und Kai Süd, 7,8 m bis zum Gehweg und gut 8 m bis zur Kaikante. Bild: `bilder/2026-12-11-hafen-container-kai.jpg`.
- Farb-IDs: Zaun/Pfosten lagen auf 64/65, wo `facadeId()` Fassaden-IDs vergibt; jetzt 53–63 (Türkis und eigene Pfostenfarbe entfallen).

## Nachtrag 2: Kai Süd weg, Containerfeld
- Julius (Skizze): grün markierte Straßen entfernen (Kai Süd und Küstenstraße zwischen Kai Süd und Gasse G13), gelb (G13 zwischen Hafenstraße und Küstenstraße) als Straße, dafür mehr Container.
- `layout.js`: `HS` (Kai Süd) und `G13` entfernt; die Küstenstraße beginnt jetzt an der Hafenstraße (228, 625), läuft als frühere G13 nach Westen und biegt mit Radius 24 nach Süden ab. `HARBOR` reicht im Süden bis z 614 (Zaun 4 m vor dem Gehweg der Küstenstraße, durchgehend bis zum Strand).
- `hafen.js`: Containerfeld 3 × 4 Inseln à 3 Reihen (36 Stapel, 1–4 hoch) zwischen Kaikante, Hafenstraße und Küstenstraße. Gemessen: 10 m Gassen zwischen den Inseln, 10,4 m bis zur Kaikante, ≥ 11,4 m bis zum nächsten Gehweg, 0 Warnungen. Bild: `bilder/2026-12-11-hafen-containerfeld.jpg`.

## Offen
- Die neue Welt ist noch nicht im Spiel, deshalb nur in `tools/neuwelt.html` zu sehen, nicht im Testlink.
- Kollision für Container/Kran/Zaun kommt, sobald die neue Welt ins Spiel übernommen wird.
- Ideen: Schiff am Kai, zweiter Kran, mehr Stapel (Platz ist knapp, wenn die Driftfläche frei bleiben soll).

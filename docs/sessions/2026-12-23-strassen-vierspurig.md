# 2026-12-23 – Vier Straßen vierspurig

## Gewünscht
Julius hat auf der Karte vier Straßen grün markiert: „mach die grünen Straßen vierspurig“.

## Umgesetzt (`src/neuwelt/layout.js`)
- Klasse `avenue` (14 m Fahrbahn, 2 × 2 Spuren, 3,5 m Gehweg) statt `street` (9 m) für Straße 11 (Nordrand bis Boulevard 12), Straße 14, Dach 31 und N330.
- Straße 11 südlich von Boulevard 12 ist ein eigenes Stück (`11s`) und bleibt zweispurig, so wie die Linie endet.
- Dach 31 liegt 3 m weiter nördlich (z 420), damit die Südkante über der Galerie bleibt; sonst lag sein Gehweg quer auf Straße 11.
- Flusspromenade beginnt 3 m weiter östlich (x 309), die Treppe schließt an die breitere Brücke 11 an.
- Läden und Hausgaragen haben jetzt feste Plätze (`src/neuwelt/haeuser.js`), sie wurden vorher bei jeder Straßenänderung neu verteilt.
- Rennen k-d6, k-b4, k-p3: Wegpunkte angepasst, weil die Navi über die breite N330 abgekürzt hat.

## Geprüft
- Fahrbahn aller Straßen quer abgetastet (Höhe, Hindernisse, Fahrbahn-Raster), alle Rennen und Drift-Strecken mit `scripts/strecken/messen.mjs`: nichts neben der Fahrbahn, keine Wand, Längen wie vorher.
- Bilder: `bilder/2026-12-23-vierspurig.jpg`.

## Offen
- Ein Tuning-Laden (Süden, an Straße 11) steht rund 20 m weiter westlich als vorher, sein altes Haus stand auf der neuen Spur.

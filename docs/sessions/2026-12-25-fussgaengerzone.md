# 2026-12-25 – Fußgängerzone Südstadt

## Gewünscht
Julius (Kartenausschnitt, vier Blöcke westlich von Kreisel 4/5 grün markiert): „entferne die blöcke und mach eine fußgänger zone draus, die straßen aber behalten“.

## Umgesetzt
- Vier Baublöcke zwischen Gasse 11 (x 344) und Straße 29 (x 390), Straße 25 bis Allee 9: keine Häuser mehr. Lage in `src/neuwelt/layout.js` (`FUZO`), alle Straßen unverändert.
- `src/neuwelt/fussgaengerzone.js` (24 Voxel/m), von Nord nach Süd: Café mit Pavillon und Tischen, Baumplatz mit Rundbänken, Brunnenplatz, Markt mit acht Ständen und Uhr. Dazu Pflaster, Bäume, Bänke, Beete, Laternen.
- Poller rundum: Autos kommen nicht hinein, zu Fuß geht es. Kollision mit Höhe je Hindernis (`spiel.js` `wandAt`).
- Fußgänger laufen auf den Plätzen (`fussWege`, `worldfx.js`). Karte zeigt die Zone sandfarben mit Bäumen, Brunnen und Ständen.

## Geprüft
- `tools/fuzocheck.mjs`: Fußwege und Straßen frei, mit dem Auto 0 m² erreichbar, zu Fuß alle vier Plätze.
- Alle Häuser, Läden und Garagen außerhalb der Zone unverändert; Rennstrecken aus `messen.mjs` ohne Hindernis.
- Im Spiel: Auto prallt an den Pollern ab, Figur läuft auf dem Platz, Tag, Nacht und Winter angesehen.
- Bilder: `bilder/2026-12-25-fussgaengerzone-*.jpg`.

## Offen
- Auf dem Handy nicht gemessen.
- Die Leute gehen nur spazieren, niemand sitzt im Café oder kauft am Markt ein.
- Brunnenwasser ist nicht animiert.

## Nachtrag (gleicher Tag): Querstraßen und Poller weg
Julius (zwei Querstraßen gelb markiert): „entferne die gelbmarkierten straßen und mach die autoabhaltenden sachen weg“.
- `layout.js`: G10 und S760 enden an Gasse 11 und gehen ab Straße 29 als G10o / S760o weiter; `FUZO` sind jetzt zwei Rechtecke. Boulevard 12 bleibt.
- Pflaster geht durch, an der Stelle der Straßen stehen Beete, Bäume, Bänke und Laternen. Alle Poller entfernt; Bänke, Kübel, Brunnen und Stände bleiben fest.
- Umgelegt: k-d1 (485 m) und k-d5 (839 m) über Boulevard 12, Drag `n-drag-760` ersetzt durch `n-drag-1045` (alte Bestzeit dort entfällt).
- Geprüft: Häuser und Orte unverändert, alle Strecken und Drag-Strecken frei, Fußwege frei, beide Plätze mit dem Auto erreichbar.
- Der Abschnitt oben zu Straßen und Pollern gilt damit nicht mehr.

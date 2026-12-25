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

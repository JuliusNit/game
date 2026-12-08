# Session 2026-12-08: Läden und Welt auf Auto-Auflösung

## Wunsch
Julius: „Das Auto hat eine viel höhere Auflösung als alles im und am Store, mach alles so detailliert.“ Laut Koordinator danach auch Laternen, Geländer, Verkehr, Welt-Texturen. Paralleler Thread baut die Autos und die Tuning-Shop-Ansicht (Hebebühne, drehbares Auto): Automodelle und Tuning-Kamera nicht anfassen.

## Umgesetzt
- **Innenräume neu** in `src/interiorRoom.js` (16 Voxel/m, Raum 12 × 6 × 10 m, Boden bei y = 0, Rückwand innen z = −4,75): Bank, Tuning-Shop, Autohaus, Waffenladen, Möbelhaus mit Böden in 16 px/m, 3D-Leisten/Kassetten/Sicken, Lochwand mit echten Löchern, eingelassenen Deckenleuchten, detaillierter Einrichtung, 3D-Leuchtschrift und Personal. `src/interior.js` ruft nur noch `buildRoom(kind)` auf; das Raum-Mesh liegt als `this.room` (name `room`) – darauf greift der Auto-Thread für die Hebebühnen-Ansicht zu. Alte Hebebühnen-Platte im Tuning-Shop entfällt (baut der Auto-Thread neu). Pistole/Revolver im Waffenladen stehen jetzt auf 1,07 m (Tresen 1,0 m).
- **Spielfigur** `buildPerson` in 16 Voxel/m (1,81 m, Gesicht mit Nase/Augen/Ohren, Kragen, Knopfleiste oder Krawatte, Latzhose möglich, Gürtel, Schuhe). Teile `legL/legR/armL/armR` wie vorher. Waffe zu Fuß sitzt jetzt in der Faust (`main.js`: y −0,57, z −0,09).
- **Läden außen**: Schild nicht mehr als 1-m-Leuchtblöcke, sondern `W.details.storefront` → `storefrontGroup()` in `src/props.js`: Tafel mit Rahmen und 3D-Leuchtbuchstaben (`src/pixelfont.js`), Schaufensterpfosten, Sockel, Kämpfer, Sturz, Bögen, Türgriffe, Fensterbänke/Verdachungen der Bank – alles genau auf den Pixeln der Fassadentextur.
- **Straße** in 16 Voxel/m: Laterne, Bank, Mülleimer, Hydrant, Busch, Blumen, Klimagerät, Dachlüfter (`props.js`), Bäume nah (bis 18 m 0,0625, bis 35 m 0,125, dann 0,25/0,5), alle Geländer/Leitplanken (`barriers.js`), Gleise, Kakteen, Ampelmast mit Schuten, Schranke mit Andreaskreuz, Zug (Lok + Wagen) (`worldfx.js`), Schilderbrücke mit „AUSFAHRT“ (`landmarks.js`).
- **Verkehr**: `traffic.js` baut für die 6 nächsten Autos bis 40 m ein Modell in 16 Voxel/m (max. eins je 0,4 s), weiter weg 0,125 m. Polizei immer 16 Voxel/m. `carModel.js` nicht angefasst.

## Geprüft
- Jeder Laden aus 4 Winkeln (vorne, schräg links, schräg rechts, von oben) und Figur nah von vorn/hinten/seitlich; Läden außen (Tuning, Bank, Autohaus) frontal und schräg; Straßenmöbel, Geländer, Zug, Ampel, Schilderbrücke einzeln und im Spiel; Verkehrsauto nah (fein) im Spiel; Figur mit Pistole/Sturmgewehr/Raketenwerfer. Build ohne Fehler.

## Offen
- Hängebrücken-Seile/Träger und Ampel-Leuchtkästen sind noch glatte Kästen (siehe `docs/objekte-aufloesung.md`).
- Leistung auf dem Handy prüfen (feine Bäume, 6 feine Verkehrsautos).
- Tuning-Shop: Hebebühne kommt aus dem Auto-Thread.

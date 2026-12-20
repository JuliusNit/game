# 2026-12-20 – Motorhaube nur noch die Haube

**Gewünscht (Julius):** Die Motorhaube wirkte „von oben ausgeschnitten“: Teile der Front und der Kotflügel gehörten mit zur Haube und sahen bei Carbon komisch aus. Nur die echte Haube soll Haube sein, wie bei den Vorbildern.

**Ursache:** Carbon wurde auf jedes nach oben zeigende Voxel vor der Scheibe gemalt (volle Breite). Die Klapphaube (Garage) nahm alles Freiliegende über dem Motorraum bis 20 cm unter die Oberkante, also auch Kotflügel-Oberseiten, Nase und Scheinwerfer-Oberseiten.

**Umgesetzt (src/carModel.js):**
- `lidHW(z)` / `inLid(ax, z, kind)`: Haubenfläche in der Draufsicht. Seitlich Karosseriebreite oben minus `hoodSide` (Standard 0,15 m Kotflügelstreifen), hinten ab der Scheibenfuge (z3 + 0,07), vorne bis vor die Nasenrundung (`endR` + `hoodNose`, Standard 3 cm). Klappscheinwerfer (MX-5, RX-7, NSX): Haube vorn zwischen den Deckeln. Motordeckel hinten (964, NSX) entsprechend.
- Carbon nur auf `inLid`. Scheinwerfer/Gläser bleiben Karosserie (Supra: Haube mit Aussparungen).
- Haubenfuge (C.GAP) rundum auf der Karosserie; Scheibenfuge nur noch so breit wie die Haube.
- Klapphaube = nur Voxel in `inLid`. Beim Motorraum-Schnitt bleibt die Kotflügel-/Bugkante neben der Haube stehen (2 Voxel + 1,5 cm, so dick wie die Haube), damit offen kein Loch neben der Haube ist. Bei „Ohne Motorhaube“ unverändert.
- Geprüft per carview: S14, R34, Supra, E24, MX-5, Mustang, RX-7, NSX, 964, F-150, 190E, Kombi; vorne, schräg links/rechts, Seite, oben, offen/zu; Zoomies, Roots 8-71, T42 durch die Haube.

**Offen:**
- Schon vorher so: Im Garagen-Modell (Klapphaube) fehlen über die Haube ragende Ladeteile (Roots-Hutze, T42-Filter) bei geschlossener Haube, im normalen Modell sind sie da.
- Kofferraumdeckel nutzt noch die alte Ausschnitt-Logik.
- Haubenbreite je Auto nicht einzeln vermessen (Standard 15 cm Streifen), per `hoodSide` anpassbar.

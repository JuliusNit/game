# 2026-12-20 – Motorhaube nur noch die Haube

**Gewünscht (Julius):** Die Motorhaube wirkte „von oben ausgeschnitten“: Teile der Front und der Kotflügel gehörten mit zur Haube und sahen bei Carbon komisch aus. Nur die echte Haube soll Haube sein, wie bei den Vorbildern.

**Ursache:** Carbon wurde auf jedes nach oben zeigende Voxel vor der Scheibe gemalt (volle Breite). Die Klapphaube (Garage) nahm alles Freiliegende über dem Motorraum bis 20 cm unter die Oberkante, also auch Kotflügel-Oberseiten, Nase und Scheinwerfer-Oberseiten.

**Umgesetzt (src/carModel.js):**
- `lidHW(z)` / `inLid(ax, z, kind)`: Haubenfläche in der Draufsicht. Seitlich Karosseriebreite oben minus `hoodSide` (Standard 0,15 m Kotflügelstreifen), hinten ab der Scheibenfuge (z3 + 0,07), vorne bis vor die Nasenrundung (`endR` + `hoodNose`, Standard 3 cm). Klappscheinwerfer (MX-5, RX-7, NSX): Haube vorn zwischen den Deckeln. Motordeckel hinten (964, NSX) entsprechend.
- Carbon nur auf `inLid`. Scheinwerfer/Gläser bleiben Karosserie (Supra: Haube mit Aussparungen).
- Haubenfuge (C.GAP) rundum auf der Karosserie; Scheibenfuge nur noch so breit wie die Haube.
- Klapphaube = nur Voxel in `inLid`. Beim Motorraum-Schnitt bleibt die Kotflügel-/Bugkante neben der Haube stehen (2 Voxel + 1,5 cm, so dick wie die Haube), damit offen kein Loch neben der Haube ist. Bei „Ohne Motorhaube“ unverändert.
- Geprüft per carview: S14, R34, Supra, E24, MX-5, Mustang, RX-7, NSX, 964, F-150, 190E, Kombi; vorne, schräg links/rechts, Seite, oben, offen/zu; Zoomies, Roots 8-71, T42 durch die Haube.

**Nachtrag (gleicher Tag, „dann machen“):**
- Lader durch die Haube: Das normale Auto zeichnete bisher einen Ersatz-Lader (Roots-Gehäuse mit Hutze, großer T42), die Garage zeigte den echten Motor-Lader; außerdem löschte die Garage über die Haube ragende Motorteile. Jetzt: `pokeOnly` – bei Roots/Schraube/T42 und geschlossener Haube wird der echte Motor eingepasst, nur was durch die Haube ragt bleibt, die Haube bekommt dort ein Loch mit dunklem Boden. Garage behält Teile in `hoodHole`. Straße und Garage sehen gleich aus.
- Kofferraumdeckel: nur `inLid(…, trunkKind)`, Kotflügelkante bleibt beim Ausschnitt (`lidSkin`), Fuge rundum (auch am Heck von Frontmotor-Autos außer Pickup/Fließheck), Kofferraumfuge nur so breit wie der Deckel.
- Geprüft: Mustang 8-71, RX-7 T42, S14 4-71, Supra Schraube, 964 6-71 (normal / Garage zu / Garage offen); Kofferraum S14 zu/offen, 190E von oben, 964-Fronthaube.

**Offen:**
- Haubenbreite je Auto nicht einzeln vermessen (Standard 15 cm Kotflügelstreifen), per `hoodSide`/`hoodNose` anpassbar.
- Ladeteile werden jetzt auch beim normalen Auto aus dem Motormodell gebaut (etwas mehr Rechenzeit beim Bau, nur Spielerauto, nur mit diesen Ladern).

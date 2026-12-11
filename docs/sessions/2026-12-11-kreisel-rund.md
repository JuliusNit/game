# 2026-12-11 – Kreisel rund, Straßenränder ohne Wellen (Neue Welt)

## Gewünscht
Julius: Kreisverkehre rund machen, die „Wobbel“ aus den Straßenrändern entfernen.

## Umgesetzt (`src/neuwelt/welt.js`)
- **Kreisel-Inseln exakt rund** (`fields()`): Einmündende Straßen enden auf der Ringmitte, ihre runden Enden haben die Insel angeknabbert. Jetzt wird für jeden Ring aus `L.RINGS` die Insel als Kreis (Radius `r - ring.half`, Gehweg `ring.walk`) in die Felder `U`/`Wf` geschnitten.
- **Glatte Ränder** (`terrainVox()` mit neuem Parameter `F`): Das Gelände wurde nur an den 1‑m‑Ecken unter den Gehweg gedrückt, dazwischen ragte Rasen schräg über die Kante. Jetzt wird je Voxelsäule (24/m) `Wf`/`Hh` bilinear gelesen: unter Fläche 6 cm unter der Straßenhöhe, daneben höchstens 10 cm über der Straßenhöhe, also unter der Bordsteinoberkante (+15 cm), und dann ansteigend (`edgeCap`).
- Geprüft im Flug-Viewer (`tools/neuwelt.html`, `shots()`): K2, K3, K1, K6 von oben/nah, Insel seitlich, gerade Straße/T-Kreuzung schräg links/rechts/oben.

## Offen
- Nicht selbst committet: Eine parallele Session hat gleichzeitig in `welt.js`/`layout.js` gearbeitet (Hafenstraße, Branch `claude/karten-editor`). Laut Julius nimmt diese Session die Änderung mit (Commit, README-Eintrag, main, Testlink).

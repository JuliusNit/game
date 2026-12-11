# 2026-12-11 – Brücken bündig (neue Welt)

## Gewünscht
Julius: „mach die Brücken clean, also dass die Straße gar nicht auffällt“ (Screenshot der Flussbrücken).

## Umgesetzt (`src/neuwelt/welt.js`, `src/neuwelt/layout.js`)
- Standard-Deckhöhe von Brücken `G + 1` → `G`: kein 1-m-Buckel mehr an den Brückenenden. Hafenstraße hatte `deck: G + 1` explizit, entfernt.
- `harmonize()` markiert je Straße bündige Brückenabschnitte (`R.flat`: Typ 1, Höhe innerhalb 0,3 m der anschließenden Bodenstraße).
- Bündige Brücken laufen durchs Bodenraster (`gb`/`fields`/`surface`): Fahrbahn und Gehweg nahtlos, Kreuzungsecken an den Brückenenden rund. `ribbons()` zeichnet dort nur noch Markierungen; `surface()` zieht über Brücken keine Ränder bis zum Wasser hinunter (`Bf`).
- Erhöhte Brücken (Boulevard 5, Straße 11 auf PLAT + 1) unverändert. Geprüft in der Flug-Ansicht: Straße 32, Boulevard 8, Hafenstraße, Seitenarm, Bahn; keine Warnungen.

## Offen
- Die neue Welt ist noch nicht im Spiel, deshalb ist die Änderung im Testlink nicht zu sehen (nur in `tools/neuwelt.html`).

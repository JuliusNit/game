# 2026-12-17 – Gewerbehof an Allee 9 wird Mittelhaus-Viertel

## Gewünscht
Julius (Screenshot vom Gewerbehof mit Backstein-Fabriken und Schornsteinen südlich von Allee 9): „das Gewerbegebiet mit mittelgroßen Häusern ersetzen, dafür auch neue Straßen“.

## Umgesetzt
- Der Hof im Bild ist Block 134 (Mitte etwa x 446 / z 844, zwischen Allee 9, Boulevard 6, Straße 30 und Highway).
- **Neue Straßen** in `src/neuwelt/layout.js`: `21w` (Straße 21 West, 360/875 → 480/875, verlängert Straße 21 bis Boulevard 6) und `S422` (422/810 → 422/875, von Allee 9 bis 21w). Klasse `street` mit Gehweg und gestrichelter Mittellinie.
- **Zone 'mid' erzwungen:** `MIDZONE`/`inMidZone()` in layout.js; `haeuser.js` setzt Blöcke mit Mitte darin auf Zone 'mid' (geschlossene Mittelhaus-Zeilen, auch nahe am Highway, kein Gewerbehof).
- Folge: Auch der Streifen nördlich vom Boulevard-6-Bogen (x 228–360, z 810–850) gehört zum selben Block und hat jetzt Mittelhäuser statt kleiner Häuser. Am Bogen von Boulevard 6 steht ein schräges Eckhaus (normale Eckhaus-Regel an Kurven).
- Geprüft in `tools/neuwelt.html` mit `shots()`: von oben, schräg von SO/NW, flach von Osten, auf Straßenhöhe in beide neuen Straßen und an allen vier neuen Kreuzungen; keine Konsolenfehler.
- Gearbeitet im Worktree `../game-mittel` (Branch `claude/gewerbe-mittelhaus`), weil parallel eine andere Session im Haupt-Checkout war.

## Offen
- Weitere Gewerbehöfe gibt es noch bei etwa (660/63), (970/154), (807/390), (1115/574), (834/758), (1022/761), (304/1051) – falls Julius die auch umbauen will: Rechteck in `MIDZONE` ergänzen, ggf. Straßen dazu.
- Die Innenhöfe der Mittelhaus-Blöcke sind leer (wie überall in Zone 'mid').

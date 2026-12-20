# 2026-12-20 – Figuren in 24 Voxel/m

**Gewünscht:** „mach die charaktäre auch 24 voxel pro meter“.

**Umgesetzt:**
- `buildPerson` in `src/interiorRoom.js` neu in 24 Voxel/m (vorher 16). Gilt für alle Menschen: Spielfigur zu Fuß, Fußgänger, Verkäufer/Personal in den Läden, Drag-Fahrer und Zuschauer, Polizei/SWAT/Armee.
- Echte Maße und Drehpunkte unverändert (Höhe 1,79 m, Hüfte 0,75 m, Schulter 1,35 m, Arm 0,625 m, Hand an derselben Stelle) → `animatePerson`, Posen und `equipFootGun` (Waffe in der Hand) laufen ohne Änderung.
- Mehr Details: Kinn, Brauen, Augenweiß, Knopfleiste mit Knöpfen, Brusttasche, Gürtelschnalle, Hosensaum, Kniefalte, Schuhsohle, Daumen, Latzhose mit Trägern.
- Geprüft per Testseite aus 5 Winkeln (vorne, schräg links/rechts, Seite, oben) mit 4 Varianten (normal + Pistole, Bart + Mütze, Krawatte, Latzhose); Messung: Fußsohle y = 0, Kopf 1,792 m, mit Mütze 1,833 m.
- Regel 5 in `CLAUDE.md` um die Figuren ergänzt.

**Offen:** Die Arbeiter-Figuren in den Lagerhallen der neuen Welt (`src/neuwelt/lagerhalle.js`, eigene einfache Kästen) sind nicht `buildPerson` und wurden nicht angefasst.

# 2026-12-10 – Aufladung und Ansaugung fein, echte Schächte

## Wunsch
- Welche Teile haben am Auto eine andere Auflösung als im Hologramm?
- Lufteinlässe (Ansaugung) realistischer.
- Turbo-Hologramme: blaue Schläuche und „Vierecke“ (Ladeluftkühler) weg.
- Kompressor-Lufteinlässe feiner und detaillierter, Schächte echt 3D statt schwarzer Voxel.

## Umgesetzt (`src/partsModel.js`, gilt für Hologramm und Motor im Auto)
- turbo(): Druckrohr Alu mit schwarzer Muffe statt blauem Schlauch, Ölzulauf mit Messing-Fitting, Druckdose klein und rund. Anzeige ohne Ladeluftkühler und Schlauch.
- roots(): komplett fein; Hutzen hohl (Wand 1 Voxel, Unterlippe, Boden dunkel = Laderzugang), 6-71 mit Drosselklappen, 8-71 mit zwei Vergasern mit offenen Bohrungen. Parameter `belt` (Anzeige ohne Riemen).
- screw(), centri(): fein, hohle Drosselklappe bzw. hohler Ansaugmund, Alu-Druckrohr.
- intakeParts(): Luftkasten/Tauschfilter, Kaltluft (Alu-Rohr + `coneFilter`), Trompeten hohl. Neue Hilfsfunktion `coneFilter(g, ax, …)`.
- `tools/carview.js`: `grid([[kind, i], …], Spalten, Abstand)` zeigt mehrere Hologramm-Teile nebeneinander.

## Auflösung Auto ↔ Hologramm (Stand)
- Gleich: Karosserie-Teile, Felgen/Reifen/Bremsen, Haube (Kopien vom Auto), Motor, Aufladung, Ansaugung (gleiche Bau-Funktion), Auspuff.
- Abweichend: Licht-Hologramm/Neon/Sprühdose (16 Voxel/m), Getriebe (Hologramm 32, am Auto flach im 24er-Unterboden), Nitro-Flaschen und Federbeine (beide 32, aber getrennt gebaut).

## Offen
- Licht-Hologramm, Getriebe/Unterboden angleichen; Nitro/Federbeine auf eine gemeinsame Bau-Funktion.
- Trompeten: bei 32 Voxel/m nur 2×2-Bohrung, kein sichtbares Ausstellen am Rand möglich.

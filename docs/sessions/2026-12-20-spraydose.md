# 2026-12-20 – Sprühdosen-Hologramm

**Gewünscht:** Lack-Hologramm (Sprühdose) runder und dünner, Farben deutlich erkennbar, Dose farbig.

**Ursache:** In `sprayCan` (src/holo.js) galt die Bedingung der „Schulter“ (`d < 6.6 - (y-24)*1.4`) auch unterhalb der Schulter (negativer Term → riesiger Radius). Alle Ecken des Rasters wurden grau gefüllt, die farbige Dose steckte in einem grauen Quader.

**Umgesetzt:** Dose neu als Profil-Tabelle `CAN_PROFILE` (Höhe, Radius, Farbe) erst in 64 Voxel/m, auf Wunsch ("nicht ganz so fein") dann 40, zuletzt 24 Voxel/m: 9 Voxel Ø, 32 hoch (Ø:H ≈ 1:3,6). Dose in Lackfarbe, ohne Deckel (Julius): Chrom-Kuppel, Ventil, Sprühkopf 7 % heller in Lackfarbe mit dunkler Düse, mit Glanzmaterial `shiny`, Chrom-Falz unten/oben, zwei weiße Etikett-Linien. Geprüft mit allen Lackfarben aus mehreren Winkeln: `bilder/2026-12-20-spraydose.png`.

**Offen:** Die Dose ist nur Hologramm/Shop-Symbol (feiner als die 32/m-Teile-Regel; in `docs/objekte-aufloesung.md` nicht eingetragen, da kein Weltobjekt).

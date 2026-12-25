# Ducktail, Bogenspoiler, Tourenwagen-Flügel (2026-12-25)

**Gewünscht (Julius, mit 5 Fotos):** Der Entenbürzel soll ein echter Ducktail sein statt ein Quader. Dazu ein Flügel wie auf Bild 4 (E36 GT Klasse II) und einer wie auf Bild 5 (E36 M3).

**Umgesetzt (`lackWing` in `src/wings.js`, alles 24 Voxel/m in Wagenfarbe):**
- **Ducktail** (ersetzt den Entenbürzel, gleicher Preis und Listenplatz, auch in den Bodykits): läuft vorn bündig aus dem Deckel, steigt nach hinten immer steiler zur scharfen Kante, hinten hohl, folgt den runden Ecken.
- **Bogenspoiler** (Bild 5, 800 €): flacher Bügel mit Spalt darunter, Enden laufen in den Deckel, dritte Bremsleuchte in der Hinterkante.
- **Tourenwagen-Flügel** (Bild 4, 2.000 €): Grundplatte, breite geschwungene Seitenteile, Blatt mit runden Ecken.
- Die Spoiler messen das Heckblech jedes Autos selbst aus (Bezug: Median neben dem Emblem). Delta: Dachkante, F-150: Heckklappe, 964: auf dem Motordeckel, NSX: hinter dem Motordeckel.
- Regel im Code: kein Spoiler-Voxel sitzt vor einer Leuchte oder dem Kennzeichen.

**Geprüft:** alle 16 Autos × 10 Flügel mit Bodykits (`tools/wingcheck.mjs`), dazu Garage, ohne Haube und mit Nitro; alle drei Spoiler auf jedem Auto angesehen.

**Nachtrag (Skizze von Julius):** Die Enden des Bogenspoilers laufen vorn in einer geraden Schräge bis aufs Blech aus (`lang`, `ks` in `lackWing`). NSX und Quattro haben davor wenig Platz (Motordeckel, Heckscheibe), dort ist die Schräge steiler.

**Offen:** nichts bekannt.

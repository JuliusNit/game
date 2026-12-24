# Neuer Motor getrennt von Motorteilen (2026-12-24)

## Gewünscht
- Motoren deutlich teurer, neuer Motor ab 100.000 €.
- Im Leistungstuning zwei Kategorien: neuer Motor und Motorteile (Chip).
- Preisliste für jedes Teil.

## Umgesetzt
- `PARTS.swap` (Neuer Motor) als eigener Platz neben `PARTS.engine` (Serie, Stage 1–4), kombinierbar. Feste Preise: LS3 100.000, RB26 110.000, 2JZ 125.000, V10 220.000, V12 400.000 €.
- Alte Spielstände: Motor-Plätze 5–9 werden beim Laden zu `swap` 1–5 (Einbau, Besitz, andere Autos), mit Node geprüft.
- Gegner (`klassen.js`) können Tauschmotor und Stage 1–4 zusammen haben; bis Leistungsindex 195 finden sich passende.
- Tuning-Shop: Palette mit dem neuen Motor, eigenes Chip-Symbol.
- `scripts/preisliste.mjs` schreibt `docs/preisliste.md`.

## Offen
- Verdienst pro Nacht unverändert (siehe 2026-12-24-geld-anzeige.md), Julius hat noch nicht entschieden.
- V12 + Stage 4 + 8-71-Kompressor ergibt rechnerisch rund 1.500 PS und 455–476 km/h Spitze (vorher ohne Stage rund 1.000 PS).

## Nachtrag: Preise angepasst (Julius, 2026-12-24)
- Gewünscht: billigstes Auto gleich billig, Abstände größer; neue Motoren ab 30.000 €.
- Motoren jetzt: LS3 30.000, RB26 35.000, 2JZ 45.000, V10 80.000, V12 150.000 € (die Preise oben gelten nicht mehr).
- Autos: `carPrice` = 6.000 € + dreifacher Abstand zum alten Preis, also 6.000 bis 160.000 € (Supra).

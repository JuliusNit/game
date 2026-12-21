# 2026-12-21 – Weniger Rauch beim Burnout

## Gewünscht (Julius)
- Zu viel Nebel beim Burnout; Rauch erst bei mehr Durchdrehen (z. B. Burnout) oder beim Driften.

## Umgesetzt
- `src/car.js`: `spinAmt` 0..1 = wie weit die Antriebskraft über der Haftung liegt (normal: (Ausnutzung − 1) / 0,4; Drift: Gas × Leistung).
- `src/main.js`: Reifen „heizen“ (`game.spinHeat`): Rauch erst nach 0,5 s Durchdrehen, nach 1 s voll; Menge = spinAmt × Hitze. Drift und Handbremse wie bisher.
- Gemessen (3 s, Partikel vorher → nachher): Supra-Burnout 576 → 254 (ab 0,65 s), Mustang 576 → 220, R34 576 → 148, S14 349 → 0; Anfahren Vollgas: Mustang 144 → 0.

## Offen
- Falls schwache Autos beim Burnout doch etwas Rauch haben sollen: Schwelle in `spinAmt` senken.

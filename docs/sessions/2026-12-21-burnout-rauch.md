# 2026-12-21 – Weniger Rauch beim Burnout

## Gewünscht (Julius)
- Zu viel Nebel beim Burnout; Rauch erst bei mehr Durchdrehen (z. B. Burnout) oder beim Driften.

## Umgesetzt
- `src/car.js`: `spinAmt` 0..1 = wie weit die Antriebskraft über der Haftung liegt (normal: (Ausnutzung − 1) / 0,4; Drift: Gas × Leistung).
- `src/main.js`: Reifen „heizen“ (`game.spinHeat`): Rauch erst nach 0,5 s Durchdrehen, nach 1 s voll; Menge = spinAmt × Hitze. Drift und Handbremse wie bisher.
- Gemessen (3 s, Partikel vorher → nachher): Supra-Burnout 576 → 254 (ab 0,65 s), Mustang 576 → 220, R34 576 → 148, S14 349 → 0; Anfahren Vollgas: Mustang 144 → 0.

## Nachtrag: schwache Autos etwas Rauch (Julius)
- `car.js`: Grundwert 0,2 in `spinAmt`; Burnout (Gas > 0,7, Bremse > 0,5, < 3 m/s) setzt immer `wheelspin` mit mindestens 0,25 (MX-5, 190 E, F-150 drehten vorher gar nicht durch).
- Gemessen (3 s Burnout, Partikel): MX-5/190 E/F-150/S14 117 (ab 0,82 s), R34 229, Mustang 293, Supra 322 (früher je 576); Anfahren überall 0.

## Offen
- Nichts.

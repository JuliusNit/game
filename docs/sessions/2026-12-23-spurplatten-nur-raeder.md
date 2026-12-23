# 2026-12-23 – Spurplatten und Fahrhöhe bewegen nur die Räder

## Gewünscht
Julius: Spurplatten sollen nur die Reifen verschieben, nicht die Karosserie. Beim Einstellen der Fahrhöhe sollen auch die Federn stehen bleiben. Spurplatten sollen weiter raus gehen.

## Umgesetzt
- `src/carModel.js`: `faceX` (Kotflügelbreite), Federbeine und Motorplatz hängen nicht mehr von `st.track` ab. Federbeine sitzen fest auf Serienhöhe (`rideStock`).
- `cutEdge`: Ab 12 mm Spurplatten und tiefer als Serie wird der Radlauf um den Reifen freigeschnitten (4 cm Luft). Beim Supra (`archTight`) gilt das bei jeder Höhe, sein vorderer Radlauf ist enger.
- `src/tuning.js`: Regler 0 bis 100 mm, Grip-Bonus endet bei 30 mm.

## Geprüft
- 11 Autos, 4 Verbreiterungen, 4 Höhen, 5 Spurweiten (880 Kombinationen): Federn und Karosseriebreite immer gleich. Durchstöße nur beim Supra, danach behoben.
- Nach der Korrektur: Supra 112 Kombinationen, die anderen Autos 30 Stichproben mit 100 mm: kein Durchstoß, Lenkeinschlag sichtbar.
- Bilder von S14 und Supra aus sechs Winkeln.

## Offen
- Sturz und Radstand verschieben die Federbeine weiterhin.

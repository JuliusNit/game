# 2026-12-08 – Bremse und Handbremse zu einem Pedal

## Gewünscht
- Handbremse entfernen, Bremse als Pedal an ihre Stelle, etwas größer (zwischen Gas und alter Bremse), Optik als Mischung aus Gas und alter Bremse.
- Wie beim Gas: weiter oben = stärker. „Zu stark“ (ganz oben) = Driften, ein einzelner Tipp oben reicht.
- Im Stillstand Bremse drücken = rückwärts fahren.

## Umgesetzt
- `index.html`: `#btn-hb` entfernt, `#btn-brake` hat jetzt die Klasse `brake pedal` und ein Canvas 28×36.
- `src/style.css`: `.tbtn.hb`/`.tbtn.small` weg, `.tbtn.brake` an der alten Handbremsen-Stelle (19vh × 24vh, min. 84×106 px).
- `src/controls.js`:
  - Bremspedal liest die Fingerhöhe (Pointer-Capture, Rutschen erlaubt), gemessen über der Gummifläche des Pixel-Pedals, damit Anzeige und Wirkung übereinstimmen.
  - `MIN_BRAKE = 0.2` (unten), Vollbremsung bei `BRAKE_DRIFT = 0.8`; darüber Drift-Zone.
  - Drift-Zone setzt `handbrake = true` (und `brake = 0`), aber nur wenn das Auto vorwärts mit > 3 m/s rollt. Sonst ist sie volle Bremse → im Stand rückwärts (Rückwärtslogik in `car.js` war schon da: Bremse bei `vx < 0,8` = R-Gang, Rückwärtskraft skaliert mit der Bremsstärke).
  - Ein Tipp in der Drift-Zone löst über das bestehende `hbArm` (0,45 s) den Drift aus, wenn gelenkt wird.
  - Tastatur: S/↓ = Bremse 0,92, Leertaste = Drift-Zone.
  - Pixel-Art `drawPixelBrake(cv, rows)`: Hebelarm, Platte mit senkrechten Rillen, roter Füllstand von unten (24 Zeilen), oberste 5 Zeilen gelb-orange Warnstreifen. Pedal kippt per `rotateX` wie das Gas.
- `src/car.js`: nur der Kommentar zur Drift-Auslösung angepasst (Physik unverändert).

## Geprüft (Browser)
- Stillstand, Bremse Mitte gedrückt → Gang R, 24 km/h rückwärts.
- 49 km/h, einmal kurz (120 ms) ganz oben tippen + rechts lenken → DRIFT läuft weiter.
- 27 km/h, Bremse knapp unter der Drift-Zone → 3 km/h nach 0,7 s, kein Drift.

## Offen
- Bremsweg/Grenze der Drift-Zone (20 %) nach Gefühl auf dem Handy feinjustieren (`BRAKE_DRIFT`, `MIN_BRAKE` in `controls.js`).

# 2026-12-07 – Stufenloses Gaspedal mit Pedal-Optik

## Gewünscht
- Neue Mechanik: Je weiter oben man auf dem Gaspedal drückt, desto mehr Gas; je weiter unten, desto weniger.
- Pedal-Optik für die Pedale.

## Umgesetzt
- `src/controls.js`: Das Gaspedal wertet die Fingerhöhe aus (Pointer-Capture, auch beim Rutschen). Gas = `MIN_GAS` (0,15) unten bis 1,0 oben. Tastatur: W/↑ = 1,0, mit Shift 0,5. Das Pedal kippt per `rotateX` (bis 22°) und `#gas-fill` zeigt den Füllstand.
- `index.html`: Gaspedal hat `#gas-fill` + Text-`span`; Gas und Bremse haben die Klasse `pedal`.
- `src/style.css`: `.tbtn.pedal` (Metallrahmen, Gummirillen, Gelenk unten), Bremse kippt beim Drücken, grüner Gas-Füllstand.
- Die Fahrphysik (`car.js`) nahm `throttle` schon als 0–1 entgegen, daher wirken Teilgas, Turbo-Schwelle (>0,5), Durchdrehen und Motorsound automatisch abgestuft.
- Im Browser getestet: unten ≈16 %, Mitte ≈58 %, oben 100 %; Loslassen = 0; keine Konsolenfehler.

## Offen
- Auf einem echten Handy testen, ob 15 % Minimalgas sich gut anfühlt (Wert `MIN_GAS` in `controls.js`).
- Bremse ist weiterhin an/aus; könnte genauso stufenlos werden.

## Nachtrag: Pedalform
- Wunsch: Die Pedale sollen auch die Form echter Pedale haben.
- Umgesetzt: `clip-path`-Formen mit drei Schichten (`.pedal-plate` = schwarzer Umriss, `::before` = Metallrand, `.pedal-face` = Gummi). Das Gaspedal ist ein Stehpedal (oben breit, unten schmal, mit Gelenk), die Bremse ein Hängepedal mit Hebelarm. Die Formen stehen als `--shape` in `style.css` und sind leicht anpassbar.
- Im Browser geprüft (Screenshot), keine Konsolenfehler.

# 2026-12-21 – Startbildschirm und Startauto-Leiste unten

## Gewünscht
- Startbildschirm mit Hintergrundbild, gern lustig: getuntes Auto driftet ins Bild, dahinter Polizei, die Stadt und ein vorbeifahrender Zug.
- Normale Knöpfe (Neues Spiel, Fortsetzen); erst danach ins Spiel. Musik schon auf dem Startbildschirm.
- Autoauswahl unten am Rand statt rechts an der Seite.

## Umgesetzt
- `src/titel.js`: eigene Three.js-Szene (TitleScene) in der Abenddämmerung. Getunter S14 (Overfender-Kit, GT-Flügel, Deep Dish, Luftfahrwerk, Neon, Flammen) driftet auf einer Kurve ins Bild (Gegenlenken, Reifenqualm), steht quer, fährt nach ~7 s los; 2 Streifenwagen (echtes Polizeimodell, Blaulicht färbt den Boden), einer dreht sich einmal um sich selbst. Skyline aus 3 Reihen Quadern mit Fenster-Textur, Hochbahn mit Pfeilern, Zug (`buildTrain` aus worldfx.js, jetzt exportiert) fährt alle 16 s abwechselnd hin und zurück, Signalhorn. Schleife 11,5 s.
- `main.js`: nach `init()` `showTitle()`; im Frame-Loop wird nur die Titelszene gezeichnet, Musik `drive` 0,8. Erst „Tippen oder Taste drücken“ (Browser lässt Ton erst nach Nutzergeste zu), dann Menü. Fortsetzen nur mit Spielstand. Neues Spiel mit Rückfrage: neuer Spielstand, Einstellungen (vol, music, quality, qTouch, cam, infinite) bleiben, Seite lädt neu und springt per sessionStorage `vdc-direkt` am Titel vorbei direkt zur Startauto-Wahl. Optionen = Pause-Menü.
- Startauto-Wahl: Klasse `st` an `#garage-ui`, Panel als Leiste unten, Karten nebeneinander, Tabs und „Losfahren“ ausgeblendet; `garage.upT` schiebt das Garagenbild nach oben (`garage.js`). Auf flachen Handy-Bildschirmen ohne Beschreibung, damit „Nehmen“ sichtbar bleibt.
- Geprüft im Browser: 1024×768 und Handy quer 812×375 (Titel, Menü, Rückfrage, Neues Spiel → Startauto-Leiste, Startauto nehmen, Fortsetzen erscheint danach).

## Offen
- Kulisse (Straße, Laternen, Hochbahn, Skyline) aus einfachen Quadern, nicht in 24 Voxel/m (steht unter Abweichungen in docs/objekte-aufloesung.md).
- Polizei hält nicht an (Nachtrag): Streifenwagen fahren durchgehend durch, kommen beim Losfahren des Helden.
- Die Autoliste in der Garage (Tab „Autos“) steht weiter im Panel rechts; nur die Startauto-Wahl ist unten.

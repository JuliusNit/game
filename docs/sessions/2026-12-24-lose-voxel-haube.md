# Lose Voxel an der offenen Haube (2026-12-24)

## Gewünscht
- Julius (Bild, Supra in der Garage): „entferne die fliegenden Teile“.

## Ursache
- Die Klapphaube wird aus der Karosserie ausgeschnitten. Dabei blieben Kanten über den Scheinwerfern ohne Verbindung in der Luft stehen, und Fugenwände hingen als Zacken an der Haube.
- Beim Supra stand außerdem der Frontträger des Motorraums als heller Balken im Scheinwerfer.

## Umgesetzt (`src/carModel.js`, Abschnitt „Aufklappbare Haube“)
- Haube = nur die oberen 2 Lagen, tiefer nur bis zur Nachbarspalte (`hangs`).
- Lose Reste werden der Seite zugeordnet, an der sie hängen (Haube oder Karosserie), sonst entfernt. Gilt für alle Autos.
- Supra: `lampCell`, der Scheinwerfer bleibt bei offener Haube genau wie bei geschlossener.
- Neues Prüfwerkzeug `loseTeile()` in `tools/carview.js`: listet alle Stücke, die nicht mit dem Auto verbunden sind.

## Geprüft
- Lose Stücke durch das Öffnen, vorher → nachher: Supra 1 → 0, E24 8 → 0, Mustang 5 → 0, RX-7 7 → 0, S14 1 → 0 (jeweils ohne die Haube selbst); andere Autos 0.
- Supra mit Hauben 2–8, Kits 1–6, Turbo 4/7/10: keine losen Karosserie- oder Haubenstücke (bei Kit 1–3 und 6 werden nur die Federbeine als eigenes Stück gezählt; Räder waren ausgeblendet).
- Bilder: `bilder/2026-12-24-haube-alt-neu.jpg` (oben alt, unten neu), `bilder/2026-12-24-supra-haube-offen.jpg`.

## Offen
- Außenspiegel von MX-5, E24 und Mustang sitzen laut Messung mit kleinem Spalt neben der Tür (nicht Teil dieser Aufgabe).

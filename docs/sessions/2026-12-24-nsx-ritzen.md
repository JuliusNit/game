# 2026-12-24 – NSX: Ritzen an Haube und Klappscheinwerfern weg

## Gewünscht (Julius, Bild vom weißen NSX)
- „entferne die lücken also ritzen“.

## Ursache
- Haubenfuge und der Spalt um die Klappscheinwerfer waren absichtlich ausgeschnitten, der Spalt mehrere Voxel tief mit schwarzem Grund. Neben den Blinkern lag außerdem je ein schwarzer Voxel frei.

## Umgesetzt (`src/nsxForm.js`)
- Fugen der Fronthaube entfernt.
- Der Rand um die Scheinwerferdeckel bleibt Karosserie, die Deckel liegen bündig an. Nur das Deckelfeld selbst wird ausgeschnitten, die Scheinwerfer klappen weiter aus.
- Schwarzes Innenblech vorn, das von oben frei liegt, hat Wagenfarbe.
- Türen, Tankdeckel und Motordeckel hinten haben ihre Fugen behalten.

## Geprüft
- `tools/kitcheck.mjs nsx`: 165 Teile-Mischungen, 0 Fehler. Lose Teile: keine.
- [Bild](bilder/2026-12-24-nsx-ohne-ritzen.jpg): vorne, schräg links/rechts, oben, Lampen ausgeklappt, Garagenmodell.

## Offen
- RX-7 und MX-5 haben noch flache Haubenfugen in Wagenfarbe (kein schwarzer Spalt).

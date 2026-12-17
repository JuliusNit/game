# 2026-12-17 – Küstenstraße, Wohnviertel statt Gewerbe an der Küste, dichtere kleine Häuser

## Gewünscht
Julius (Screenshot vom Gewerbehof an der Küste im Südwesten): „mach dort die Straße wieder richtig, mach dort an Stelle des Industriegebiets mittelgroße und kleine Häuser und mach die kleinen Häuser insgesamt dichter beieinander“.

## Umgesetzt
- **Küstenstraße (KS):** war von etwa x 220/z 625 bis x 96/z 968 nur Gras mit Markierungen. Ursache in `fields()` (`src/neuwelt/welt.js`): Rasterpunkte „hinter dem Straßenende“ wurden für die ganze Straße verworfen. KS endet seit der Kurve in Straße 20 nach Osten, also lag alles östlich von x 95 „hinter“ dem Ende. Die Prüfung gilt jetzt nur für Stücke innerhalb von 2 × Reichweite an den Enden. Gemessen: 0 Mittelpunkte der KS ohne Fläche (vorher 754 von 1163); in allen anderen Straßen nichts verändert.
- **Küste ohne Gewerbe:** `src/neuwelt/haeuser.js`: Blöcke der Zone „low“, deren Mitte weniger als 150 m von der Wasserlinie liegt (`L.coastX`, neu exportiert in `layout.js`), bekommen Wohngassen statt Gewerbehof. Straßen- und Gassenhäuser dort nach `heightOf('mix')`: halb mittelgroß (11 / 14,2 m → mittelhaus.js), halb klein (4–9 m → kleinhaus.js). Betroffen ist nur der Hof zwischen Highway, Küstenstraße und Straße 20; der Hof östlich des Highways (x 240–350, z 990–1077) bleibt Gewerbe.
- **Kleine Häuser dichter:** `ZONE.low` gap 5 → 2,5 m, set 4 → 3 m; Wohngassen 2 m statt 4 m zwischen den Häusern. Häuser 1193 → 1407, Kleinhäuser 568 → 715.
- Geprüft in `tools/neuwelt.html` mit `shots()` aus mehreren Winkeln (Julius' Blickwinkel, schräg, von oben, Kleinhausviertel am Seitenarm); keine Warnungen.

## Offen
- Hof östlich des Highways an der Küste ist noch Gewerbe – falls Julius den auch weghaben will, Abstand in `kueste` vergrößern.
- Vorgärten/Zäune/Einfahrten der kleinen Häuser fehlen weiter.

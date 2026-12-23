# 2026-12-23 – Südost-Viertel

## Gewünscht
Julius (Kartenausschnitt mit grünen Linien südlich der Straße 21): „mach daraus noch stadt, grün straßen und mittlere dichte bebauung, 4ier spurige straßen“.

## Umgesetzt
- `src/neuwelt/layout.js`: sechs vierspurige Alleen (Klasse `avenue`): 35 (x 890), 36 (x 995), 22 Süd (x 1060), 37 (x 1170, Kreisel 8/23 bis Landstraße 33), 21 Ost (z 875), 38 (quer, bis zur Kreuzung 33/34).
- Felder nördlich der Landstraße 33 sind jetzt Stadt (`inFarm`), Bebauung aus Mittelhäusern (`MIDZONE`), auch beidseits der Bahn an Allee 37.
- Große Blöcke bekommen innen Wohngassen mit mittleren und kleinen Häusern statt leerer Höfe (`inGassenZone`).
- Neuer Bahnübergang mit Schranken an Allee 37 (entsteht automatisch).
- `src/neuwelt/blocknummern.js`: feste Block- und Hausnummern. Vorher hat jeder neue Block alle folgenden umnummeriert; Läden, Autohäuser und Häuser in der ganzen Stadt wären umgezogen. Neue Blöcke zählen ab 200 / Haus 2000.

## Geprüft
- Straßennetz: 0 von 2415 Punkten der neuen Alleen neben der Fahrbahn; Verkehr fährt dort, keine Konsolenfehler.
- Grundrisse aller Häuser außerhalb des Viertels unverändert, Läden und Garagen am alten Platz.
- 36 Klassenrennen unverändert. Vier haben eine kleine Stufe bei x 561 / z 324, die es vorher schon gab.
- Bilder: `bilder/2026-12-23-suedost-karte.jpg`, `bilder/2026-12-23-suedost-ansichten.jpg`.

## Offen
- Noch keine Läden, Garagen oder Rennen im neuen Viertel.
- `scripts/strecken/messen.mjs` bricht in `buildCourse` ab (schon vor dieser Änderung).
- Die Schranke an Allee 37 ist angelegt, eine Zugdurchfahrt dort wurde nicht angesehen.

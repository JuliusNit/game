# 2026-12-20/21 – Garagen innen wie ihr Gebäude, Stellplätze, Alte Lagerhalle

## Gewünscht (Julius)
- Jede Garage sieht innen aus wie das Gebäude, in dem sie steht (kein gemeinsamer Einheitsraum).
- Jede Garage hat ihre eigene Einrichtung; man fährt rein und sieht sie im aktuellen Zustand.
- Neue Variante: alte Fabrik-Lagerhalle (die Backstein-Werkhalle, nicht die mit Schornsteinen).
- Stellplätze je nach Kapazität; ein Platz = ein Auto. Plätze erst freischalten (kaufen), dann selbst ausbauen. Platz 1 ist der Platz für die Hebebühne.

## Umgesetzt
- `src/garagenTypen.js` (neu): Garagenarten (start/haus/hof/halle/lager) mit Namen und Preisen, Stellplatz-Preise, Ausbaustufen (Stellplatz → Ausgebaut → Hebebühne), Raum-Koordinaten (`garFrame`, `pickLiftDoor`).
- `src/neuwelt/haeuser.js`: `garRoom` liefert je Garage einen Raum (Innenmaße, Tore, Fenster, Pfeiler, Stellplätze, Kapazität, Bühnenzahl). Erste Werkhalle mit Hof wird „Alte Lagerhalle“ (`fabrik.js`: im Innenraum keine Arbeiter, Requisiten nur außen).
- `src/garage.js` neu: Der Raum wird aus den echten Welt-Kacheln (24 Voxel/m) gebaut, in Raumkoordinaten gedreht; Einrichtung darüber (Möbel suchen freie Wandstücke, Beläge als 24-px/m-Texturen, Licht je Stufe, Stellplatz-Markierungen, weitere Hebebühnen, geparkte Autos, Rolltor passend zum Tor). Puppenhaus-Schnitt per Clipping; ungeschnittener Boden draußen (zweiter Render-Durchgang) statt Himmel. Kachel-Cache für 4 Garagen; beim Heranfahren (< 70 m) werden schon gebaute Welt-Kacheln kopiert (geteilte Geometrie) → Reinfahren ohne Bau-Ruckler (Garage-Teil ~30 ms).
- `src/tuning.js`: `state.garages {gid: {decor, decorOwned, slots}}`, `curGar`, `carGar`; Hilfen `switchGarage`, `carsIn`, `freeSlots`, `parkCar`, `unlockGarages`; Migration alter Spielstände (aktuelles + ein weiteres Auto in die Startgarage, zweiter Platz geschenkt).
- `src/main.js`: Garage kaufen (Tab „Garage“ vor Ort), Plätze freischalten/ausbauen, Autos herholen, Autokauf nur mit freiem Platz, Marker grau „zu verkaufen“ / orange eigene; Debug `__game.gotoGarage(gid)`.
- Geprüft im Browser: alle 5 Arten aus 5 Winkeln (Raster), Kauf von Garage/Platz/Ausbau ohne Unendlich-Geld, Herholen, Migration.

## Zusammenführung mit dem Immobilienmakler (anderer Thread, 2026-12-20)
- Makler bleibt (Büro, drehbare Modelle, Karte). Ein Kauf dort macht die echte Garage zu deiner: Haus mit Garage → `haus1`, „Alte Fabrik“ heißt jetzt „Alte Lagerhalle“ → `lager1`, Modernes Lagerhaus → `halle1` (`immoGid` in main.js). Alte Käufe in `state.homes` werden beim Laden zu Garagen.
- Der feste Innenausbau je Immobilie (`style` in garage.js) ist ersetzt: innen sieht man das echte Gebäude. Garagenpreise = Makler-Preise (Hof-Garage 260.000 €).

## Offen
- ~~Makler-Modell zeigt noch den alten Kasten~~ → erledigt: `garage.modelOf` baut das echte Gebäude grob (8/m), `interior.renderModel` zeichnet es in einem zweiten Durchgang mit 6 Schnittebenen (Dach, Boden, 4 Seiten; die zwei Seiten zur Kamera an der Innenwand). `buildImmoModel` bleibt nur als Ersatz, wenn kein Raum da ist.
- Kauf über einen Immobilienmakler (jetzt nur vor Ort an der Garage).
- Haus-Garagen haben nur 1 Platz (es passt nur ein Auto rein).
- Betreten kostet weiter ~0,5 s durch das Neubauen des Spielerautos (war vorher auch so).

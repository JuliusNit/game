# Autos und Motoren

Serienwerte (recherchiert am 2026-12-08). Das Spiel misst die Fahrleistungen in der echten Fahrphysik nach (`src/perf.js`); pro Auto sind Antriebs-Wirkungsgrad und Luftwiderstand so abgestimmt (`scripts/calibrate.mjs` → `CAL` in `src/cars.js`), dass das Serienauto genau diese Werte schafft. Tuningteile verändern dann die nachgemessenen Werte.

| Auto | Baujahr | Serienmotor | PS | Nm | kg | 0–100 | Spitze | Preis im Spiel |
|---|---|---|---|---|---|---|---|---|
| Ford F-150 (Startauto) | 1976 | Ford 300 Six, 4.9 R6 OHV | 147 | 360 | 1850 | 12,5 s | 160 | 6.000 € |
| Mazda MX-5 NA (Startauto) | 1995 | Mazda B6-ZE, 1.6 R4 DOHC | 115 | 135 | 990 | 8,8 s | 197 | 6.000 € |
| Mercedes 190 E 2.3 | 1987 | Mercedes M102, 2.3 R4 | 136 | 205 | 1180 | 8,9 s* | 212* | ~7.500 € |
| BMW 635 CSi (E24) | 1985 | BMW M30B34, 3.4 R6 | 218 | 310 | 1470 | 8,0 s | 225 | ~11.000 € |
| Nissan 180SX | 1992 | Nissan SR20DET Red Top, 2.0 R4 Turbo | 205 | 274 | 1190 | 7,0 s | 228 | siehe `docs/preisliste.md` (44.000 €) |
| Lancia Delta HF Integrale Evoluzione | 1991 | Lancia Lampredi, 2.0 R4 16V Turbo, quer | 210 | 300 | 1300 | 5,7 s | 220 | siehe `docs/preisliste.md` (47.000 €) |
| Nissan Silvia S14 | 1997 | Nissan SR20DET, 2.0 R4 Turbo | 220 | 275 | 1240 | 6,6 s | 235 | ~21.000 € |
| Shelby GT500 | 1968 | Ford 428 V8 Police Interceptor, 7.0 V8 | 365 | 569 | 1600 | 6,8 s | 212 | siehe `docs/preisliste.md` (53.000 €) |
| Mazda RX-7 FD | 1993 | Mazda 13B-REW, Wankel Biturbo | 255 | 294 | 1280 | 5,5 s* | 250 | ~34.500 € |
| Porsche 911 Turbo S (964) | 1992 | Porsche M30/69 SL, 3.3 Boxer-6 Turbo | 381 | 490 | 1290 | 4,7 s | 290 | siehe `docs/preisliste.md` (200.000 €) |
| Chevrolet Corvette Z06 (C5) | 2002 | GM LS6, 5.7 V8 OHV | 411 | 542 | 1414 | 4,2 s | 275 | siehe `docs/preisliste.md` (200.000 €) |
| Nissan Skyline GT-R R34 | 1999 | Nissan RB26DETT, 2.6 R6 Biturbo | 280 | 392 | 1560 | 4,9 s | 265* | ~40.000 € |
| Audi Sport Quattro | 1984 | Audi 2.1 20V Turbo, 2.1 R5 Turbo | 306 | 350 | 1298 | 4,9 s | 250 | siehe `docs/preisliste.md` (103.000 €) |
| Honda NSX NA1 | 1991 | Honda C30A, 3.0 V6 VTEC | 280 | 284 | 1370 | 5,6 s | 270 | ~43.000 € |
| Subaru Impreza 22B STi | 1998 | Subaru EJ22G, 2.2 Boxer-4 Turbo | 280 | 363 | 1270 | 4,7 s | 248 | siehe `docs/preisliste.md` (97.000 €) |
| Toyota Supra Turbo A80 | 1997 | Toyota 2JZ-GTE, 3.0 R6 Biturbo | 330 | 440 | 1570 | 4,7 s* | 275* | ~57.500 € |

`*` = für die Dramaturgie leicht angepasst: 190 E etwas flotter (echt 9,5 s / 205 km/h), damit er über dem Startauto liegt; RX-7 etwas langsamer (echt 5,3 s), R34 ohne japanische Abregelung (echt 250/180 km/h), Supra als Endgegner etwas schneller (echt 5,1 s / 250 abgeregelt). JDM-Werte bei Silvia, RX-7, NSX, R34 (Japan-Versionen).

Autohaus-Reihenfolge und Preis kommen aus der Gesamtwertung (`rating` in `src/perf.js`: 30 % Leistung, 25 % Spitze, 30 % Beschleunigung, 15 % Leichtigkeit). Preis = 1.000 € × 1,075^(Wertung − 20).

## Startautos: „unterschiedlich verteilt gleich gut“
- **Ford F-150:** mehr PS und viel mehr Drehmoment, +50 % Lohn bei Lieferungen (Ladefläche), sehr robust (schiebt Polizeiautos weg, Festnahme dauert länger).
- **Mazda MX-5:** schneller, bessere Beschleunigung, leicht, mehr Grip und besser zum Driften.

## Swap-Motoren und Lader
- GM LS3 6.2 V8: 436 PS, 575 Nm. Dazu 2JZ-GTE und RB26DETT als Swap für jedes Auto.
- Garrett GT28 (klein), Garrett GT35 (groß), Roots-Kompressor (schaut aus der Haube).
- Preise der Leistungsteile richten sich nach dem PS-Gewinn am jeweiligen Auto (`partPrice` in `src/tuning.js`).

## Modelle
Alle Autos, Motoren und Teile sind eigene Voxel-Modelle in 16 Voxel pro Meter (Karosserie-Profile in `src/carModel.js`, Motoren und Teile in `src/partsModel.js`). Das Sketchfab-Modell der Supra (Fenrate) hat keine freie Lizenz und ist nur über Patreon herunterladbar, darum wurde nichts übernommen; die Autos sind nach Vorbild selbst gebaut. Echte Farben der Motoren: z. B. rote Ventildeckel beim RB26, Ford-Blau beim 289 und 300 Six, oranger Block beim LS3, schwarz-silber beim 2JZ-GTE, Gebläserad beim 964-Boxer.

## Quellen
- Lancia Delta HF Integrale Evoluzione: https://www.ultimatespecs.com/car-specs/Lancia/132834/Lancia-Delta-Integrale-Evoluzione.html, https://zeperfs.com/en/fiche1324-lancia-delta-hf-integrale-evo-1.htm und https://supercarnostalgia.com/blog/lancia-delta-hf-integrale-evoluzione (210 PS, 300–304 Nm, 1300 kg, 5,7 s, 220 km/h, Radstand 2,48 m). Lage des Turbos (vorn am quer eingebauten Motor) ist nicht durch eine Quelle belegt.
- Corvette Z06 (C5): https://www.auto-data.net/en/chevrolet-corvette-coupe-c5-5.7-i-v8-16v-z06-411hp-14528 und https://www.corvsport.com/2002-corvette-specifications/ (405 SAE-PS = 411 PS, 400 lb-ft, 1414 kg, 171 mph; 0–100 km/h aus 0–60 mph in 3,8–4,1 s geschätzt)
- Impreza 22B STi: https://www.goo-net-exchange.com/catalog/SUBARU__IMPREZA/4501993, https://www.sti.jp/en/roadcars/1998/impreza-22b.html und https://www.carsales.com.au/research/subaru/impreza/1998/wrx-22b-sti/ (280 PS, 363 Nm, 1270 kg, 4365 × 1770 × 1390 mm, 235/40 R17). 0–100: Quellen 4,2–4,7 s, genommen 4,7 s. Spitze: 248–252 km/h, genommen 248. Allrad wie beim R34 nur über Grip und Traktion, keine eigene Allradphysik. Die rote Ansaugbrücke im Motormodell ist nicht durch eine Quelle belegt.
- Supra A80: https://www.auto-data.net/en/toyota-supra-iv-a80-3.0i-24v-t-turbo-330hp-3454
- 200SX/Silvia S14: https://www.auto-data.net/en/nissan-200-sx-s14-2.0-i-16v-turbo-200hp-380
- F-150 4.9: https://auto-data.net/en/ford-f-series-f-150-ix-regular-cab-4.9-145hp-39672
- RX-7 FD: https://www.auto-data.net/en/mazda-rx-7-iii-fd-wankel-twin-turbo-239hp-11127
- 911 Turbo S (964): bekannte Werksangaben (381 PS, 490 Nm, 1290 kg, 4,7 s, 290 km/h)
- 635 CSi: https://www.auto-data.net/en/bmw-6-series-e24-635csi-218hp-9856
- 190 E 2.3: https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/mercedes-benz/190/1generation/253143/
- MX-5 NA 1.6: https://www.auto-data.net/en/mazda-mx-5-i-na-1.6-115hp-11261
- Shelby GT500 (1968): 360 hp und 420 lb-ft (365 PS, 569 Nm), 3.521 lb und 132 mph, 0–60 mph 6,5 s, daraus 6,8 s für 0–100 km/h. Quellen streuen (Gewicht 1.470–1.715 kg): https://www.supercars.net/blog/1968-shelby-gt500-fastback, https://www.encycarpedia.com/ford/68-shelby-cobra-gt500-fastback, https://www.conceptcarz.com/s1597/ford-mustang-gt500.aspx
- Motorgewicht FE 428 (rund 625 lb): https://mustangforums.com/forum/classic-mustangs-tech/634962-289-vs-429-460-weight-2.html
- NSX: https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/honda/nsx/1generation/324010
- R34: https://en.wikipedia.com/wiki/BNR34
- Sport Quattro: https://de.wikipedia.org/wiki/Audi_quattro , https://www.supercars.net/blog/1984-audi-sport-quattro/ , https://www.ultimatespecs.com/car-specs/Audi/222/Audi-Quattro-Sport.html

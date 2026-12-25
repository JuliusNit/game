# Objekte nach Auflösung – und was im echten Leben variiert

Stand: 2026-12-09 (Spielerautos 24, Motorteile 32, Felgen 48 Voxel/m).

## Regel (fest, steht auch in `CLAUDE.md`)

- **Alle Gegenstände haben die Auflösung des Spielerautos: 16 Voxel pro Meter (0,0625 m).**
- **Große Flächen** (Wände, Boden, Straßen, Fassaden) bekommen **Pixel-Texturen in genau dieser Auflösung**: 1 Pixel = 0,0625 m, also 16 Pixel pro Meter.
- **Gröber nur als Detailstufe (LOD) in der Ferne**, nie in Kameranähe.
- **Spielerautos feiner (Julius, 2026-12-09):** Karosserie samt allem, was an ihr hängt oder in Wagenfarbe ist (Bodykit, Schweller, Kotflügel, Flügel, Hauben): **24 Voxel/m** (0,0417 m, `VS` in `src/carModel.js`). Eigenständige Bauteile (Motor, Turbo, Kompressor, Ansaugung, Auspuff, Nitro, Fahrwerk, Getriebe; `src/partsModel.js`): **32 Voxel/m** (0,03125 m). Grund: Zwischen 24er Karosserie und 32er Teilen sieht man keinen Bruch (getrennte Teile mit eigenen Farben); Teile in Wagenfarbe bleiben bei 24, sonst sähe man an der Karosserie zwei Stufengrößen.
- **Räder/Felgen der Spielerautos (2026-12-08): 48 Voxel/m** (0,0208 m), sonst keine Speichen möglich.
- Was noch abweicht, steht unten unter „Abweichungen“ und wird beim Angleichen abgehakt.

## Abweichungen (noch nicht nach Regel)

| Was | Datei | Ist | Soll | Notiz |
|---|---|---|---|---|
| NSX: Lampen in den Klappscheinwerfern (Tuning-Teil) | `src/nsxForm.js` | **32 Voxel/m** | 24 bzw. 32 | Julius, 2026-12-24: beim NSX alles 24 außer Tuning-Teilen, Lampen 32; Leuchten, Fugen, Klappdeckel usw. sind 24 (`vox24`) |
| RX-7: Lampen in den Klappscheinwerfern (Tuning-Teil) | `src/rx7Form.js` | **32 Voxel/m** | 24 bzw. 32 | wie NSX; Leuchten, Einlässe, Fugen und Klappdeckel sind 24. Gegner in grober Stufe (16/m) haben die Deckel nur als Fuge, ohne Klappen |
| MX-5: Lampen in den Klappscheinwerfern, Antenne | `src/mx5Form.js` | Lampen **32**, Antenne **48 Voxel/m** | 24 bzw. 32 | wie RX-7; alles andere an der Karosserie ist 24 |
| R34: Karosserie samt Leuchten, Grill, Kennzeichen, Flügel, Fugen | `src/r34Form.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: alles 24 außer Tuningteile (und Räder) |
| S14: Karosserie samt Leuchten, Grill, Kennzeichen, Fugen | `src/s14Form.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: Tuningteile 32, alles andere 24 |
| E24: Karosserie samt Leuchten, Grill, Kennzeichen, Fugen | `src/e24Form.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: Tuningteile 32, Räder 48 |
| F-150: Karosserie samt Leuchten, Grill, Heckklappe, Ladefläche, Fugen | `src/f150Form.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: Tuningteile 32, Räder 48 |
| Delta Integrale: Karosserie samt Leuchten, Grill, Haubenschlitzen, Fugen, Dachspoiler | `src/deltaForm.js` | 24 Voxel/m | 24 | Tuningteile 32, Räder 48 |
| 180SX: Karosserie samt Leuchten, Kühleröffnung, Fugen, Spoiler | `src/sx180Form.js` | 24 Voxel/m | 24 | Lampen in den Klappscheinwerfern 32, Antenne und Räder 48 |
| Audi Sport Quattro: Karosserie samt Leuchten, Grill, Ringen, Kennzeichen, Spoiler, Fugen | `src/quattroForm.js` | 24 Voxel/m | 24 | nur Tuningteile 32, Räder 48 |
| Impreza 22B: Karosserie samt Leuchten, Kühlergrill, Haubenhutze, Fugen, Flügel | `src/imprezaForm.js` | 24 Voxel/m | 24 | Motor 32, Räder 48 |
| Corvette C5: Karosserie samt Leuchten, Gittern, Klappscheinwerfer-Gehäuse, Fugen | `src/c5Form.js` | 24 Voxel/m | 24 | wie RX-7: nur die Lampen in den Klappscheinwerfern 32, Räder 48 |
| Shelby GT500: Karosserie samt Leuchten, Grill, Lufteinlässen, Fugen | `src/gt500Form.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: Tuningteile 32, Räder und dünne Rohre 48 |
| Supra: Karosserie samt Leuchten, Kühler, Kennzeichen, Emblemen, Fugen | `src/supraForm.js` | 24 Voxel/m | 24 | Julius, 2026-12-24: nur Tuningteile sind feiner |
| Kulisse des Startbildschirms (Straße, Laternen, Hochbahn, Skyline) | `src/titel.js` | einfache Quader, Fassaden als Fenster-Textur ca. 0,75 m/px | 24 Voxel/m bzw. 16 px/m | nur Titelbild; Autos und Zug sind die echten Modelle aus dem Spiel. Kulisse liegt meist 25–170 m weg (Detailstufe), Straße/Laternen vorn sind noch grob |
| Dünne Auspuffrohre (Hochrohre, Straight Pipe; Zoomies bleiben 32) | `src/carModel.js`, `src/partsModel.js` | **48 Voxel/m** | 32 (Teile) | bewusst feiner (2026-12-18): bei 32/m ist ein hohles Rohr mindestens 9 cm dick, Julius wollte sie dünner; 3 × 3 Voxel in 48/m = Ø 6 cm mit Loch |
| Garage: Boden- und Wandbeläge | `src/garage.js` (`pixelTex`) | **24 px/m** | 16 px/m (Pixel-Textur) | bewusst wie die Garagen-Voxel 24/m, damit Belag und Gebäude-Voxel gleich fein sind (2026-12-21) |
| ~~Garage: Raum + Einrichtung, Rolltor, Hebebühne~~ | `src/garage.js`, `src/lift.js` | ~~0,125 m~~ → ~~0,0625 m~~ → **24 Voxel/m** | 24 Voxel/m | erledigt 2026-12-20 (Julius: so fein wie das Auto; Möbel in echten Metermaßen) |
| Garagen-Objekte (172 Designs/Größen, frei aufstellbar), 5 Hebebühnen | `src/garagenModelle.js`, `src/garagenDesigns.js`, `src/lift.js` | **24 Voxel/m** | 24 Voxel/m | neu 2026-12-23, ohne Abweichung |
| ~~Welt-Texturen (Atlas)~~ | `src/textures.js` | ~~8 px pro Block~~ → **16 px pro Block** | 16 px pro Block | erledigt 2026-12-08 (alle Kacheln + Fassaden-Overlays neu, Wasser ebenfalls 16 px) |
| ~~Fassadendetails, Straßenmarkierungen~~ | `src/props.js`, `src/roadmarks.js`, `src/landmarks.js` | – | 0,0625 m | neu 2026-12-08 direkt in 0,0625 m (Gesimse, Balkone, Markisen, Vordächer, Tanks, Schilder, Statue, Brunnen, Uhr) |
| Welt-Gitter (Gelände, Gebäude, Straßen) | `src/world.js` | 1-m-Blöcke | Fläche mit 16-px-Textur, Details als 0,0625-m-Modelle | Gitter bleibt 1 m für Kollision/Performance, Regel wird über Textur + feine Deko erfüllt |
| Drag-Strecke: Tribünen, Leitwände, Start-/Zielbrücke; Bahn-Viadukt (Platte, Pfeiler) | `src/dragstrip.js`, `src/world.js` | 1-m-Blöcke mit 16-px-Textur | Stufen/Geländer/Träger als 0,0625-m-Modelle | neu 2026-12-08; Zuschauer, Sitze, Startampel, Boxen, Flutlicht, Paletten, Brunnen, Café-Tische schon in 0,0625 m |
| ~~Verkehr + Polizei~~ | `src/traffic.js`, `src/main.js` | ~~0,125 m~~ → **0,0625 m nah** | 0,0625 m | erledigt 2026-12-08: 6 nächste Verkehrsautos bis 40 m und Polizei in 0,0625 m, weiter weg 0,125 m (LOD) |
| ~~Laternen, Bänke, Mülleimer, Hydranten, Büsche, Blumen, Klimageräte, Dachlüfter, Bäume nah~~ | `src/props.js` | ~~0,125 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08; Bäume: bis 18 m 0,0625, bis 35 m 0,125, dann 0,25/0,5 m (LOD) |
| ~~Geländer, Leitplanken, Kaigeländer~~ | `src/barriers.js` | ~~0,125 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08 (runde Handläufe, gedrechselte Docken, New-Jersey-Profil, W-Profil) |
| ~~Schilderbrücken Highway~~ | `src/landmarks.js` | ~~0,125 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08 (Fachwerk, 3D-Schrift AUSFAHRT) |
| ~~Ampeln, Bahn, Zug, Kakteen, Schranken, Fußgänger~~ | `src/worldfx.js` | ~~0,125 / 0,25 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08; Ampel-Lampen selbst sind noch einfache Leuchtkästen |
| ~~Läden, Bank, Autohaus, Waffenladen, Möbelhaus innen~~ | `src/interiorRoom.js` | ~~Raum 0,25 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08 (Raum, Einrichtung, Personal) |
| ~~Spielfigur zu Fuß, Fußgänger, Verkäufer~~ | `src/interiorRoom.js` (`buildPerson`) | ~~0,125 m~~ → ~~0,0625 m~~ → **24 Voxel/m (0,0417 m)** | 24 Voxel/m | erledigt 2026-12-08, auf 24/m 2026-12-20 (Julius) |
| ~~Eigene Spielfigur mit Kleidung, Umkleide~~ | `src/charakter.js`, `src/charakterEditor.js` | **24 Voxel/m (0,0417 m)** | 24 Voxel/m | neu 2026-12-23 |
| ~~Läden außen: Schild (1-m-Leuchtblock), Schaufenster~~ | `src/buildings.js`, `src/props.js` | ~~1 m~~ → **0,0625 m** | 0,0625 m | erledigt 2026-12-08: 3D-Schild mit Leuchtbuchstaben, Pfosten, Sockel, Türgriffe |
| Hängebrücke: Seile, Hänger, Träger, Pfeilerköpfe | `src/landmarks.js` | glatte Kästen (keine Voxel) | Voxel 0,0625 m | offen: als Voxel-Modelle mit Nieten/Fachwerk bauen |
| Ampel-Lampen | `src/worldfx.js` | glatte Leuchtkästen 0,28 m | Voxel 0,0625 m | offen (schalten Farbe, daher eigene Meshes) |
| Lkw, Tanklaster | `src/trucks.js` | 0,0625 m | 0,0625 m | schon richtig |
| Verkehr nah + Polizei | `src/traffic.js`, `src/main.js` | 0,0625 m | 24 Voxel/m wie Spielerauto? | offen: bleibt vorerst 16 (Bauzeit 24er Auto ~0,2 s würde beim Nachladen ruckeln) |
| Szene-Autos (KI-Crews) | `src/szene.js` | 0,0625 m (16/m) | wie Verkehr nah | 2026-12-21: von Spieler-Feinheit auf 16/m gesenkt (Speicher ~9 → ~5 MB je Auto), Bodenfreiheit 3–6 cm |
| ~~Teile im Laden-Hologramm~~ | `src/holo.js` | ~~eigene 0,0625-m-Modelle~~ | wie am Auto | erledigt 2026-12-09: Karosserie-Teile aus dem Auto ausgeschnitten (24), Felgen/Haube = Kopie vom Auto; Endrohre, Nitro, Federbeine am Auto jetzt 32 |
| ~~Licht-Hologramm (Scheinwerfer, Neon-Leiste, Sprühdose)~~ | `src/holo.js` | ~~0,0625 m~~ | wie am Auto | erledigt 2026-12-10: Scheinwerfer = vordere Ecke aus dem Auto ausgeschnitten (24), Neon-Leiste 24, Sprühdose 32 |
| ~~Nitro-Flaschen, Federbeine, Getriebe~~ | `src/partsModel.js` | 32 Voxel/m | gleiches Modell am Auto und im Hologramm | erledigt 2026-12-10: `nitroBottleMesh`, `strutMesh`, `gearboxMesh` für beide |
| ~~Unterboden (Ölwanne, Getriebe, Kardanwelle, Tank)~~ | `src/carModel.js` | ~~24 Voxel/m~~ | 32 Voxel/m | erledigt 2026-12-10 (Fein-Raster `fineU`) |

Die Tabellen weiter unten sind die ursprüngliche Bestandsaufnahme (was im echten Leben variiert).

Spalte „Variiert im echten Leben“: Was sich in der Wirklichkeit von Exemplar zu Exemplar unterscheidet und sich daher als zufällige Variante (Seed) anbietet.

## Grob (1 m) – Welt-Gitter in `src/world.js`

| Objekt | Variiert im echten Leben | Vorschlag |
|---|---|---|
| **Brückengeländer** (rot, `B.RAIL`) | Stahlrohr-Geländer mit Pfosten, Steinbrüstung, Beton mit Lochmuster, Gitterstäbe, Farbe (grün, grau, rot), Lampen auf den Pfosten | als feines Modell (0,125 m) per Instancing, 3–4 Varianten |
| **Brückenkörper** (`B.BRIDGE`) | Bogenbrücke, Balkenbrücke, Stahlfachwerk, Holz, Pfeiler im Wasser, Gehweg abgesetzt | Pfeiler + Bogen als Mittel-Modell |
| **Leitplanken** (`B.GUARD`) | Stahlschutzplanke mit Pfosten, Betonleitwand (New-Jersey-Profil), Seilsysteme, Reflektoren | feines Modell, Pfosten alle 2 m |
| **Bordsteine / Gehweg** | Höhe, abgesenkt an Einfahrten, Granit vs. Beton, Plattenmuster, Pflaster | Textur reicht fast; Absenkung als 0,25-m-Stufe |
| **Gelände** (Gras, Erde, Wüste, Berg) | Böschungen, Steine, Erosion, Grasbüschel, Pfützen, Trampelpfade | 1 m lassen, feine Deko obendrauf streuen (Steine, Büschel) |
| **Fluss / Ufer** | Ufermauer, Steinschüttung, Schilf, Treppen zum Wasser, Stege | Ufer-Deko fein, Schilf als Instanz |
| **Gebäude** (Wände, Dächer) | Fensterformen, Balkone, Sims, Regenrinnen, Dachformen (Flach, Sattel, Walm), Fassadenfarbe, Graffiti | Grundkörper 1 m, Fassadendetails fein |
| **Straße / Highway / Auffahrten** | Schlaglöcher, Flicken, Gullydeckel, Markierungsarten, Kopfsteinpflaster in Altstadt | Gullys/Flicken als feine Decals |
| **Bahnstrecke** (`B.RAIL`, Schotter) | Schwellen Holz/Beton, Oberleitungsmasten, Signale, Bahnübergang mit Schranke | Schwellen + Masten fein |
| **Serpentinen-Mauern / Berg-Felsen** | Natursteinmauer, Felsüberhänge, Fangnetze, Felsbrocken | Felsbrocken als Mittel-Instanzen |
| **Driftplatz (Wüste)** | Reifenstapel, Pylonen, Zaun, Container | feine Props |

## Garage in `src/garage.js` (jetzt 24 Voxel/m)

Innenausbau je Immobilie (Haus, Fabrik, Lagerhaus: Wände, Fenster, Türen, Lichtband) in `src/immobilien.js`, ebenfalls 24 Voxel/m. Der Immobilienmakler (`src/makler.js`) ist in 24 Voxel/m gebaut; das Modell auf dem Tisch ist derselbe Ausbau im Maßstab 1:9 (ein Modell-Voxel = 4,2 cm der echten Immobilie).

| Objekt | Variiert im echten Leben | Vorschlag |
|---|---|---|
| **Werkbank** | Holz/Metall, Schraubstock, Schubladen, Unordnung | 0,125 m, Stufe je Werkzeuglevel |
| **Lochwand mit Werkzeug** | Schraubenschlüssel-Sätze, Hämmer, Zangen, Anordnung | einzelne Werkzeuge fein |
| **Werkzeugwagen** | Farbe (rot, blau, schwarz), Anzahl Schubladen, offen/zu | fein |
| **Hebebühne** | 2-Säulen, 4-Säulen, Scherenbühne, Grube | fein |
| **Rolltor** | Lamellen, Sektionaltor, Fenster im Tor, Farbe | 0,25 m reicht |
| **Boden / Wände** | Ölflecken, Epoxid, Fliesen, Backstein, Reifenstapel, Regale | Ölflecken als Textur, Regale fein |
| **Poster** | Motive, Größe, Rahmen | ok so |
| **Licht** | Neonröhren, Hallenstrahler, LED-Leisten | fein |

## Mittel (0,25 m)

| Objekt | Datei | Variiert im echten Leben |
|---|---|---|
| Läden / Bank innen (jetzt 0,0625 m) | `src/interiorRoom.js` | Regale, Theken, Kassen, Kühlschränke, Böden |
| Bäume (mittlere Entfernung, LOD) | `src/props.js` | Art, Größe, Kronenform, Jahreszeit |
| Einzelne Effekte | `src/worldfx.js` | – |

## Fein (0,125 m / 0,0625 m) – schon gut

| Objekt | Datei | Variiert im echten Leben |
|---|---|---|
| Spielerauto (0,0625 m), 16 echte Modelle | `src/carModel.js` | Felgen, Spoiler, Lack, Scheinwerfer, Kühlergrill, Motorhaube offen |
| Motoren + Tuningteile (0,0625 m) | `src/partsModel.js` | 12 Motoren, Turbos, Kompressor, Auspuff, Getriebe – von Anfang an in 16 Voxel/m |
| Verkehr / Polizei (0,125 m) | `src/carModel.js` | Modell, Farbe, Zustand (Dellen, Dreck) |
| Café-Platz: Tische, Café, sitzende Gäste (24 Voxel/m) | `src/neuwelt/cafeplatz.js`, `cafegaeste.js` | Schirmfarben, Kleidung |
| Fußgängerzone: Bänke, Brunnen, Stände, Café (24 Voxel/m) | `src/neuwelt/fussgaengerzone.js` | Schirm- und Markisenfarben, Blumen |
| Laternen | `src/props.js` | Mast-Form, Ein-/Zweiarmig, Lampenkopf |
| Ampeln | `src/worldfx.js` | Mit/ohne Fußgängerampel, Ausleger über der Straße |
| Bäume nah, Büsche, Blumen | `src/props.js` | Art, Größe, Blütenfarbe |
| Bänke, Mülleimer, Hydranten | `src/props.js` | Farbe, Material, Form |
| Klimaanlagen, Dachlüfter | `src/props.js` | Größe, Anzahl |
| Fußgänger | `src/interior.js` / Welt | Kleidung, Größe, Haare |

## Reihenfolge, wenn man angleichen will

_Erledigt am 2026-12-07: Punkt 1 (Geländer, Leitplanken → `src/barriers.js`) und Punkt 2 (Garage → `src/garage.js`)._

1. **Brückengeländer + Leitplanken** – fallen am stärksten auf (direkt neben der Straße, auf Kamerahöhe).
2. **Garage-Einrichtung** auf 0,125 m – Kamera ist dort nah dran.
3. **Fassadendetails** (Fenster, Simse, Rinnen) als feine Instanzen.
4. **Gelände-Deko** (Steine, Grasbüschel, Schilf) streuen statt Gelände selbst feiner zu machen – das 1-m-Gitter bleibt für Kollision und Performance.

# Objekte nach Auflösung – und was im echten Leben variiert

Stand: 2026-12-07. Grundlage ist der Code (Voxelgrößen in Klammern).
**Grob** = 1 m (Welt) oder 0,5 m (Garage). **Mittel** = 0,25 m. **Fein** = 0,125 m oder 0,0625 m.
Wie im Screenshot: Das rote Brückengeländer ist ein Block von 1 m × 1 m, die Ampel daneben ist fein (0,125 m) – der Unterschied fällt sofort auf.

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

## Grob (0,5 m) – Garage in `src/garage.js`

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
| Läden / Bank innen | `src/interior.js` | Regale, Theken, Kassen, Kühlschränke, Böden |
| Bäume (mittlere Entfernung, LOD) | `src/props.js` | Art, Größe, Kronenform, Jahreszeit |
| Einzelne Effekte | `src/worldfx.js` | – |

## Fein (0,125 m / 0,0625 m) – schon gut

| Objekt | Datei | Variiert im echten Leben |
|---|---|---|
| Spielerauto (0,0625 m), 5 Modelle | `src/carModel.js` | Felgen, Spoiler, Lack, Scheinwerfer, Kühlergrill |
| Verkehr / Polizei (0,125 m) | `src/carModel.js` | Modell, Farbe, Zustand (Dellen, Dreck) |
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

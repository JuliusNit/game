# Voxel Drift City

Prototyp eines Handy-Autospiels: Voxel-Stadt, Driften, Tuning, Garage, Jobs und Polizei.
Läuft im Browser (Three.js), auf dem Handy quer halten.

## Starten

```bash
npm install
npm run dev          # Entwicklungsserver (auch im WLAN erreichbar, Adresse steht im Terminal)
npm run build        # Build nach dist/ (wird per GitHub Actions auf GitHub Pages veröffentlicht)
npm run build:single # eine einzige HTML-Datei nach dist-single/
```

## Steuerung

- **Handy:** links GAS, HANDBREMSE (zum Driften) und BREMSE/R (bremsen, im Stand rückwärts). Rechts das Lenkrad: Daumen im Kreis bewegen, um es zu drehen. Loslassen = Lenkrad dreht von selbst zurück (im Drift Richtung Gegenlenken).
- **Hupe:** Mitte des Lenkrads antippen (PC: H).
- **Navi:** Minikarte antippen, dann auf der großen Karte ein Ziel antippen. Eine Pixel-Linie zeigt die kürzeste Route. Durch den Kreis fahren = angekommen bzw. Auftrag erledigt.
- **PC:** W/S Gas/Bremse, A/D lenken, Leertaste Handbremse, H Hupe, R zurücksetzen, N Tag/Nacht, Enter losfahren.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/voxel.js` | Voxel-Mesher (Flächen-Culling, Ambient Occlusion, Farbrauschen) |
| `src/world.js` | Prozedurale Welt (640 × 640 m): Stadtraster, Highway, Wüste, Berg mit Serpentinen, Fluss, Bahn, Läden |
| `src/worldfx.js` | Gleise, Zug, Bahnübergang, Ampeln, Fußgänger, Kakteen |
| `src/nav.js` | Navi: kürzeste Route über das Straßennetz (A*) |
| `src/traffic.js` | Stadtverkehr (hält an Ampeln) und Highway-Verkehr |
| `src/interior.js` | Innenräume (Bank, Tuning-Shop, Möbelhaus, Autohaus) |
| `src/props.js` | Feine Deko: Laternen, Bäume, Büsche, Bänke |
| `src/carModel.js` | Autos aus Form-Profilen, 0,0625-m-Voxel (Spieler) bzw. 0,125 m (Verkehr), 5 Modelle + Verkehrsmodelle |
| `src/car.js` | Fahrphysik (Einspurmodell, Schräglauf, Traktionskreis, Getriebe, Turbo) |
| `src/tuning.js` | Autos (Autohaus), Teile, Felgen, Lacke, Garagen-Einrichtung, Spielstand (localStorage) |
| `src/garage.js` | Garage mit fester Kamera |
| `src/controls.js` | Touch-Lenkrad und Tasten |
| `src/audio.js` | Synthetische Sounds (Motor, Schalten, Hupe, Zug, Reifen, Turbo, Sirene) |
| `src/main.js` | Spielablauf, HUD, Jobs, Polizei, Minikarte |

Doku: [Kernidee](docs/kernidee.md) · [Sessions](docs/sessions/)

## Änderungen

Neueste oben. Jede Session trägt hier ein, was sich geändert hat (Details in [docs/sessions/](docs/sessions/)).

### 2026-12-07 – Große Welt, Autohaus, Tuning-Shop, feinere Autos, Sounds
- Welt 640 × 640 m statt 256 × 256 m. Stadt in der Mitte mit vierspurigen Hauptachsen und Außenring, Zebrastreifen.
- Highway-Ring um die Stadt (vierspurig, Leitplanken, Damm) mit Zubringern und geschwungenen Auffahrten.
- Wüste im Westen mit Dünen, Tafelbergen, Kakteen und großem Driftplatz. Berg im Osten mit Wald, Serpentinen hinauf zum Gipfelplateau und kurviger Abfahrt zurück zum Highway.
- Bahnstrecke im Norden mit Gleisen, Zug, Bahnhof und Bahnübergang mit Schranken und Zughorn.
- Ampeln an allen Kreuzungen (Stadtverkehr hält bei Rot), 30 Stadtautos + 14 auf dem Highway, Fußgänger auf den Gehwegen (weichen aus).
- Navi: Ziel auf der großen Karte antippen, verpixelte Route auf Karte und Straße. Aufträge sind beim Durchfahren des Zielkreises erledigt.
- Tuning-Teile, Felgen und Lack gibt es nur noch im Tuning-Shop (antippen = Vorschau auf der Bühne, kaufen = einbauen). In der Garage baut man nur Gekauftes ein und rüstet die Garage auf.
- Autohaus mit 5 Modellen (Kompakt, Pickup, Coupé, V8, Supersportler), jedes mit eigenen Werten. Mehrere Autos besitzen und in der Garage wechseln.
- Autos doppelt so fein (16 Voxel pro Meter): Türfugen, Griffe, Spiegel, Scheinwerfer je Modell, Kennzeichen, Auspuffrohre, Felgen-Designs mit Bremsscheibe und Bremssattel.
- Neue Unterbodenbeleuchtung: weicher Lichtschein, LED-Leisten, echtes Licht.
- Ab jetzt landet alles auf `main` (Regel in CLAUDE.md).
- Sound: Hupe (Lenkradmitte / H), neuer Motorklang mit Obertönen und V8-Blubbern, Schaltgeräusche mit Zündunterbrechung, Abblasventil, Zughorn, hupender Verkehr.

### 2026-12-07 – Drift-Update
- Reifenkurve, Arcade-Drift-Steuerung, Reifenqualm, durchgehende Spuren, Fehlzündungen, Drift-Anzeige.

### 2026-12-07 – Läden und feine Details
- Gebäude, Laternen und Pflanzen in Auto-Auflösung (0,125 m), Minikarte zum Vergrößern, echte Läden zum Hineingehen, Fluss fließt, Rückwärts-Bug an der Bank behoben. Unendlich Geld (Testmodus) und höhere Kamera.

### 2026-12-07 – Grafik-Update
- Detailliertere Autos, Pixel-Knöpfe, Kamera höher und schräger, Himmel, Wolken, Schatten, Handy-Layout auch am PC testbar.

### 2026-12-07 – Prototyp
- Erste spielbare Version: Voxel-Stadt, Fahrphysik mit Driften, Tuning, Garage, Jobs, Polizei.

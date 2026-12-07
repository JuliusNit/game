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
- **PC:** W/S Gas/Bremse, A/D lenken, Leertaste Handbremse, R zurücksetzen, N Tag/Nacht, Enter losfahren.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/voxel.js` | Voxel-Mesher (Flächen-Culling, Ambient Occlusion, Farbrauschen) |
| `src/world.js` | Prozedurale Welt: Straßenraster, Häuser, Hügel, Fluss, Brücken, Läden |
| `src/carModel.js` | Auto aus 0,25-m-Voxeln, Optik je nach Tuning |
| `src/car.js` | Fahrphysik (Einspurmodell, Schräglauf, Traktionskreis, Getriebe, Turbo) |
| `src/tuning.js` | Teile, Lacke, Garagen-Einrichtung, Spielstand (localStorage) |
| `src/garage.js` | Garage mit fester Kamera |
| `src/controls.js` | Touch-Lenkrad und Tasten |
| `src/audio.js` | Synthetische Sounds (Motor, Reifen, Turbo, Sirene) |
| `src/main.js` | Spielablauf, HUD, Jobs, Polizei, Minikarte |

Doku: [Kernidee](docs/kernidee.md) · [Sessions](docs/sessions/)

# 2026-12-09 – Polizei nach Sternen

## Gewünscht (Julius, 2026-12-08)
Je nach Sternen andere Gegner: 1 normale Polizei, 2 dicke Polizeiautos, 3 Hubschrauber, 4 SWAT, 5 Militär (Panzer, Militär-LKW mit Kanonen, die schießen). Polizisten/Soldaten sind Figuren, steigen aus, wenn sie dich eingekesselt haben, und schießen. Tod = Neustart in der Garage, Bargeld (nicht Bank) weg, Auto direkt wieder da. Reihenfolge 3 = Hubschrauber, 4 = SWAT von Julius bestätigt.

## Umgesetzt
- `src/military.js` (neu, 16 Voxel/m): Kampfpanzer (Ketten mit Laufrädern, Wanne mit Glacis, Turm mit Kuppel/MG, Kanone mit Rauchabsauger), 6×6-Militär-LKW (Plane auf Spriegeln, MG-Ring mit drehbarem MG und Schütze), Polizei-Hubschrauber (Kanzel, Ausleger, Kufen, Haupt- und Heckrotor, Suchscheinwerfer-Kegel), Aussehen der Einsatzkräfte.
- `carModel.js`: Option `swat` (schwarze Lackierung). `physics.js`: Fahrzeugmaße je Auto (`car.hl/hw`).
- `main.js` Polizei-Abschnitt neu: Einheiten je Stufe (SQUAD), Navigation über das Straßennetz (Nav-A*), Anhalten statt Rammen, Besatzung steigt nach 0,7 s Einkesseln aus (ab 2 Sternen), schießt mit Trefferchance nach Abstand/Tempo, läuft um Autos herum und steigt wieder ein, wenn du wegfährst. Hubschrauber (Deckung von oben schützt), Panzergranaten (Explosion ohne Dauerfeuer), MG-Feuerstöße. Spieler-Schüsse treffen Einsatzkräfte und Hubschrauber, Panzerfaust zerstört Panzer/LKW. Eskalation alle 45 s. Tod in der Jagd → Garage, Bargeld weg (verzögert ans Frame-Ende, damit keine Liste mitten im Durchlauf geleert wird).
- Fehler behoben: Sterne stiegen, wenn die Polizei dich rammte; Einsatzwagen fuhren im Stand rückwärts (Bremse = Rückwärtsgang); Polizisten standen in Autos.
- Geprüft im Browser: 2-Sterne-Jagd (einkesseln, aussteigen, schießen, Tod → Garage, Geld 0), 5-Sterne-Jagd (alle Einheiten, Panzer schießt, Hubschrauber kreist, MG-Schütze, SWAT mit Gewehren), keine Konsolenfehler.

## Offen
- Hubschrauber-Rotor-Sound ist nur ein synthetisches Wummern.
- Polizisten haben keine eigene Ausweich-Logik gegen Verkehr (bleiben stehen, wenn ein Auto im Weg ist).
- Weitere Gameplay-Teile: Baustellen-Aufträge mit Baumarkt, Menschen in Verkehrsautos, Drag-Rennen, Drift- und Straßenrenn-Flaggen.

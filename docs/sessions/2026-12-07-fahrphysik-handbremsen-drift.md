# Session 2026-12-07 – Fahrphysik: Drift nur mit Handbremse

## Gewünscht
- Driften nur, wenn man die Leertaste / Handbremse einmal drückt; sonst normal fahren.
- Im Drift wurde man „nach hinten gezogen“ – realistisch machen.

## Ursachen (gemessen mit einer Node-Simulation von `src/car.js` und im Spiel)
1. **Drift ohne Handbremse:** `car.js` startete Drifts auch per „Feint“ (Vollgas + voll Lenken) und „Power-Over“ (Gas bei Schräglage).
2. **Zurückziehen:** In der Integration wurde die Drehung des Fahrzeug-Koordinatensystems doppelt gerechnet (`vx += w·vy`, `vy -= w·vx` *und* Umrechnen Welt ↔ Auto mit altem/neuem Winkel). Ergebnis: Scheinkraft m·v·ω gegen die Kurve. Im Drift (viel ω, Reifen am Limit) fraß das die Hälfte der Kurvenkraft → Auto rutschte bei 41–53° fast geradeaus (Radius ~95 m) und verlor ~10–16 km/h pro Sekunde.
3. Zusätzlich wurde die Seitenhaftung der Hinterräder im Drift mehrfach gekappt (×0,8, ×0,4 …) und die Vorderräder zeigten in die Kurve, während das Auto quer stand (radierten/bremsten).

## Umgesetzt (`src/car.js`, `src/controls.js`, `src/main.js`)
- Drift-Start nur per Handbremse (Flanke): Tipp gilt 0,45 s, Drift startet ab ~22 km/h sobald gelenkt wird. Ende: Gas weg > 0,6 s, Fußbremse, zu langsam, Auto gerade.
- Normal fahren: Traktionskontrolle ab 8 m/s, Reibkreis milder, ESP fängt Schräglage > 4° ein.
- Doppelte Rotationsterme entfernt.
- Hinterreifen: Rutsch-Modell (Kraft gegen Rutschrichtung der Aufstandsfläche). Im Drift drehen die Räder mit Gas durch (Durchdrehen skaliert mit Motorkraft), Handbremse blockiert die Räder.
- Vorderräder im Drift automatisch in Fahrtrichtung (Gegenlenken), Eingabe ±0,2 rad.
- Driftwinkel-Assistent bleibt (Ziel aus Gas + Lenkung), alter „Schwung-Boost“ entfernt (nicht mehr nötig).
- Lenkrad stellt sich im Drift auf Mitte; Kamera zieht im Drift nur noch 1 m statt 2,5 m zurück.

## Messwerte danach (Startauto)
- Drift Vollgas bei 60 km/h: ~34°, 0,9 g, Radius ~27 m, Tempoverlust ~1,3 km/h/s. Bei 35 km/h hält es das Tempo, bei 100 km/h weiter Bogen.
- Vollgas + voll Lenken ohne Handbremse: Kurve mit ~0,8 g, Schräglage ≤ 4°, kein Drift.
- Im Browser (Driftplatz) bestätigt, keine Konsolenfehler.

## Offen
- Am Handy testen (Lenkrad-Gefühl im Drift, ob 0,45 s Tipp-Fenster passt).
- Normales Lenken ist durch den Physik-Fix direkter geworden – ggf. Lenkwinkel bei Tempo etwas reduzieren, falls es zu nervös wirkt.
- Polizei-KI nutzt die Handbremse weiter; sie driftet jetzt nach demselben Prinzip.
- `.claude/launch.json` hat einen zweiten Eintrag `game-2` (Port 5176, `--bypass-lock`), weil parallel eine andere Session den Dev-Server auf 5173 laufen hatte.

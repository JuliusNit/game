# 2026-12-17 – Polizei mit Sichtkontakt

## Gewünscht (Julius)
- In Läden kommt man bei Verfolgung nicht rein.
- Vor Hubschraubern verstecken, z. B. unter Autobahnauffahrten.
- In Hinterhöfen verstecken: lange kein Sichtkontakt → Polizei verschwindet.
- Fahndung steigt nur bei Schaden an der Polizei, nicht über die Zeit.
- Aus dem Radius der Polizei raus → Fahndung weg.
- Nah haben sie deine Position, aber ohne Sicht fahren sie vorbei; ungesehen in die eigene Garage → abgeschüttelt.

## Umgesetzt (`src/main.js`)
- `sightLine`: Strahl in Augenhöhe, blockiert durch `world.topAt` (Häuser, Gelände, Brückendecks).
- `updateSight` (alle 0,2 s): gesehen, wenn eine Streife (110 m) oder ein Polizist (60 m) freie Sicht hat, der Hubschrauber sieht (140 m, nicht überdacht, freie Sicht), man näher als 14 m ist oder mit über 10 m/s in 45 m Nähe fährt (Motor hören/GPS). Sonst läuft `game.lostT`.
- Ohne Sicht: Einheiten fahren zu `game.lastSeen`, dann zu zufälligen Straßenpunkten 15–70 m drumherum (`searchTarget`); Polizisten steigen wieder ein, niemand schießt; Hubschrauber kreist mit 45 m Radius und tastet mit dem Scheinwerfer den Boden ab. Sterne blinken (`#wanted.lost`).
- Entkommen: unbemerkt weiter als 150 m + 30 m/Stern von der letzten Sichtung, oder 18 s + 5 s/Stern ungesehen.
- Zeit-Eskalation (`heatT`) und alte Flucht-Regel (`escapeT`) entfernt; Sterne steigen nur noch über Schaden/Schüsse/Sprengungen.
- Garage: bei Fahndung betretbar, wenn man gerade nicht gesehen wird → `clearPolice()`. Andere Läden bleiben gesperrt.

## Geprüft
- Im Spiel per `window.__game.step`: unter einer Highway-Auffahrt kreiste der Hubschrauber 20 s in 40 m Abstand ohne Sicht; Sprung 260 m weg → „Entkommen“; Garage gesehen → abgelehnt, ungesehen → abgeschüttelt; Laden → gesperrt. Keine Konsolenfehler.

## Offen
- Werte (Reichweiten, Zeiten) nach Spielgefühl nachjustieren.
- Nachts könnte die Sichtweite kleiner sein (ohne Scheinwerfer/Licht).

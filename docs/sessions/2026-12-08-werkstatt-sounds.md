# Session 2026-12-08 – Werkstatt-Geräusche

## Gewünscht
Julius hat eine echte Aufnahme geliefert (`auto-shop-soundscape`, freesound_community) und wollte sie so in die Garage einbauen, dass die Geräusche zu den Aktionen passen: Hebebühne, Schrauben, Teile tauschen.
Vorher stand im selben Text „mach alles 20 Voxel pro Meter“, direkt gefolgt von „doch nicht“. Das wurde als zurückgenommen gewertet und **nicht** umgesetzt (Regel bleibt 16 Voxel/m). Ist noch zu klären.

## Umgesetzt
- Aufnahme liegt in `src/assets/sounds/werkstatt.mp3` (19,4 s). Per Spektrum zerlegt:
  0–2,4 s und 14,4–17,9 s ruhige Halle · 2,7–8,3 s Pumpenmotor mit tonalen Obertönen · 8,3–12,5 s tiefes Rumpeln · Metallschläge bei 13,03 s und 14,03 s (werden beim Laden automatisch gesucht).
- `src/audio.js`: `loadWorkshop`, `workshopAmbience(vol)` (Halle als nahtlose Schleife aus beiden ruhigen Stücken, überblendet), `liftPump(dauer)`, `liftLatch()`, `clank()`, dazu synthetisch `impactWrench` (Schlagschrauber, ~19–26 Schläge/s + Luftzischen), `ratchet`, `spray`, und `partSwap(teil)`, das das passende Werkzeug wählt.
- `src/interior.js`: Hebebühne in feste Teile (Säulen) und fahrende Teile (Schlitten, Arme, Gummiteller) getrennt. `startLift()` beim Betreten des Tuning-Shops: Auto steht auf den Rädern, Arme an Schwellerhöhe, Fahrt mit 0,36 m/s nach echter Zeit (passt so zur Pumpe, auch wenn es ruckelt); Ereignisse `start`/`latch` (alle 10 cm)/`top` über `onLift`.
- `src/main.js`: Ambiente in Garage (0,16) und Tuning-Shop (0,3), aus beim Rausgehen. Teile-, Lack-, Neon-, Einrichtungs- und Autowechsel spielen ihr Werkzeuggeräusch (nur wenn sich wirklich etwas ändert). `audio` in `window.__game` für Tests.
- Geprüft: Aufnahme lädt (auch im Single-File-Build eingebettet), Fahrt dauerte 4,55 s bei 4,53 s Pumpe, unten steht das Auto auf den Rädern, oben wie vorher auf den Armen.

## Offen
- Julius soll die Geräusche anhören (konnte nur per Analyse, nicht per Gehör geprüft werden): Ob Pumpe und Werkzeuge richtig klingen.
- Lizenz der Aufnahme auf der Download-Seite bestätigen (`docs/assets.md`).
- Die eigene Garage hat zwar eine Hebebühne (Werkzeug Stufe 2), dort fährt aber noch nichts.
- „20 Voxel pro Meter“: klären, ob das gemeint war.

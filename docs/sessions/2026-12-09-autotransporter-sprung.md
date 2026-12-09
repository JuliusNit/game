# Session 2026-12-09 – Autotransporter mit Sprungrampe, Drag-Fixes

## Gewünscht
- Neue LKW-Art: Autotransporter mit heruntergelassener Rampe. Drauffahren (fahrend oder stehend), drüber springen, Sprungpunkte nach Weite und Länge des Sprungs.
- Drag-Rennen: nach Ende (gewonnen/verloren) wieder dort spawnen, wo man das Rennen angefangen hat (bei der Crew).
- Drag-Kamera tiefer: Ampel komplett sichtbar, Auto eher von hinten; schwenkt mit steigendem Tempo nach oben.
- Erklärung: Polizei abhängen und Sterne-Regeln.

## Umgesetzt
- `src/trucks.js`: `buildCarrier()` – Starr-LKW 12 m + Rampe 4,5 m (16 Voxel/m). Rampe ≈ 13° bis 1,1 m, Oberdeck ≈ 11,5° bis 3,0 m, Schanze über dem Fahrerhaus bis 3,6 m. Riffelblech mit Laufstreifen, gelb-schwarze Kanten, Stützen, Hydraulik, geladenes Coupé auf dem Unterdeck. `carrierDeck(f)` liefert die Fahrflächenhöhe, `CARRIER_KICK` die Schanzensteigung.
- `src/traffic.js`: LKW-Mix je ein Drittel Koffer-LKW / Tanklaster / Autotransporter. `surfaceAt()` (befahrbare Fläche), `overDeck()` (keine Kasten-Kollision, wenn man auf Rampe/Deck ist), `local()`, `velOf()`. LKW bremst nicht für den Spieler auf der eigenen Rampe.
- `src/car.js`: Hook `car.surf` für befahrbare Fahrzeuge, `car.onSurf`.
- `src/main.js`: `updateRide()` – Auffahren zieht LKW-Tempo ab, Mitnehmen (Verschiebung + Drehung), Abfahren addiert es wieder, vorn Absprung mit `vY = Tempo × Steigung`. `updateJump()/endJump()` – Live-Anzeige (Weite, Flugzeit), Punkte = Weite·10 + Flugzeit·120 + Höhe·15, Geld = Punkte/5, `state.bestJump`, Bruchlandung = keine Punkte.
- `src/dragrace.js`: Startpunkt merken, `cleanup(true)` setzt den Spieler zurück zur Crew (Kreis wird dabei ignoriert, damit der Dialog nicht wieder aufgeht). `camLow` (1 vor Grün, fällt mit Tempo bis 45 m/s auf 0); Kamera in `updateCamera` blendet zwischen tiefer Startsicht (7,2 m hinter, 1,5 m hoch) und normaler Verfolgerkamera.

## Geprüft
- Stehender LKW: mit ~80 km/h hoch, 1,5 s Flug, 37 m. Fahrender LKW (50 km/h): Mitnahme klappt, Absprung mit 107 km/h, 40 m.
- Modell von hinten schräg, Seite, vorne schräg gerendert.
- Drag: Startsicht mit ganzer Ampel, Schwenk nach oben mit Tempo, nach Sieg zurück bei der Crew (Position und Blickrichtung).

## Offen
- Tacho zeigt auf dem Deck das Tempo relativ zum LKW.
- Fahrerhaus-Scheiben bei dunkler Lackierung kaum zu sehen.
- Ergebnis-Dialog beim Drag bleibt nach dem automatischen Zurücksetzen offen, bis man „Weiter“ drückt (war vorher schon so).

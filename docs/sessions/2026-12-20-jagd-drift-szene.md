# 2026-12-20 – Verfolgungsjagden schnell und driftend, Szene-Autos an den Treffpunkten

**Wunsch (Julius):** Die Verfolgungsjagd (Polizei gegen getuntes Auto) schneller machen, beide sollen driften. Statt 1 getuntem Auto 2–3, cool mit Unterbodenbeleuchtung. Diese Autos sollen auch die sein, die an den Treffpunkten der Rennen stehen.

**Umgesetzt:**
- `src/szene.js` (neu): fester Kreis von 11 Szene-Autos (Name, Sportwagen, 70–100 % Leistung, viel Optik-Tuning, LED + Unterboden-Neon in 5 Farben). `takeSzene`/`freeSzene` sorgen dafür, dass jedes Auto nur an einer Stelle ist; das Modell wird einmal gebaut und wiederverwendet (`szeneModel`, ohne Punktlichter: `buildCarModel(st, { glowLight: false })`, Lichtschein größer und 8 cm hoch, sonst verschwindet er im Gehweg).
- `src/traffic.js`: Jagd = Kolonne aus 3 bzw. 2 Rasern + Streifenwagen (`ch.racers`, `ch.p`, `ch.all`). Jeder folgt seinem Vordermann über dessen `trail`, Abstand direkt geregelt (8 m bzw. 10 m für die Polizei). Erster Raser 27–30 m/s, Verfolger 34 m/s, Kurven 15/17 m/s, stärker beschleunigen/bremsen. Drift nur als Optik: `c.slip` aus der Gierrate (bis 0,75 rad), Modell um `heading + slip` gedreht, `c.sliding` für Spuren/Rauch. Beim Neu-Einsetzen wechseln die Fahrer (`assignChase`). Geparkte Autos: `addParked`/`removeParked` (stehen, lassen sich anschieben, kein Neu-Einsetzen).
- `src/streetrace.js`: Treffpunkte (`updateMeets`/`openMeet`/`closeMeet`/`meetSlots`): an grünen Rennen-Kreisen bis 150 m vom Spieler stehen 3 Szene-Autos auf dem Gehweg 20–80 m hinter dem Kreis (Fläche geprüft: kein Fahrbahnstück, eben, Bordsteinhöhe). Ab 200 m oder wenn das Angebot weg ist, werden sie wieder frei. Gruppe „Profi“ = genau diese Autos; beim Start verschwinden sie vom Gehweg und stehen in der Startaufstellung.
- `src/main.js`: Reifenspuren und Rauch an den Hinterrädern driftender Jagd-Autos bis 90 m.

**Gemessen (2 min Simulation):** erster Raser im Schnitt 19,6 m/s (~70 km/h), Spitze 29,6 m/s; Driftwinkel bis 42°, rund ein Viertel der Zeit im Drift; Polizei 72 % der Zeit unter 25 m hinter dem letzten Raser; Raser stehen 3 % der Zeit; Abstand in der Kolonne Median 16 m. Keine Konsolenfehler. Profi-Rennen am Treffpunkt gestartet: Gegner = die 3 geparkten Autos.

**Offen:** Drift ist nur optisch (die Autos bleiben auf ihrer Spur). Die Gegner im Straßenrennen selbst (echte Fahrphysik) driften nicht extra. Neon-Schein ist ein rechteckiges Leuchtfeld wie beim Spielerauto.

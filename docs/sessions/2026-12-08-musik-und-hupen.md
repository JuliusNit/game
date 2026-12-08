# 2026-12-08 – Musik im 2000er-Rennspiel-Stil, Hupen nur bei Provokation

## Gewünscht
- Musik wie in Rennspielen der 2000er. Zuerst nur erklärt, welche Stile das sind (mit YouTube-Suchlinks), dann hat Julius gewählt:
  - viel Liquid Drum'n'Bass, gern mit mehr Energie („Liquid Rollers“), DnB ohne Gesang
  - Nu-Metal gut, aber instrumental
  - Big Beat wenig, Punk-Rock eher später für Rennen
  - kein Hip-Hop, kein Electro-House
- Zwischendurch: Verkehr soll nur hupen, wenn man ihn provoziert, wie im echten Leben.

## Umgesetzt
- `src/music.js`: Musik-Engine mit Lookahead-Scheduler (taktgenau), alle Instrumente synthetisch (Kick, Snare, Hi-Hats, Ride, Becken, Sub-Bass mit Obertönen für Handylautsprecher, Reese-Bass mit Filter-Wobble, Acid-Bass, Flächen, FM-E-Piano, Stabs, Lead mit Vibrato, verzerrte Gitarre mit Box-Filter), Hall und Echo.
- 12 eigene Stücke (Nachtschicht, Regenasphalt, Uferlichter, Tunnelblick, Ringstraße, Hafenkante, Blaulicht, Fahndung, Stahlträger, Kaltstart, Rostlauf, Säurebad). Aufbau je Stück: Intro, A, B mit Melodie, Break, Build-up mit Snare-Wirbel und Riser, Drop. Nu-Metal mit Riffs, Breakdown und Fills.
- Szenen: Garage/Läden = ruhiger Liquid DnB (gedämpft); Fahren = Liquid/Rollers, selten Nu-Metal/Big Beat (nie zwei seltene Stücke hintereinander); Polizeijagd = sofort DnB oder Nu-Metal mit Einschlag, danach neues Stück. Intensität aus dem Tempo (Drift zählt mit) schaltet Ebenen.
- HUD: 🎵-Knopf (an/aus, gespeichert in `state.music`), Taste M = nächstes Stück, Songname als Einblendung.
- `src/traffic.js`: Hupen nur noch bei Provokation: (1) Spieler steht über 2,5 s im Weg, obwohl das Auto fahren könnte (nicht bei Rot, Stau, Wartezeit); (2) Spieler schneidet das Auto (dicht davor, das Auto muss mit über 3 m/s Differenz bremsen); (3) Spieler rammt es. Abklingzeit je Auto 6–8 s. Gilt auch auf dem Highway.

## Geprüft
- Offline gerendert (je 45 s): kein Übersteuern (Spitze 0,34–0,46), Pegel −15 bis −25 dB RMS, keine Fehler. Ablauf Garage → Fahren → Jagd → Fahren mit Stückwechseln getestet. Im Spiel: Musik startet, M wechselt, Knopf schaltet aus/an und speichert, keine Konsolenfehler.

## Offen
- Am echten Handy anhören (Bass auf kleinen Lautsprechern, Rechenlast); ggf. Lautstärke-Regler.
- Punk-Rock-Stücke für Rennen, sobald es Rennen gibt.
- Hupen nur im Code und ohne Fehler geprüft, nicht gezielt im Spiel nachgestellt.

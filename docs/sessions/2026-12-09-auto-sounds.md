# 2026-12-09 – Auto-Sounds: keine Pups-Knaller, eigener Klang je Motor, Auspuff und Turbo

## Gewünscht (Julius)
- Woher kommen die Furzgeräusche beim Auto? Die Knaller klingen manchmal wie Pupsen, das soll weg.
- Serienauspuff: gar keine Knaller.
- Nitro: gern ein Knall und dann ein Gasrauschen.
- Jeder Motor bekommt einen eigenen Sound, jeder Auspuff verändert den Sound, jeder Turbo hat ein
  eigenes Flattern („tu-tu-tu“).

## Ursache der Pups-Geräusche
1. Nitro: `main.js` spielte alle 0,07–0,13 s einen Knall, jeder lief bis zu 0,45 s → mehrere
   überlagert, Dauerknattern.
2. Die Knall-Aufnahmen wurden zufällig mit 0,8–1,4-facher Geschwindigkeit abgespielt; bei < 1 tiefer
   und gedehnt. `pop2.wav` begann mit 0,3 s anschwellendem Rauschen ohne harten Anschlag, `pop1.wav`
   grummelte 0,6 s nach (gemessen per Hüllkurve).
3. Beim Gaswegnehmen kamen Knaller doppelt (car.backfire in `main.js` + `crackle()` in `audio.js`),
   die aus `main.js` auch beim Serienauspuff.

## Umgesetzt
- `src/audio.js`
  - `ENGINE_SOUND`: Profil für alle 14 Motoren (Bank + Bass, Resonanz, Höhen, Rauheit, Unrundheit,
    Synth-Anteil/Wellenform, VTEC-Umschaltung beim Honda C30A). Neue Färbe-Kette vor dem Auspuff
    (`engIn` → Lowshelf → Peaking → Highshelf → Verzerrung → Unrundheits-LFO).
  - `EXHAUSTS`: alle 8 Auspuffe (`dual`, `quad`, `cannon`, `center`, `side`, `stack`, `zoomies`, Serie);
    vorher fehlten 5 (fielen auf Serie zurück, `titan` gab es gar nicht mehr). Je Auspuff Knall-Charakter
    (`crack`, `boom`), Serie `pops: 0`.
  - `TURBO_SOUND` + `turboSound(st)`: T25, T28 (mit Abblasventil), T35, T42, Biturbo, Serien-Turbo,
    Serien-Biturbo; eigene Pfeif-Tonhöhe und eigenes Flattern (`turboOff` → `puff`).
  - `pop()` synthetisch (Knack + Wumms, < 0,1 s), Knaller nur noch über `car.backfire` (gleichzeitig
    mit der Flamme). Nitro: Knall beim Zünden + `nitroGain`-Rauschen solange `car.nitroOn`.
  - `start(ctxIn)` nimmt optional einen eigenen Kontext (OfflineAudioContext zum Aufnehmen/Prüfen).
- `src/main.js`: kein Knall-Dauerfeuer mehr; Fehlzündungs-Flamme nur mit Sportauspuff.
- `src/sounds/pop1.wav`, `pop2.wav`, `turbo_flutter.wav` entfernt (nicht mehr benutzt).
- Doku: `docs/sounds.md`, README, Kernidee.

## Geprüft
- Offline im Browser gerendert (OfflineAudioContext, gleiche `update()`-Schleife wie im Spiel, 60 Hz):
  14 Motoren, 8 Auspuffe, 7 Turbos, Nitro, einzelne Knaller und Flattern; mit Node vermessen.
  - Knall: nach 55–75 ms auf −40 dB, kein Nachgrummeln.
  - Motoren: Oktavband-Spektrum Leerlauf + Vollgas; ähnlichstes Paar 3,4 dB Unterschied im Mittel.
  - Flattern: 6–15 Stöße, 0,2–1,1 s, Klangschwerpunkt 2,0–2,9 kHz je Turbo; nach dem Gaswegnehmen
    2–4 dB über dem Motor (hörbar).
  - Kein Übersteuern in allen Clips. Spiel läuft ohne Konsolenfehler, `vite build` ok.
- Nicht angehört (kann ich nicht); Hörproben für Julius wurden gerendert und geschickt.

## Offen
- Feinabstimmung nach Gehör (Werte oben in `src/audio.js`).
- V6/Boxer/Wankel nutzen weiter Aufnahmen anderer Bauarten (gefärbt); echte Aufnahmen wären besser.

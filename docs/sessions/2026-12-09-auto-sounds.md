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

## Teil 2 (gleicher Tag): Rückmeldung nach den Hörproben

### Gewünscht (Julius)
- Turbos: längere „ti“ und „tu“; erst ein längerer Ton, dann etwa gleich schnelle, etwas schneller und
  tiefer werdende „tu-tu-tu“.
- Bei manchen Motoren (vor allem den ersten in der Hörprobe) klingt ein steigender, gleichbleibender Ton
  im Hintergrund wie ein Elektromotor/Raumschiff – soll nach Verbrenner klingen.
- Die beiden letzten (V10, V12) klingen zu sehr nach Wind und gleichmäßig leise: bessere Aufnahmen finden.

### Ursachen (gemessen)
- Elektro-Ton: der Synth-Motor (Sägezahn/Rechteck, steigt exakt mit der Drehzahl) lief mit 20–75 %
  unter den Aufnahmen. Dazu bei den 4-Zylinder-Aufnahmen (Prüfstand) ein Pfeifton: 175 Hz, 33 dB über
  der Umgebung im Leerlauf-Stück, 268,5 Hz im Hochdreh-Stück (kein Vielfaches der Zündfrequenz).
- Wind: V10-Hochdreh-Stück nur 15 % Energie in Motor-Obertönen; V12-Leerlauf 28 % mit 20 % Zischen > 3 kHz.
  Außerdem waren V10/V12 bei Vollgas mit −24 dB unter den leisesten.

### Umgesetzt
- `TURBO_SOUND`: neue Felder first/rate/accel/drop; `turboOff`/`puff` neu (langer erster Ton,
  Töne 0,85 × Abstand lang, je Ton 3,5–4 % schneller und 2,5–4 % tiefer, Ton fällt in sich leicht ab).
- `SYNTH_MIX = 0.18` (Synth ~15 dB leiser). i4_low/i4_high mit Kerbfilter (Pfeifton weg bzw. −18 dB).
- Neue Aufnahmen: v10_high (Lambo idle and rev 45,6–46,1 s, 82 % Obertöne), v12_low (Lambo Start Up,
  70 %), v12_mid (Aventador SVJ 6,2–7,0 s). Das SVJ-Stück bei 4900 U/min verworfen (Knackser alle 0,7 s
  in der Schleife, per Ausreißer-Suche gefunden). v12_high.wav entfernt.
- `gain` je Motor (V10/V12 1,75, LS3 1,3). `scripts/sounds/extract.mjs` und `docs/sounds.md` nachgezogen.
- Gesucht, aber nicht besser: 4-Zylinder-Aufnahmen bei Pixabay (Honda, Civic, Accord, Audi A5).

### Geprüft
- Flattern je Turbo gemessen (siehe docs/sounds.md): erster Ton 132–280 ms, weitere 38–68 ms (vorher
  20–37 ms), Abstände werden kürzer, Tonhöhe fällt.
- Keine Knackser/Ausreißer in allen 21 Clips, kein Übersteuern, keine Konsolenfehler, Build ok.
- Motoren bleiben unterscheidbar (ähnlichstes Paar 2,7 dB im Mittel je Oktave).
- Wieder nicht angehört; neue Hörproben an Julius geschickt.

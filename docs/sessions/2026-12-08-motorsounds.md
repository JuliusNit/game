# 2026-12-08 – Echte Motorsounds (Pixabay)

## Gewünscht
Julius: Auto-Sounds durch Aufnahmen von pixabay.com ersetzen (ausdrücklich erlaubt). 6-, 8-, 10- und
12-Zylinder-Motor, dazu Turbo-Sounds, und alles mit unterschiedlichen Auspuffen. (Zweiter Versuch, der
erste war vermutlich daran gescheitert, dass Pixabay automatische Abrufe mit 403 blockt.)

## Umgesetzt
- Suche über Chrome (Pixabay-Seite liest sich dort normal), MP3s direkt vom Pixabay-CDN geladen
  (das blockt nicht). 38 Kandidaten geladen, per Lautstärke- und Tonhöhen-Analyse (Node,
  mpg123-decoder) gleichmäßige Stücke gesucht. 12 Aufnahmen verwendet, Quellen/Urheber/Zeitstellen in
  `docs/sounds.md`.
- 15 WAV-Dateien in `src/sounds/` (1,3 MB, Mono, nahtlose Schleifen). Einzeldatei-Build bettet alle 15 ein.
- `src/audio.js`: Motor-Schleifen je Bauart (R4/Wankel, 6-Zyl., V8, V10, V12), umgestimmt per
  Drehzahl, Überblendung nur im Bereich, in dem beide Aufnahmen richtig gestimmt sind. Auspuff-Kette
  (Bass, Resonanz, Höhen, Verzerrung, Pegel) je Auspuff; Knaller beim Gaswegnehmen (Aufnahmen).
  Turbo-Pfeifen (Aufnahme), Flattern beim großen Turbo (Aufnahme), Roots-Heulen (Synth). Alter
  Synth-Motor bleibt leise darunter und als Ersatz, bis die Aufnahmen geladen sind.
- Neue Motor-Swaps V10 (Audi 5.2) und V12 (BMW S70/2) inkl. Voxel-Modell (V-Motor mit 5/6 Zylindern pro Bank).
- `stats.layout` neu (Motorbauart), Fehlzündungs-Flamme spielt jetzt den Knall aus der Aufnahme.
- Werkzeuge zum Nachschneiden: `scripts/sounds/extract.mjs`, `scripts/sounds/pitch.mjs`.

## Geprüft
- Tonhöhe der Motor-Ausgabe im Browser gemessen: 5 Bauarten × 9 Drehzahlen (850–8000), 45/45 innerhalb 8 %
  der Zündfrequenz (erster Versuch 40/45, Fehler im Überblendbereich gefunden und behoben).
- Auspuffe gemessen (V8, 5000 U/min): Pegel −43/−34/−31/−26 dB, Höhen −62/−57/−52/−48 dB (Serie → Straight Pipe).
- Loop-Nahtstellen ohne Sprung (Sample-Sprung an der Naht ≈ normaler Sample-Sprung).
- Live gefahren mit V12 + großem Turbo + Straight Pipe: keine Fehler, Turbo baut verzögert auf, Flattern beim Gaswegnehmen.
- Motormodelle V8/V10/V12 aus 6 Winkeln gerendert; V12 ist 19 Voxel lang (2JZ: 18), passt wie der Reihensechser.

## Offen
- Nicht nach Gehör abgestimmt (nur gemessen). Julius soll reinhören; Lautstärken/Filter stehen oben in `src/audio.js` (`EXHAUSTS`, `ENGINE_BANKS`).
- Keine brauchbare Abblasventil- und V6-Aufnahme gefunden (Zischen Synth, V6/Boxer nutzen Reihensechser-Aufnahmen).
- Parallel lief eine andere Session (Werkstatt-Geräusche) im Haupt-Checkout; diese Arbeit wurde deshalb in einem eigenen Worktree gemacht.

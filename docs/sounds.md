# Motor-, Turbo- und Auspuff-Sounds (Aufnahmen von Pixabay)

Stand 2026-12-08. Alle Aufnahmen stammen von **pixabay.com/de/sound-effects** und stehen unter der
[Pixabay-Inhaltslizenz](https://pixabay.com/de/service/license-summary/) (kostenlos, auch kommerziell,
ohne Namensnennung; nicht als einzelne Sounddatei weiterverkaufen). Die Urheber stehen trotzdem hier.

Aus jeder Aufnahme wurde nur ein kurzes, gleichmäßiges Stück geschnitten (Mono, Schleife mit 80 ms
Überblendung, Lautstärke angeglichen) und als WAV in `src/sounds/` gelegt (zusammen 1,3 MB).
Werkzeuge: `scripts/sounds/extract.mjs` (schneidet) und `scripts/sounds/pitch.mjs` (misst die
Zündfrequenz); beide brauchen `npm i --no-save mpg123-decoder` und die MP3s in einem Ordner.

## Welche Aufnahme wofür

| Datei | Verwendet als | Stück | Gemessen | Quelle (Titel – Urheber) |
|---|---|---|---|---|
| i4_low / i4_high | R4 (und Wankel): Leerlauf / hohe Drehzahl | 14,8–18,2 s / 11,45–12,4 s | 29,5 Hz = 885 U/min / 160 Hz = 4800 U/min | [Import car revs on Chassis Dyno with Turbo](https://pixabay.com/de/sound-effects/stadt-import-car-revs-on-chassis-dyno-with-turbo-66272/) – freesound_community |
| i6_low / i6_high | 6-Zylinder (Reihe, V6, Boxer): Leerlauf / Teillast | 12,0–13,05 s / 31,0–33,3 s | 33 Hz = 660 U/min / 130 Hz = 2600 U/min | [M52B25 E36 Exhaust Sound](https://pixabay.com/de/sound-effects/stadt-m52b25-e36-exhaust-sound-238996/) – FINLO (BMW-Reihensechser) |
| v8_low | V8 Leerlauf | 4,0–7,0 s | 47 Hz = 705 U/min | [Ford Mustang Engine (1985)](https://pixabay.com/de/sound-effects/technologie-ford-mustang-engine-1985-78386/) – freesound_community |
| v8_high | V8 hohe Drehzahl | 11,5–12,3 s | 390 Hz = 5850 U/min | [Ferrari 458 İtalia Sound Effect (Going Fast)](https://pixabay.com/de/sound-effects/film-spezialeffekte-ferrari-458-italia-sound-effect-going-fast-360530/) – AstonMartinVantageV12 |
| v10_low | V10 Leerlauf | 20,75–22,15 s | 68 Hz = 816 U/min | [Lambo idle and rev](https://pixabay.com/de/sound-effects/stadt-lambo-idle-and-rev-33484/) – freesound_community |
| v10_mid | V10 mittlere Drehzahl | 6,6–9,9 s | 168 Hz = 2020 U/min | [Mean - Lamborghini](https://pixabay.com/de/sound-effects/mean-lamborghinimp3-452474/) – u_Logan |
| v10_high | V10 hohe Drehzahl | 2,6–4,4 s | 350 Hz = 4200 U/min | [lambo rev](https://pixabay.com/de/sound-effects/stadt-lambo-rev-87832/) – freesound_community |
| v12_low / v12_high | V12 Leerlauf / hohe Drehzahl | 9,45–10,4 s / 13,75–14,7 s | 82 Hz = 820 U/min / 325 Hz = 3250 U/min | [Ferrari 612 Scaglietti](https://pixabay.com/de/sound-effects/film-spezialeffekte-ferrari-612-scaglietti-360524/) – AstonMartinVantageV12 |
| turbo_whistle | Turbo-Pfeifen (Schleife) | 0,05–1,05 s | Spitze 2,5 kHz | [Car Turbo Loop](https://pixabay.com/de/sound-effects/film-spezialeffekte-car-turbo-loop-288859/) – Audley_Fergine |
| turbo_flutter | Flattern beim Gaswegnehmen (großer Turbo) | 1,15–3,2 s | – | [Turbo flutter](https://pixabay.com/de/sound-effects/film-spezialeffekte-turbo-flutter-336362/) – spinopel |
| pop1 | Fehlzündungs-Knall | 0–0,7 s | – | [BACKFIRE](https://pixabay.com/de/sound-effects/film-spezialeffekte-backfire-87805/) – freesound_community |
| pop2 | Fehlzündungs-Knall | 0,3–1,3 s | – | [Breezy Backfire](https://pixabay.com/de/sound-effects/film-spezialeffekte-breezy-backfire-399704/) – FrequencyOasis |

Zündfrequenz = Drehzahl / 60 × Zylinder / 2. Gemessen per Autokorrelation (McLeod) in den gleichmäßigen
Stücken; daraus folgt die Drehzahl der Aufnahme. Im Spiel wird jede Schleife mit
`playbackRate = Drehzahl / Aufnahme-Drehzahl` umgestimmt.

## Wie es im Spiel klingt (src/audio.js)

- **Motor:** Je Bauart 2–3 Schleifen laufen gleichzeitig, überblendet im Logarithmus der Drehzahl, aber
  nur dort, wo beide ohne Grenze umgestimmt werden können (tiefe höchstens 5-fach hoch, hohe höchstens
  2,5-fach runter). Darunter leise der alte Synth-Motor für Last/Mittelton.
  Geprüft im Browser: Für R4, 6-Zyl., V8, V10, V12 bei 850–8000 U/min (45 Punkte) liegt die gemessene
  Tonhöhe der Ausgabe bei allen 45 innerhalb von 8 % an der Zündfrequenz.
- **Auspuff** (färbt alles vom Motor):
  - Serie: gedämpft, Höhen weg, kaum Bass
  - Edelstahl-Sport (zwei Rohre): mehr Bass, satter, leichte Verzerrung, Knaller beim Gaswegnehmen
  - Titan: rau/kratzig (Resonanz bei 1,8 kHz), heller, mehr Knaller
  - Straight Pipe: laut, viel Bass und Höhen, stark verzerrt, viele Knaller
  - Gemessen bei V8/5000 U/min Vollgas: Gesamtpegel −43 / −34 / −31 / −26 dB, Höhen (> 2 kHz) −62 / −57 / −52 / −48 dB.
- **Lader:** Serien-Turbo und kleiner Turbo pfeifen hell, großer Turbo tiefer und lauter mit Flattern
  beim Gaswegnehmen; Roots-Kompressor heult mit der Drehzahl (Synth). Abblasventil beim Schalten.
- **Motoren:** Neu als Swap: Audi 5.2 V10 (540 PS) und BMW S70/2 V12 (627 PS), Voxel-Modelle mit 5 bzw. 6
  Zylindern pro Bank.

## Offen
- Echte Abblasventil-Aufnahme fehlt (bei Pixabay nichts Brauchbares gefunden, Zischen bleibt Synth).
- V6 und Boxer nutzen die Reihensechser-Aufnahmen (keine saubere V6-Aufnahme gefunden).
- Der Klang wurde gemessen (Tonhöhe, Pegel, Spektrum), aber nicht angehört; Feinabstimmung nach Gehör offen.

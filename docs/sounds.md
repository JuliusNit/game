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
| i4_low / i4_high | R4, R5 (umgestimmt auf 2,5 Zündungen je Umdrehung) und Wankel: Leerlauf / hohe Drehzahl | 14,8–18,2 s / 11,45–12,4 s | 29,5 Hz = 885 U/min / 160 Hz = 4800 U/min | [Import car revs on Chassis Dyno with Turbo](https://pixabay.com/de/sound-effects/stadt-import-car-revs-on-chassis-dyno-with-turbo-66272/) – freesound_community | Seit 2026-12-09 mit Kerbfilter: Pfeifton des Prüfstands entfernt (175 Hz im Leerlauf-Stück −18 dB, 268,5/271 Hz im Hochdreh-Stück ganz).
| i6_low / i6_high | 6-Zylinder (Reihe, V6, Boxer): Leerlauf / Teillast | 12,0–13,05 s / 31,0–33,3 s | 33 Hz = 660 U/min / 130 Hz = 2600 U/min | [M52B25 E36 Exhaust Sound](https://pixabay.com/de/sound-effects/stadt-m52b25-e36-exhaust-sound-238996/) – FINLO (BMW-Reihensechser) |
| v8_low | V8 Leerlauf | 4,0–7,0 s | 47 Hz = 705 U/min | [Ford Mustang Engine (1985)](https://pixabay.com/de/sound-effects/technologie-ford-mustang-engine-1985-78386/) – freesound_community |
| v8_high | V8 hohe Drehzahl | 11,5–12,3 s | 390 Hz = 5850 U/min | [Ferrari 458 İtalia Sound Effect (Going Fast)](https://pixabay.com/de/sound-effects/film-spezialeffekte-ferrari-458-italia-sound-effect-going-fast-360530/) – AstonMartinVantageV12 |
| v10_low | V10 Leerlauf | 20,75–22,15 s | 68 Hz = 816 U/min | [Lambo idle and rev](https://pixabay.com/de/sound-effects/stadt-lambo-idle-and-rev-33484/) – freesound_community |
| v10_mid | V10 mittlere Drehzahl | 6,6–9,9 s | 168 Hz = 2020 U/min | [Mean - Lamborghini](https://pixabay.com/de/sound-effects/mean-lamborghinimp3-452474/) – u_Logan |
| v10_high | V10 hohe Drehzahl (seit 2026-12-09) | 45,6–46,1 s | 343 Hz = 4116 U/min | [Lambo idle and rev](https://pixabay.com/de/sound-effects/stadt-lambo-idle-and-rev-33484/) – freesound_community. Vorher „lambo rev“ 2,6–4,4 s: nur 15 % Motor-Obertöne, Rest Rauschen (klang nach Wind), jetzt 82 % |
| v12_low | V12 Leerlauf (seit 2026-12-09) | 13,1–16,1 s | 66 Hz = 660 U/min | [Lambo Start Up Sound](https://pixabay.com/de/sound-effects/technology-lambo-start-up-sound-26364/) – freesound_community. 70 % Motor-Obertöne, 1 % Zischen (vorher Ferrari 612: 28 % / 20 %) |
| v12_mid | V12 mittlere bis hohe Drehzahl (seit 2026-12-09) | 6,2–7,0 s | 248 Hz = 2480 U/min | [Lamborghini Aventador SVJ Racing Sound effect](https://pixabay.com/de/sound-effects/film-special-effects-lamborghini-aventador-svj-racing-sound-effect-161994/) – mizanstock. Das Stück bei 4900 U/min (5,3–6,2 s) wurde verworfen: leise im Original und mit einem Knackser, der in der Schleife alle 0,7 s kam. Gilt für den V12 ohne Motortuning |
| v12t_mid | V12 ab Stage 1, mittlere Drehzahl (seit 2026-12-25) | 4 s, gebaut | 248 Hz = 2480 U/min | Gebaut mit `scripts/sounds/v12.mjs` aus v12_mid: Dort steigt der Ton von 228 auf 261 Hz und springt bei jeder Wiederholung zurück (Jaulen); hier gleichmäßig 248 Hz |
| v12t_high | V12 ab Stage 1, hohe Drehzahl (seit 2026-12-25) | 4 s, gebaut | 390 Hz = 3900 U/min | Gebaut mit `scripts/sounds/v12.mjs` aus v8_high und i6_high (195 Hz je Bank, ein V12 = zwei Reihensechser); Quellen siehe dort |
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
  2,5-fach runter). Darunter nur noch sehr leise der alte Synth-Motor (`SYNTH_MIX` = 0,18 × synth je Motor,
  seit 2026-12-09 etwa 15 dB leiser als vorher): reine Sägezahn-Töne, die mit der Drehzahl steigen, klangen
  nach Elektromotor/Raumschiff.
  Geprüft im Browser: Für R4, 6-Zyl., V8, V10, V12 bei 850–8000 U/min (45 Punkte) liegt die gemessene
  Tonhöhe der Ausgabe bei allen 45 innerhalb von 8 % an der Zündfrequenz.
- **Eigener Klang je Motor** (`ENGINE_SOUND`, seit 2026-12-09): Jeder der 14 Motoren nutzt die
  Aufnahmen seiner Bauart und wird dann eigen gefärbt: Bass, Resonanz (Frequenz/Stärke), Höhen,
  Rauheit (Verzerrung), Unrundheit im Leerlauf (Nockenwelle, Boxer, Wankel) und Anteil/Wellenform des
  Synth-Motors. Beispiele: Ford 289 blubbert stark (Nockenwelle), LS3 glatter; Porsche-Boxer hohl und
  blubbernd; Honda C30A brav und ab 5800 U/min „VTEC“ (Klang schaltet auf scharf); RB26 heiser-metallisch,
  2JZ voll und tief; Wankel 13B sägt mit „Brapp“ im Leerlauf; Ford-300-Pickup dumpf.
  Gemessen (Oktavband-Spektrum Leerlauf + Vollgas): auch die ähnlichsten zwei Motoren unterscheiden
  sich im Mittel um 3,4 dB je Oktave (vorher innerhalb einer Bauart teils 0 dB, da gleiche Aufnahme).
- **Auspuff** (`EXHAUSTS`, färbt alles vom Motor), alle 8 Auspuffe mit eigenem Klang (vorher klangen
  Vierrohr, Kanone, Mittelauspuff, Hochrohre und Zoomies wie Serie):
  - Serie: gedämpft, keine Knaller, keine Flammen
  - Sport-Doppelrohr: mehr Bass, satt · Vierrohr: noch breiter, voller Bass
  - Titan-Kanone: hell, metallisch (Resonanz 1,8 kHz) · Mittelauspuff: rau wie ein Rennwagen
  - Straight Pipe: offen, laut · Hochrohre: Rohrresonanz bei 430 Hz · Zoomies: ungedämpft, am lautesten
  - Gemessen (LS3, Vollgas): Serie −22,5 dB … Zoomies −10 dB.
- **Knaller** (seit 2026-12-09 synthetisch statt Aufnahme): kurzer harter Knack + kurzer Wumms, nach
  55–75 ms auf −40 dB abgeklungen. Die alten Aufnahmen (pop1/pop2) wurden zufällig bis 0,8-fach tiefer
  abgespielt und klangen 0,25–0,45 s nach; pop2 begann zudem mit 0,3 s anschwellendem Rauschen. Das
  klang wie Pupsen. Helligkeit (crack) und Wumms (boom) je Auspuff; Serie hat keine Knaller.
  Knall und Flamme kommen gleichzeitig (car.backfire).
- **Nitro:** ein Knall beim Zünden, dann Gasrauschen (gefiltertes Rauschen um 4 kHz), solange Nitro
  strömt. Vorher: alle 0,07–0,13 s ein neuer Knall, die sich überlagerten (Dauerknattern).
- **Lader** (`TURBO_SOUND`): jeder Turbo pfeift in eigener Tonhöhe und flattert beim Gaswegnehmen
  eigen (synthetisch, seit 2026-12-09 nach Julius' Wunsch): erst ein langer Ton, dann „tu-tu-tu“, das mit
  jedem Ton etwas schneller und tiefer wird. Gemessen (erster Ton / weitere Töne / Abstand / Tonhöhe):
  T25 132 ms / 38 ms / 64→56 ms / 848→723 Hz („ti“) · T28 mit Abblasventil davor, 164 / 44 / 76→64 ms ·
  T35 224 / 56 / 104→80 ms / 390→292 Hz · T42 280 / 68 / 128→96 ms / 261→200 Hz („TUUU – TU – TU“) ·
  Biturbo und Serien-Biturbo mit zweitem, versetztem Lader. Kompressoren heulen mit der Drehzahl (Synth).
- **Lautstärke je Motor** (`gain` in ENGINE_SOUND): V10 und V12 1,75-fach, LS3 1,3-fach. Vollgas jetzt
  −19 dB (V10/V12) statt −24 dB; vorher gehörten sie zu den leisesten Motoren.
- **Motoren:** Neu als Swap: Audi 5.2 V10 (540 PS) und BMW S70/2 V12 (627 PS), Voxel-Modelle mit 5 bzw. 6
  Zylindern pro Bank.

## Offen
- Echte Abblasventil-Aufnahme fehlt (bei Pixabay nichts Brauchbares gefunden, Zischen bleibt Synth).
- V6 und Boxer nutzen die Reihensechser-Aufnahmen (keine saubere V6-Aufnahme gefunden).
- Der Klang wurde gemessen (Tonhöhe, Pegel, Spektrum), aber nicht angehört; Feinabstimmung nach Gehör offen.
  Werte zum Nachstellen stehen oben in `src/audio.js` (`ENGINE_SOUND`, `EXHAUSTS`, `TURBO_SOUND`).
- Turbo-Flattern ist jetzt synthetisch; eine echte Aufnahme je Turbo gibt es nicht.
- Getunter V12 oben (v12t_high) ist aus V8- und Sechszylinder-Aufnahme gebaut, keine echte V12-Aufnahme bei hoher Drehzahl; mit Stage 4 wird sie 2,2-fach hochgestimmt.
- **Neue Schleifen prüfen:** Tonhöhe UND Lautstärke über die Schleife messen; schwankt eines davon, jault oder flattert es beim Hochstimmen.
  Ob das Lambo-Start-Stück ein V10 oder V12 ist, sagt die Quelle nicht.
- Für den 4-Zylinder gibt es bei Pixabay keine bessere Aufnahme (geprüft: Honda-, Civic-, Accord-,
  Audi-A5-Aufnahmen; keine gleichmäßigen Stücke bzw. ein 500-Hz-Piepen darin).

## Story-Stimmen (src/story/stimmen/)
- 72 Sprachaufnahmen, erzeugt mit [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) 1.7B (Apache 2.0, läuft lokal auf der Grafikkarte). Ablauf steht oben in `scripts/stimmen/sprechen.py`; Python-Umgebung auf Julius' PC: `C:\Users\juliu\.cache\stimmen\venv`.
- Texte: `src/story/zeilen.json`. Beschreibung der Stimmen und Stimmung je Satz: `scripts/stimmen/regie.json`. Die Stimmen sind frei erfunden (keine echte Person nachgemacht): Voss = Frau um 40, Du = junger Mann um 20 (gut anderthalb Halbtöne tiefer gestellt, `hoehe`), Milo = junger Mann Anfang 20, Krähe = tiefer Mann um 45.
- Neue Sätze klingen wie die alten, weil `scripts/stimmen/vorlagen/` je Figur und Stimmung eine feste Vorlage enthält.
- **Laden:** Aufnahmen immer über `tonLaden()` (`src/tonladen.js`), nie `fetch` auf eingebettete Dateien. Stimmen an der gebauten Datei mit gesperrtem `connect-src` prüfen, nicht nur am Dev-Server.
- **Aussprache:** Voss = „Woss“, Milo = „Miilo“, Krähen mit langem e. `sprechen.py` ersetzt die Namen über „aussprache“ in `regie.json` nur für die Sprachausgabe, prüfen mit `scripts/stimmen/namen.ps1`.
- Fertige WAVs zum Neu-Umwandeln: `C:\Users\juliu\.cache\stimmen\intro-wav`. `p07` (Milo-Ruf) ist aus zwei Aufnahmen zusammengesetzt: „Milo?“ fragend, „Milo! Antworte!“ geschrien.
- Radio- und Funkklang entstehen erst im Spiel (`src/story/funk.js`), die Aufnahmen selbst sind trocken. Eigene Stimme ohne Filter.

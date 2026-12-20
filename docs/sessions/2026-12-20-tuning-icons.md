# 2026-12-20 – Eigene Tuning-Icons

**Gewünscht:** Federung behält ihr Icon, Achse wird eine Achse, Reifen/Felgen bleiben; Felgenfarbe (Felge + Sprühdose), Bremsen (Bremssattel), Sattelfarbe (Sattel + Sprühdose) bekommen eigene Icons. Ebenso Leistung und Bodykit: jedes Teil ein eigenes, sinngemäßes Icon, keins doppelt.

**Umgesetzt (src/icons.js, TUNE in src/main.js):**
- Neue 16×16-Pixel-Icons: intake, nitro, arms, rimColor, brakes, caliperColor, finish, livery, accent, kit, front, side, rear, fender, setup.
- Flügel nutzt das alte Bodykit-Icon (Spoiler), alte Nitro-Grafik `turbo` (unbenutzt) entfernt.
- „Einstellen“ hat das Regler-Icon (stand nach einem Merge auf dem Federungs-Icon).
- Im Spiel geprüft: alle Leisten (Leistung, Fahrwerk, Optik) ohne Doppelte.

**Offen:** Kategorie-Icons (Leistung/Fahrwerk/Optik) ähneln Motor/Federung/Lack, stehen aber nie in derselben Leiste.

**Nachtrag (Julius):** Bodykit-Icons einfarbig grau und nur das Teil, nicht das ganze Auto → Front = Frontschürze mit Splitter, Schweller = Leiste mit Lippe, Heck = Heckschürze mit Diffusor-Finnen, Kotflügel = Radlauf-Verbreiterung, Bodykit-Set = graues Paket mit Flügel.

**Nachtrag 2 (Julius: „das Farbige, aber für alles“):** Alle Tuning-Icons einfarbig grau, Farben entfernt; Folie-Streifen und Nitro-Band hell gezeichnet. Schloss-Abzeichen bleibt gelb.


## Nachtrag: Regler grau
- Gewünscht: Regler im Einstellungs-Menü (Sturz, Spurplatten, Radstand) grau wie die Icons.
- Umgesetzt: `accent-color` in `src/style.css` (`.tunerow input[type=range]`) von Rot `#e74c3c` auf das Icon-Grau `#8f959c`.

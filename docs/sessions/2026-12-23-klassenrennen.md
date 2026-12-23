# 2026-12-23 – Rennen je Klasse, kurvige Strecken, Gegner mit eigenem Stil

## Gewünscht (Julius)
Rennen und Strecken interessanter: nicht immer geradeaus, sondern durch die Häuserblocks und Tunnel. Gegner sollen nicht alle auf der Ideallinie fahren, sich an den Spieler anpassen, es ihm schwer machen und driften, aber nicht davonfahren; gewinnbar bleiben. Kein leicht/mittel/schwer, sondern Gegner der eigenen Klasse, mehrere Rennen je Klasse.

## Umgesetzt
- **36 neue Straßenrennen, 6 je Klasse** (`src/neuwelt/klassenrennen.js`), 530 bis 2800 m; die 20 alten Straßenrennen der neuen Welt sind ersetzt. Gassen, Tunnel Allee 16, Galerie 31, Plateau, Kleeblätter; vier Rundkurse mit 2 Runden (`laps`).
- **Rennlinie** (`src/rennlinie.js`): Fahrbahn-Mitte im 1-m-Raster, Breite links/rechts (an Wänden mehr Luft), Ideallinie mit wenig Krümmung, Kurvenliste, Tempo-Profil.
- **Gegner** (`src/gegner.js`): 18 Fahrer mit Stil (Lieblingsspur, Tür zumachen, Drängeln, Drift-Anteil). Echte Fahrphysik, nur Gas/Bremse/Lenkung/Handbremse. Ausscheren und Überholen, Platz lassen, Verkehr ausweichen, Drift in engen Kurven (echt, nicht nur Optik; driftet der Spieler viel, driften sie auch mehr).
- **Tempo-Anpassung:** Jeder Gegner hat einen schwankenden Wunschabstand zum Spieler. Vorn: früher vom Gas (bis −20 %). Hinten: höchstens +14 % Drehmoment und +3 % Kurventempo. Im letzten Drittel schmilzt der Vorsprung, unter Druck verbremsen sie sich mal. Über Rennen hinweg: `state.raceForm` 0,93–1,04 (Sieg macht sie schneller, Niederlage langsamer).
- **Autos:** `buildMatch` (`src/klassen.js`) baut Gegner mit demselben Leistungsindex; der Favorit fährt dasselbe Modell wie der Spieler. Auch die Drag-Gegner sind jetzt so stark wie das eigene Auto, ohne Stufen-Namen.
- **Karte:** weiter 3 Angebote, jetzt 2 Straßenrennen der eigenen Klasse (nicht gewonnene zuerst) + Drift oder Drag; Klassenwechsel tauscht sie aus. Siege und Bestzeiten im Spielstand (`raceWins`, `raceBest`). Am Treffpunkt parken die Gegner dieses Rennens.
- Schmale Strecken sind auch vom Gegenverkehr frei (`traffic.setClear` versteht jetzt `null` als Lücke). Reifenspuren und Rauch der Gegner in `main.js`.
- **Nebenbei behoben:** Szene-Autos (Verfolgungsjagden) waren seit `9ac349f` unsichtbar, weil ein Kommentar `scene.add` mit auskommentiert hatte (`src/szene.js`).

## Gemessen
- `scripts/strecken/klassen.mjs`: alle 36 Strecken liegen auf der Fahrbahn, keine Wand im Weg.
- `scripts/strecken/rennsim-alle.sh 3 0.58` (108 Rennen, Bot als Spieler): 51 % Siege, 90 % der Zeit ein Gegner näher als 20 m, 7,4 Positionswechsel je Rennen, Driftwinkel im Mittel rund 31°. Kontakte sind häufig (10–25 je Rennen, meist leicht).
- Im Spiel: 2 Rennen bis ins Ziel, 2 teilweise in Echtzeit, keine Konsolenfehler. Bild: `bilder/2026-12-23-klassenrennen.jpg`.

## Offen
- Mit einem Bot abgestimmt, nicht mit Julius' Fahrweise: Schwierigkeit über `GRIP` und `wish` in `gegner.js`.
- In Klasse S+ kommt etwa alle 1–3 Rennen ein Gegner von der Strecke ab und wird zurückgesetzt.
- Alte Welt (`racepool.js`) nutzt die neuen Gegner, hat aber noch die alten Strecken ohne Klassen.

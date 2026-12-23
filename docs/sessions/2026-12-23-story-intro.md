# 2026-12-23 – Story: Intro, Tutorial-Rennen, Radiostimme

## Gewünscht
- Beim ersten Start keine Autowahl, sondern eine Radiostimme, die mit einem redet; man selbst hat auch eine Stimme. Radio klingt nach Radio, die eigene nicht.
- Leicht getunter Mercedes, erstes Rennen = Tutorial (Gas, Bremse, Kamera …), man fährt selbst, sieht die Story aber immer perfekt.
- Freund links neben einem, per Funk („das Rennen wird ultra krass“). Eine Gang rammt den Freund, das Auto explodiert vor einem. Danach passiert dasselbe einem selbst, man wird ohnmächtig (Bild dunkel/hell, schwarz, Flackern).
- Radiostimme hat einen aufgenommen (man sieht sie nie), schenkt ein Auto, Wahl zwischen zwei. Danach begleitet sie einen, schlägt je nach Level Rennen vor und kommentiert Ereignisse.

## Umgesetzt (src/story/)
- `zeilen.json`: alle Texte und Figuren (Voss = Radio, Du, Milo, Krähe). `stimmen/*.mp3`: Aufnahmen (Piper), siehe docs/sounds.md.
- `funk.js`: Warteschlange, Untertitel, Klangwege (radio/funk/direkt), Knacken und Rauschen, Musik und Motor werden beim Sprechen leiser. Läuft über update(dt), pausiert mit dem Spiel.
- `schiene.js`: glatte Strecke in Fahrbahnmitte; Autos mit Streckenmeter + seitlichem Versatz; sucht Hauswände für den Unfall.
- `intro.js`: Radio einschalten → Anfahrt mit Kamerafahrten → Startlinie → Tutorial (Spieler fährt selbst, Milo/Krähen per Gummiband, bei ~100 km/h abgeregelt) → Unfall (feste Regie, Zeitlupe) → Ohnmacht → Garage mit Autowahl. Der Unfall beginnt spätestens auf der Brücke (Orte: `ORTE` in intro.js), damit immer eine Hauswand da ist.
- `begleiter.js`: Stufen nach Ruf (8/25/55), Vorschlag etwa alle 2–3 Minuten (kurz → mittel → lang, jedes 4. Mal Drift bzw. Drag), setzt Angebot und Route; Ereignisse über `melde(name)`.
- Alte Spielstände: kein Intro, Voss kommentiert ab dem jetzigen Ruf. Intro ansehen: „Neues Spiel“ (löscht den Spielstand).
- Pause: Regler „Stimmen“.

## Geprüft
- `tools/storytest.js` spielt das Intro im Zeitraffer durch und klebt Bildbögen. Geprüft mit normalem Fahrer, Vollgas-Fahrer und einem, der nur geradeaus fährt; Überspringen; Autowahl; Begleiter auf mehreren Stufen; Handyformat 812 × 375.

## Offen
- Stimmen hat noch niemand angehört, nur per Spracherkennung geprüft.
- Am echten Handy noch nicht gehört/gespielt.
- Fortsetzung der Story (die Krähen als Gegner, Rache für Milo) gibt es noch nicht, nur Andeutungen.

## Nachtrag (gleiche Session)
- Gewünscht: Zeitlupe (z. B. Explosion), unterschiedliche Kameraperspektiven, Rennen Strand → Galerie → Hochhäuser, bessere Stimmen.
- Umgesetzt: neue Strecke, `kinoFahrt()` (kurze Kamerafahrt mitten im Rennen, Auto fährt so lange allein), `fest()`/`drohne()`/`nah()`/`hinter()` als Kamera-Bausteine, Zeitlupe über `this.zeit`, `leute()` blendet Fußgänger vor der Kamera aus. Uhrzeit wandert in der Galerie von 16:45 auf 16:18, sonst ist die Häuserschlucht zu dunkel.
- Test: `T.bisUnfall()` springt direkt zum Unfall.

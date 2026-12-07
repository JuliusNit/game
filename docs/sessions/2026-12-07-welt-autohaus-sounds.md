# Session 2026-12-07 (5) – Große Welt, Autohaus, Tuning-Shop, feinere Autos, Sounds

## Wünsche
1. „Vergrößere die Map, füge einen Highway mit breiteren gebogenen Straßen hinzu, auf den man auf- und abfahren kann, NPCs, Ampeln, größere vierspurige Straßen und eine Zugstrecke mit Gleisen, mehr Freifläche um die Stadt mit Wüste auf der einen und Hügeln plus Bäumen mit Driftstraßen auf der anderen Seite, die sich auf den Berg schlängeln.“
2. Tuning-Teile nicht in der Garage kaufen, sondern im Tuning-Laden (reingehen, anklicken, kaufen). Garage-Upgrades bleiben in der Garage. Ein Autohaus mit anderen Modellen. Autos noch feiner, damit optische Unterschiede erkennbar sind. Bessere Sounds (Hupe, Schaltgeräusche). Unterbodenbeleuchtung soll schön aussehen, nicht nur ein Kasten.
3. Auf der Karte etwas antippen: verpixelte Linie mit kürzester Route. Durch den Kreis fahren = Auftrag erledigt.
4. Neue Grundregel: alle Änderungen auch in der README speichern; CLAUDE.md mit allen Regeln anlegen.

## Umgesetzt
- **Welt 640 × 640 m** (`src/world.js` neu): Stadt 6 × 6 Blöcke in der Mitte, Außenring und Mittelachsen vierspurig mit Spurlinien und Zebrastreifen. Fluss mit Brücken.
- **Highway:** Ring um die Stadt auf einem 3-m-Damm, 4 Spuren, Leitplanken, Laternen. Vier Zubringer mit Rampe und acht geschwungene Auffahrten.
- **Westen:** Wüste mit Dünen, roten Tafelbergen, Kakteen und großem Driftplatz (Kreise markiert).
- **Osten:** Berg mit Wald (Tannen), Serpentine mit vier Kehren bis zum Gipfelplateau, kurvige Abfahrt (Touge) zurück zum Highway. Leitplanken dort, wo es runtergeht.
- **Norden:** Bahnstrecke mit feinen Gleisen, Zug mit Lok und 3 Wagen (fährt hin und her), Bahnhof, Bahnübergang mit Schranken und Blinklicht, Zughorn. Zug schiebt Autos weg.
- **Ampeln** an allen Stadtkreuzungen (Phasen versetzt), Verkehr hält bei Rot. 30 Stadtautos (verschiedene Karosserien) + 14 Highway-Autos. Verkehr hupt, wenn man im Weg steht.
- **Fußgänger** (26) laufen auf den Gehwegen rund um die Blöcke in Spielernähe und springen zur Seite, wenn ein Auto kommt.
- **Navi** (`src/nav.js`): A* auf 2-m-Raster der Straßen. Ziel auf großer Karte antippen (nochmal antippen = löschen). Pixel-Linie auf Mini- und großer Karte, leuchtende Punkte auf der Straße. Auch für Aufträge (grün/rot). Ziel- und Auftragskreise lösen beim Durchfahren aus, egal wie schnell.
- **Tuning-Shop:** einziger Ort zum Kaufen von Teilen, Felgen (neu: Stahl, 5-Speichen, Mesh, Deep Dish) und Lack. Antippen zeigt das Teil am eigenen Auto auf der Bühne. Werkzeugstufe der Garage schaltet bessere Teile frei.
- **Garage:** Tab „Auto“ zum Wechseln der eigenen Autos und Einbauen gekaufter Teile, Tab „Garage“ für Einrichtung.
- **Autohaus** (neuer Ort, lila): Drehteller-Showroom mit 5 Modellen: Pixel Kompakt, Ranger Pickup, Kaze S Coupé, Thunder V8, Veloce GT. Eigene Masse, Leistung, Grip, Gewichtsverteilung. Einbau und Lack werden pro Auto gemerkt.
- **Automodelle** (`src/carModel.js` neu): Karosserie aus Form-Profilen, Spielerauto mit 16 Voxeln pro Meter (doppelt so fein), Verkehr 8 pro Meter. Türfugen, Griffe, Sicke, Spiegel, Tankdeckel, Seitenblinker, modell-typische Scheinwerfer/Rückleuchten/Grills, Kennzeichen, runde Auspuffrohre, Felgen mit Bremsscheibe und Sattel, Reifenprofil. Bodykit, Haubenhutze, Flügel und Widebody sichtbar.
- **Unterbodenbeleuchtung:** weicher Lichtschein auf dem Boden (Textur), LED-Leisten an den Schwellern, zwei echte Lichtquellen, leichtes Pulsieren.
- **Sound** (`src/audio.js`): Hupe (Lenkradmitte oder H), Motor mit Obertönen, Auspuffrauschen und V8-Blubbern, Schalten mit Zündunterbrechung, Klacken, Zwischengas, „Brapp“ beim sequenziellen Getriebe, Abblasventil beim Turbo, Zughorn, Verkehrshupen.
- Pixel-Modus rendert jetzt mit 420 statt 300 Pixel Höhe, damit die feineren Autos sichtbar bleiben.
- README: Abschnitt „Änderungen“, CLAUDE.md mit allen Grundregeln.

## Offen / Ideen
- Leistung am echten Handy prüfen (Welt ist ca. 1,5 Mio. Dreiecke, Sichtweite per Nebel begrenzt). Bei Rucklern ⚙️ „Schnell“ nutzen.
- Straßen am Berg haben 1-m-Stufen (Voxel); evtl. später Rampen-Blöcke.
- Fußgänger können noch nicht über die Straße gehen, Polizei reagiert nicht auf rote Ampeln.
- Julius will Modell-Datenbanken anbinden; Import von .vox-Modellen (MagicaVoxel) wäre der nächste Schritt.

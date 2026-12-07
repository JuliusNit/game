# Kernidee – Voxel Drift City (Arbeitstitel)

_Stand: 2026-12-07 (Fahrphysik: Drift nur per Handbremse) · wird nach jeder Session aktualisiert_

## In einem Satz
Ein Handyspiel in einer Welt aus Voxeln (3D-Pixeln), in dem man in einer Stadt lebt, Autos tunt und driftet, mit Jobs Geld verdient und damit Auto und Garage hochrüstet – legal oder kriminell.

## Säulen
1. **Autos & Tuning:** Mehrere Automodelle (Autohaus), jedes mit eigenem Charakter. Motor, Getriebe, Turbo, Federung, Reifen, Felgen, Beleuchtung/Neon, Bodykits, Lack. Jedes Teil ändert Optik **und** Fahrverhalten. Teile kauft man im Tuning-Shop, eingebaut wird in der Garage.
2. **Fahren & Driften:** Third-Person-Kamera. Driften startet nur per Handbremse (einmal antippen + lenken), sonst fährt das Auto normal mit Grip. Im Drift halten Gas und Lenkung den Winkel, die Vorderräder lenken selbst gegen; Gas weg = Auto fängt sich. Driften bringt Punkte und etwas Geld.
3. **Garage als Zuhause:** feste Kameraansicht. Startet billig (Backstein, eine Glühbirne). Kosmetische Upgrades (Poster, Licht, Boden, Wände, Sofa, Gym-Ecke) und Werkstatt-Werkzeug. Werkzeug-Stufe schaltet bessere Tuningteile frei.
4. **Läden sind echte Orte:** vor dem Laden in den Kreis fahren, aussteigen, hineingehen. Innen (feste Kamera) einkaufen bzw. Bankgeschäfte.
5. **Stadt & Welt:** Voxel-Stadt mit vierspurigen Straßen, Ampeln, Verkehr und Fußgängern, umgeben von Highway-Ring, Wüste mit Driftplatz, Berg mit Serpentinen und Bahnstrecke. Die Welt ist aus Blöcken, aber Straßen steigen als glatte Schrägen an (keine Treppenstufen), damit sich Fahren und Driften flüssig anfühlen. Navi per Karte. Läden, Banken. Legale Jobs (Lieferungen) oder Mafia-Aufträge (mehr Geld, Polizei jagt einen). Ruf steigt oder sinkt (vom „Niemand“ zur „Stadtlegende“ oder zum „Paten der Unterwelt“).
6. **Polizei:** verfolgt einen nach Straftaten. Abhängen oder festgenommen werden (Bargeld weg, Bankgeld sicher).

## Look
- **Alles ist Pixel/Voxel:** Spielerautos mit 0,0625 m (sehr fein, Details wie Türfugen und Felgen sichtbar), Laternen, Pflanzen, Deko, Brückengeländer, Leitplanken und die ganze Garage-Einrichtung mit 0,125 m, Gebäude und Boden mit passenden 8×8-Pixel-Texturen. Auch die Bedienoberfläche ist Pixel-Stil.
- Kamera schräg von oben hinter dem Auto, nicht flach von hinten.
- Stimmung: Himmel mit Wolken, Schatten, fließender Tag-Nacht-Zyklus (Morgen- und Abendrot, Laternen, Scheinwerfer, Neon).
- Jahreszeiten (je 3 Spieltage, 1 Tag = 20 Minuten): Baumblüte, Sommergrün, Herbstlaub, Schnee und kahle Bäume. Wetter je Tag (klar, bewölkt, Regen, Schneefall).
- Die Garage bleibt bewusst klein und billig am Anfang (Julius findet sie so gut).

## Steuerung (Handy, quer)
- Links: Gas, Handbremse, Bremse/Rückwärts. Gas und Bremse sehen aus wie echte Pedale; das Gaspedal ist stufenlos (Finger weiter oben = mehr Gas).
- Rechts: Lenkrad, das man mit dem Daumen im Kreis „kurbelt“. Loslassen = Rückstellung zur Mitte; im Drift lenken die Vorderräder automatisch gegen.

## Technik (aktuell)
- Web-Prototyp mit Three.js + Vite, läuft im Handy-Browser. Alles prozedural per Code (keine externen Modelle), Sounds per WebAudio synthetisch.
- Spielstand im Browser (localStorage), noch keine Datenbank.
- Doku-Regeln: Session-Zusammenfassung in docs/sessions/, Kernidee hier, alle Änderungen in README.md („Änderungen“). Steht auch in CLAUDE.md.
- Später möglich: als App verpacken (z. B. Capacitor) oder auf eine Engine (Godot/Unity) umsteigen, wenn das Konzept steht.

## Offene Fragen / Ideen
- Testmodus „unendlich Geld“ ist aktuell an (zum Ausprobieren).
- Verkehrsregeln für den Spieler (Blitzer, rote Ampel = Polizei?), Fußgänger über die Straße.
- Modelle aus Datenbanken (.vox / MagicaVoxel) importieren, sobald Julius sie anbindet.
- Fahrverhalten am echten Handy feinjustieren (Lenkrad-Empfindlichkeit, Drift-Assistent).
- Rennen/Events auf Driftplatz und Bergstraße.
- Wetter aufs Fahren wirken lassen (Schnee/Regen = weniger Grip), Events je Jahreszeit (z. B. Winter-Drift).

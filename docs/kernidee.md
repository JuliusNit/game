# Kernidee – Voxel Drift City (Arbeitstitel)

_Stand: 2026-12-07 (große Welt, Autohaus, Tuning-Shop) · wird nach jeder Session aktualisiert_

## In einem Satz
Ein Handyspiel in einer Welt aus Voxeln (3D-Pixeln), in dem man in einer Stadt lebt, Autos tunt und driftet, mit Jobs Geld verdient und damit Auto und Garage hochrüstet – legal oder kriminell.

## Säulen
1. **Autos & Tuning:** Mehrere Automodelle (Autohaus), jedes mit eigenem Charakter. Motor, Getriebe, Turbo, Federung, Reifen, Felgen, Beleuchtung/Neon, Bodykits, Lack. Jedes Teil ändert Optik **und** Fahrverhalten. Teile kauft man im Tuning-Shop, eingebaut wird in der Garage.
2. **Fahren & Driften:** Third-Person-Kamera. Handbremse leitet Drifts ein, Driften bringt Punkte und etwas Geld.
3. **Garage als Zuhause:** feste Kameraansicht. Startet billig (Backstein, eine Glühbirne). Kosmetische Upgrades (Poster, Licht, Boden, Wände, Sofa, Gym-Ecke) und Werkstatt-Werkzeug. Werkzeug-Stufe schaltet bessere Tuningteile frei.
4. **Läden sind echte Orte:** vor dem Laden in den Kreis fahren, aussteigen, hineingehen. Innen (feste Kamera) einkaufen bzw. Bankgeschäfte.
5. **Stadt & Welt:** Voxel-Stadt mit vierspurigen Straßen, Ampeln, Verkehr und Fußgängern, umgeben von Highway-Ring, Wüste mit Driftplatz, Berg mit Serpentinen und Bahnstrecke. Navi per Karte. Läden, Banken. Legale Jobs (Lieferungen) oder Mafia-Aufträge (mehr Geld, Polizei jagt einen). Ruf steigt oder sinkt (vom „Niemand“ zur „Stadtlegende“ oder zum „Paten der Unterwelt“).
6. **Polizei:** verfolgt einen nach Straftaten. Abhängen oder festgenommen werden (Bargeld weg, Bankgeld sicher).

## Look
- **Alles ist Pixel/Voxel:** Spielerautos mit 0,0625 m (sehr fein, Details wie Türfugen und Felgen sichtbar), Laternen, Pflanzen und Deko mit 0,125 m, Gebäude und Boden mit passenden 8×8-Pixel-Texturen. Auch die Bedienoberfläche ist Pixel-Stil.
- Kamera schräg von oben hinter dem Auto, nicht flach von hinten.
- Stimmung: Himmel mit Wolken, Schatten, Tag/Nacht mit Laternen, Scheinwerfern und Neon.
- Die Garage bleibt bewusst klein und billig am Anfang (Julius findet sie so gut).

## Steuerung (Handy, quer)
- Links: Gas, Handbremse, Bremse/Rückwärts.
- Rechts: Lenkrad, das man mit dem Daumen im Kreis „kurbelt“. Loslassen = Rückstellung, im Drift automatisch Richtung Gegenlenken.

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
- Fließender Tag-Nacht-Zyklus, Rennen/Events auf Driftplatz und Bergstraße.

# Kernidee – Voxel Drift City (Arbeitstitel)

_Stand: 2026-12-08 (Musik im 2000er-Rennspiel-Stil, Hupen nur bei Provokation) · wird nach jeder Session aktualisiert_

## In einem Satz
Ein Handyspiel in einer Welt aus Voxeln (3D-Pixeln), in dem man in einer Stadt lebt, Autos tunt und driftet, mit Jobs Geld verdient und damit Auto und Garage hochrüstet – legal oder kriminell.

## Säulen
1. **Autos & Tuning:** Echte Autos der 60er bis 90er (Supra, Skyline R34, RX-7, NSX, Silvia S14, 964, E24, 190 E, Mustang) mit recherchierten Serienwerten, die im Spiel nachgemessen stimmen. Start: Wahl zwischen Ford F-150 (stark, robust, mehr Lieferlohn) und Mazda MX-5 (leicht, schnell, Drifter). Autohaus sortiert von schwach nach stark mit Balkendiagrammen. Jeder Serienmotor ist ein Voxel-Modell in echten Farben, sichtbar unter der offenen Haube; Upgrades (Stage 1/2, Motor-Swaps bis V10 und V12, Turbos, Kompressor, Auspuff) tauschen das Teil sichtbar aus, Preis nach Leistungsgewinn. Motor, Getriebe, Turbo, Federung, Reifen, Felgen, Beleuchtung/Neon, Bodykits, Lack. Jedes Teil ändert Optik **und** Fahrverhalten. Auto-Modelle: Karosserien in allen Achsen rund, Details wie Scheinwerfer und Lufteinlässe als echte Vertiefungen mit getöntem Glas (Voxel für Voxel als Raster, nie schwarz aufgemalt). Teile kauft man im Tuning-Shop (das Auto steht dort frei auf einer hochgefahrenen Hebebühne und wird mit dem Finger in alle Richtungen gedreht, die Kamera steht fest), eingebaut wird in der Garage. Reifen kommen auch mit ganz tiefem Fahrwerk nie durch die Kotflügel.
2. **Fahren & Driften:** Third-Person-Kamera. Driften startet nur per Handbremse (einmal antippen + lenken), sonst fährt das Auto normal mit Grip. Im Drift halten Gas und Lenkung den Winkel, die Vorderräder lenken selbst gegen; Gas weg = Auto fängt sich. Driften bringt Punkte und etwas Geld. Zusammenstöße sind echte Physik (Masse, Drehimpuls, Reibung): Heck-Treffer drehen Autos, Verkehr wird weggeschoben, der Zug reißt alles mit. Auf dem Highway fahren LKW; Tanklaster explodieren beim Rammen ab 50 km/h oder wenn man sie anschießt (Schuss nach vorn aus dem Auto).
3. **Garage als Zuhause:** feste Kameraansicht. Startet billig (Backstein, eine Glühbirne). Kosmetische Upgrades (Poster, Licht, Boden, Wände, Sofa, Gym-Ecke) und Werkstatt-Werkzeug. Werkzeug-Stufe schaltet bessere Tuningteile frei.
4. **Läden sind echte Orte:** vor dem Laden in den Kreis fahren, aussteigen, hineingehen. Innen (feste Kamera) einkaufen bzw. Bankgeschäfte.
5. **Stadt & Welt:** Ebenerdige Voxel-Stadt mit echter Straßenhierarchie (Boulevards mit begrüntem Mittelstreifen, Alleen, Straßen, Gassen), Ring mit runden Ecken, Diagonale vom Ring über den Sternplatz bis zum Fluss (mit dreieckigen Blöcken), drei Kreisverkehren mit Denkmal (Obelisk, Gründer-Statue, Brunnen), Aussichtsturm, Bahnhof mit Uhrturm. Ein Fluss läuft tief eingeschnitten durch die Stadt, im Hafenbecken breit, mit Kaimauern und Uferpromenaden; der Hafenboulevard überquert ihn auf einer großen Hängebrücke (Pylone 40 m hoch, Maßstab einer echten Großbrücke, eigener Stil). Ein Stelzen-Highway (Fahrbahn 9 m über der Straße) schneidet die Nordost-Ecke ab, läuft außen um die halbe Stadt und verschwindet an beiden Enden in der Felswand; Anschlussstellen nach echtem Vorbild mit einspurigen Rampen und Verzögerungs-/Beschleunigungsstreifen: eine Trompete (Schleife und Bogenrampe) im Südwesten, eine Kleeblatt-Schleife als Ausfahrt Süd, eine 90°-Abfahrt im Osten direkt auf den Ring, eine Auffahrt am Hafenboulevard und eine Ausfahrt zur Wüstenpiste; die Zubringer unterqueren den Highway und münden mit Kreuzungen ins Stadtnetz; jede Rampe beginnt ebenerdig neben bzw. am Ende der Straße, nie als Platte über der Fahrbahn. Alle Brücken (auch die Hängebrücke) sind befahrbar und zu Fuß begehbar. Straßen überschneiden sich nicht, Kreuzungen sind saubere Flächen. Rundherum Wüste mit Canyon, Driftplatz, Berg mit Serpentinen und Bahnstrecke. Häuser in vielen Bauarten (Altbau, Büro, Plattenbau, Loft, Laden, Reihenhaus, Parkhaus) mit Türen, Schaufenstern, Balkonen, Gesimsen, Markisen. Die Welt ist aus 1-m-Blöcken mit 16-px-Texturen, Straßen steigen als glatte Schrägen an. Navi per Karte: zoom- und verschiebbar, Orte als weiße 16×16-Pixel-Symbole ohne Hintergrund (Garagentor, Auto, Bank mit Säulen, Schraubenschlüssel, Pistole, Koffer …), Antippen setzt das Ziel. Die Minikarte zeigt nur Orte, die wirklich in ihrem Ausschnitt liegen, und zeichnet in echter Bildschirmauflösung. Läden, Banken. Legale Jobs (Lieferungen) oder Mafia-Aufträge (mehr Geld, Polizei jagt einen). Ruf steigt oder sinkt (vom „Niemand“ zur „Stadtlegende“ oder zum „Paten der Unterwelt“).
6. **Polizei:** verfolgt einen nach Straftaten (z. B. Tanklaster sprengen, auf Polizei schießen). Abhängen oder festgenommen werden (Bargeld weg, Bankgeld sicher).

## Look
- **Alles ist Pixel/Voxel:** Feste Regel: Alles hat die Auflösung des Spielerautos, 16 Voxel pro Meter (0,0625 m); große Flächen bekommen Pixel-Texturen in derselben Auflösung, gröber nur als Detailstufe in der Ferne. Umgesetzt: Spielerautos, Motoren und Tuningteile, die ganze Garage, alle Laden-Innenräume mit Personal, die Spielfigur und Fußgänger, Läden außen (3D-Schilder, Schaufenster), Welt-Texturen (16 px/m), Straßenmarkierungen, Fassadendetails, Laternen, Straßenmöbel, Pflanzen, Geländer, Ampeln, Zug, Schilderbrücken; Verkehr und Polizei nah in 16 Voxel/m. Das 1-m-Weltgitter bleibt (Kollision, Leistung) und bekommt seine Feinheit über Texturen und feine 3D-Deko. Offene Reste: docs/objekte-aufloesung.md. Auch die Bedienoberfläche ist Pixel-Stil.
- Kamera schräg von oben hinter dem Auto, nicht flach von hinten.
- Stimmung: fließender Tag-Nacht-Zyklus. Sonne und Mond sind flache 2D-Pixelscheiben, die Sonne geht im Osten auf und im Westen unter. Bei Auf- und Untergang glüht der Horizont rot, Voxel-Wolken (ziehen je nach Wetter auf und ab) leuchten rot, die ganze Stadt liegt in rotem Licht mit langen Schatten nach Sonnenstand. Nachts Laternen, Scheinwerfer, Neon, Sterne.
- Jahreszeiten (je 3 Spieltage, 1 Tag = 20 Minuten): Baumblüte, Sommergrün, Herbstlaub, Schnee und kahle Bäume. Wetter je Tag (klar, bewölkt, Regen, Schneefall).
- Die Garage bleibt bewusst klein und billig am Anfang (Julius findet sie so gut).

## Steuerung (Handy, quer)
- Links: Gas, Handbremse, Bremse/Rückwärts. Gas, Bremse und Handbremse sind Pixel-Art wie das Lenkrad (Pedale und Hebel); das Gaspedal ist stufenlos (Finger weiter oben = mehr Gas).
- Rechts: Lenkrad, das man mit dem Daumen im Kreis „kurbelt“. Loslassen = Rückstellung zur Mitte; im Drift lenken die Vorderräder automatisch gegen.
- Zu Fuß (🚶-Knopf / E = aussteigen): rechts ein Knopf im großen Kreis zum Laufen, links der SCHUSS-Knopf. Geschossen wird nur zu Fuß, mit der Waffe aus dem Waffenladen (Magazin + Vorrat, Nachladen, Munition im Laden). Läden kann man zu Fuß direkt betreten. Wischen auf dem Bildschirm dreht und neigt die Kamera.
- Leben: 100 Punkte. Angefahren werden, Explosionen, Stürze und harte Unfälle kosten Leben, man erholt sich langsam; bei 0 wacht man neben dem Auto wieder auf (kein Game Over).

## Technik (aktuell)
- Web-Prototyp mit Three.js + Vite, läuft im Handy-Browser. Alles prozedural per Code (keine externen Modelle). Sounds per WebAudio; Motor, Turbo und Fehlzündungen aus kurzen echten Aufnahmen (Pixabay, docs/sounds.md): eigener Klang für 4-, 6-Zylinder, V8, V10, V12, jeder Auspuff klingt hörbar anders (Serie gedämpft bis Straight Pipe laut mit Knallern).
- Musik: eigene Stücke im Stil der 2000er-Rennspiele, ohne Gesang, live synthetisiert (src/music.js). Schwerpunkt Liquid Drum'n'Bass (Garage ruhig, beim Fahren energischer, wird mit dem Tempo intensiver), dazu instrumentaler Nu-Metal; harter DnB/Nu-Metal bei Polizeijagden; Big Beat selten; Hip-Hop und Electro-House bewusst nicht. Punk-Rock ist für spätere Rennen vorgesehen.
- Verkehr verhält sich wie echte Fahrer: gehupt wird nur, wenn der Spieler provoziert (im Weg stehen, schneiden, rammen).
- Spielstand im Browser (localStorage), noch keine Datenbank.
- Doku-Regeln: Session-Zusammenfassung in docs/sessions/, Kernidee hier, alle Änderungen in README.md („Änderungen“). Steht auch in CLAUDE.md.
- Später möglich: als App verpacken (z. B. Capacitor) oder auf eine Engine (Godot/Unity) umsteigen, wenn das Konzept steht.

## Offene Fragen / Ideen
- Musik: Punk-Rock-Stücke für Rennen; Lautstärke-Regler; Musik am echten Handy abhören (Bass auf Handylautsprechern, Rechenlast).
- Testmodus „unendlich Geld“ ist aktuell an (zum Ausprobieren).
- Verkehrsregeln für den Spieler (Blitzer, rote Ampel = Polizei?), Fußgänger über die Straße (Zebrastreifen sind schon da).
- Verkehr auch über die Highway-Rampen fahren lassen; mehr Gebäudedichte in der Innenstadt; Schilder mit echtem Text.
- Modelle aus Datenbanken (.vox / MagicaVoxel) importieren, sobald Julius sie anbindet.
- Fahrverhalten am echten Handy feinjustieren (Lenkrad-Empfindlichkeit, Drift-Assistent).
- Rennen/Events auf Driftplatz und Bergstraße.
- Schadensmodell (Beulen, abfallende Teile) auf die neue Stoßphysik aufsetzen; Leben/Schaden für den Spieler bei Explosionen.
- Schießen ausbauen: Zielen nach oben/unten, Polizei schießt zurück, Fußgänger reagieren auf Schüsse, Krankenhaus/Heilung kaufen.
- Wetter aufs Fahren wirken lassen (Schnee/Regen = weniger Grip), Events je Jahreszeit (z. B. Winter-Drift).

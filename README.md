# Voxel Drift City

Prototyp eines Handy-Autospiels: Voxel-Stadt, Driften, Tuning, Garage, Jobs und Polizei.
Läuft im Browser (Three.js), auf dem Handy quer halten.

## Starten

```bash
npm install
npm run dev          # Entwicklungsserver (auch im WLAN erreichbar, Adresse steht im Terminal)
npm run build        # Build nach dist/ (wird per GitHub Actions auf GitHub Pages veröffentlicht)
npm run build:single # eine einzige HTML-Datei nach dist-single/
```

## Steuerung

- **Handy:** links GAS und BREMSE, beide stufenlos (Finger weiter oben = stärker). Ganz oben auf der Bremse (gelb-orange Streifen) blockieren die Hinterräder: ein Tipp dort + lenken = Drift. Im Stand fährt die Bremse rückwärts. Rechts das Lenkrad: Daumen im Kreis bewegen, um es zu drehen. Loslassen = Lenkrad dreht von selbst zurück (im Drift Richtung Gegenlenken).
- **Hupe:** Mitte des Lenkrads antippen (PC: H).
- **Navi:** Minikarte antippen, dann auf der großen Karte ein Ziel antippen. Eine Pixel-Linie zeigt die kürzeste Route. Durch den Kreis fahren = angekommen bzw. Auftrag erledigt.
- **PC:** W/S Gas/Bremse, A/D lenken, Leertaste = Bremse ganz oben (Drift), H Hupe, R zurücksetzen, N zum Abend/Morgen vorspulen, J nächste Jahreszeit, M nächstes Musikstück, Enter losfahren.
- **Musik:** 🎵-Knopf schaltet die Musik an/aus (wird gespeichert).
- **Uhr:** oben links (Uhrzeit, Jahreszeit, Wetter). Antippen = nächste Jahreszeit (zum Testen).

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/voxel.js` | Voxel-Mesher (Flächen-Culling, Ambient Occlusion, Farbrauschen) und Greedy-Mesher für feine Modelle |
| `src/geo.js` | Grundmaße (Stadtniveau, Highway-Höhe, Fluss), Straßenklassen, Rauschen, Pfade |
| `src/citygen.js` | Straßennetz (Hierarchie, Ring, Diagonale, Kreisverkehre), Straßengraph, Stelzen-Highway mit Rampen |
| `src/world.js` | Prozedurale Welt (640 × 640 m) auf zwei Ebenen (Boden + Highway-Deck): Gelände, Fluss, Brücken, Wüste, Bahn-Viadukt |
| `src/dragstrip.js` | Drag-Strecke (Leitwände, Tribünen, Start-/Zielbrücke, Drag-Club-Halle) und Baumarkt |
| `src/streetrace.js` | Straßenrennen (grüne Kreise, 3–4 Autos, Route durch die Stadt) und Drift-Strecken (lila Kreise) |
| `src/driftcourse.js` | Drift-Strecken: Pylonen-Parcours (Driftplatz), Kreisel-Runden (Sternplatz), Voxel-Pylonen, Tore |
| `src/markericon.js` | Schwebende Pixel-Symbole über Marker-Kreisen (16 Voxel/m) |
| `src/dragrace.js` | Drag-Rennen: Tuner-Treff, Rennangebot mit Wette, Ladebildschirm, Startampel, Gegner, Auswertung |
| `src/military.js` | Panzer, Militär-LKW, Polizei-Hubschrauber (16 Voxel/m) |
| `src/dragprops.js` | Feine Deko der Drag-Strecke: Zuschauer, Startampel, Boxen, Flutlicht, Reifen, Paletten |
| `src/parkprops.js` | Brunnen, Café-Tische, Kiosk, Spielplatz in Parks und Höfen |
| `src/buildings.js` | Grundstücke, Haustypen mit Fassaden, Parks, Plätze, Denkmäler, Aussichtsturm, Hängebrücke, Bahnhof, Läden |
| `src/blocks.js` | Block-Arten, Palette, Fassaden-Elemente (Türen, Schaufenster, Fenster) |
| `src/textures.js` | Pixel-Textur-Atlas 16 px/m mit Fassaden-Overlays |
| `src/roadmarks.js` | Feine Straßenmarkierungen, Bordsteine, Gullys, Zebrastreifen, Haltelinien |
| `src/landmarks.js` | Statue, Brunnen, Bahnhofsuhr, Tragseile der Hängebrücke, Highway-Pfeilerköpfe, Schilderbrücken |
| `src/worldfx.js` | Gleise, Zug, Bahnübergang, Ampeln, Fußgänger, Kakteen |
| `src/time.js` | Spieluhr: Uhrzeit, Tagesphasen, Jahreszeiten, Sonnenstand, Tageslänge |
| `src/seasons.js` | Jahreszeiten-Werte (Gras, Laub, Blüten, Schnee), Wetter pro Tag, Regen-/Schnee-/Laub-Partikel |
| `src/nav.js` | Navi: kürzeste Route über das Straßennetz (A*, zwei Ebenen: Boden und Highway) |
| `src/traffic.js` | Stadtverkehr auf dem Straßengraphen (Spuren, Abbiegen, Kreisverkehre, Ampeln) und Highway-Verkehr |
| `src/interior.js` | Innenräume (Bank, Tuning-Shop, Möbelhaus, Autohaus, Waffenladen): Kamera, Auto, Teile, Waffen |
| `src/interiorRoom.js` | Raum + Einrichtung der Läden und Spielfigur (`buildPerson`) in 16 Voxel/m |
| `src/pixelfont.js` | 5×7-Pixelschrift für 3D-Buchstaben (Schilder, Leuchtschrift) |
| `src/props.js` | Feine Deko in 16 Voxel/m: Laternen, Bäume, Büsche, Bänke, Fassadendetails (Gesimse, Balkone, Markisen, Vordächer, Tanks, Schilder), Schaufenster + Schilder der Läden |
| `src/carModel.js` | Autos aus Form-Profilen, 0,0625-m-Voxel (Spieler) bzw. 0,125 m (Verkehr), 5 Modelle + Verkehrsmodelle |
| `src/car.js` | Fahrphysik (Einspurmodell, Schräglauf, Traktionskreis, Getriebe, Turbo, Kompressor, Nitro) |
| `src/trucks.js` | LKW-Modelle (Koffer-LKW, Tanklaster) in 16 Voxel/m, ausgebrannter Zustand |
| `src/weapons.js` | Waffen: Werte (Schaden, Feuerrate, Reichweite, Streuung) und Voxel-Modelle in 16 Voxel/m |
| `src/explosion.js` | Explosionen (Feuerball, Rauch, Trümmer, Lichtblitz, brennendes Wrack), Leuchtspur und Funken beim Schießen |
| `src/physics.js` | Stoßphysik: Autos als Kästen, Impuls mit Masse/Drehimpuls/Reibung (Auto, Verkehr, Zug, Wände) |
| `src/tuning.js` | Autos (Autohaus), Teile, Felgen, Lacke, Garagen-Einrichtung, Spielstand (localStorage) |
| `src/garage.js` | Garage mit fester Kamera |
| `src/controls.js` | Touch-Lenkrad und Tasten |
| `src/audio.js` | Sounds: Motor und Turbo-Pfeifen aus echten Aufnahmen (`src/sounds/`), eigener Klang je Motor, Auspuff und Turbo (`ENGINE_SOUND`, `EXHAUSTS`, `TURBO_SOUND`); Knaller, Turbo-Flattern, Nitro-Rauschen, Schalten, Hupe, Zug, Reifen, Sirene synthetisch |
| `src/music.js` | Prozedurale Musik im Stil der 2000er-Rennspiele ohne Gesang (Liquid DnB, Rollers, DnB, Nu-Metal, Big Beat), Szene und Tempo steuern Stück und Intensität |
| `src/main.js` | Spielablauf, HUD, Jobs, Polizei, Minikarte |
| `src/partsModel.js` | Motoren und Tuningteile als Voxel-Modelle (Turbos, Kompressoren, Luftfilter, Nitro-Flaschen, Auspuffe, Fahrwerk) |
| `src/neuwelt/layout.js`, `src/neuwelt/welt.js` | Neue Welt: Layout (Wasser, Straßen, Kreisel, Rampen, Sprungpunkte) und Generator mit Kachel-Streaming |
| `tools/neuwelt.html` | Flug-Ansicht der neuen Welt (Einzeldatei: `npx vite build -c vite.neuwelt.config.js`) |
| `tools/karteneditor.html` | Karten-Editor für die neue, 4× größere Karte (Straßen, Zug, Wasser zeichnen; speichert `docs/karte/layout.json`) |
| `tools/carview.html` | Prüfansicht: Auto mit Teilen aus 6 Winkeln rendern (`setCar(car, teile, kofferraumOffen, zoom)` in der Konsole) |

Doku: [Kernidee](docs/kernidee.md) · [Sessions](docs/sessions/)

## Änderungen

- 2026-12-10 – **Neue Welt, Runde 2:** Erhöhte Stadt größer (x 262–545) und läuft ringsum sanft aus, nur über der Galerie bleibt die harte Kante; Kreisel 7/5 und Straße 14 nach z 268 in eine ebene Mulde. 14 neue Gassen zwischen den großen Straßen. Autobahnanschlüsse rund zum Driften mit 10 m breiten Rampen: Kleeblatt 26 (3 Viertel), Kleeblatt 8 (Nordhälfte), Trompeten an 7 und 6 (Boulevard 6 trifft den Highway jetzt rechtwinklig bei x 360). Brücken 5 und 11 einen Meter höher (Durchfahrt ≥ 4,2 m überall).
- 2026-12-10 – **Neue Welt (1280 × 1280 m) nach Julius' Skizze, Flug-Ansicht:** Eigenes Modul `src/neuwelt/` (das Spiel nutzt noch die alte Karte). Nur Wasser, Hafen und Straßen: Meer mit Strand im Westen, Hafenbecken mit Betonkaimauern, Fluss als natürliches Kanal-V mit Seitenarm nach Süden. Straßen nach Hierarchie, begradigt und rechtwinklig, mit fünf Kreisverkehren und aufgefüllten Querstraßen (Blöcke mindestens 2 × 2 Häuser). Highway auf Stelzen mit runden Ecken; nur die Boulevards 7, 8, 19/26 und 6 haben Auffahrten, alle anderen Straßen laufen darunter durch. Brücken entstehen automatisch, wo eine Straße Wasser kreuzt: Steinbögen, Brücke 5 groß mit 28-m-Bögen, 21 und 33 als Balkenbrücken. Galerie 31 mit drei Spuren unter der erhöhten Stadt, zum Fluss offen mit Pfeilern; auf dem Dach eine Straße. Allee 16 ab dem Knick im Tunnel bis zur 10, oben läuft das Straßennetz weiter. Bahn vom Hafen erhöht als Ziegel-Viadukt durch die Stadt, ab Straße 22 ebenerdig. Landstraßen 33/34 rund zwischen Feldern. Flug-Ansicht `tools/neuwelt.html` mit Sprungpunkten und Minikarte, Welt wird in 32-m-Kacheln gestreamt.
- 2026-12-10 – **Karten-Editor und Welt-Streaming:** Neues Werkzeug `tools/karteneditor.html` (mit `npm run dev` unter http://localhost:5173/tools/karteneditor.html): Fläche 1280 × 1280 m (4× die alte Karte), Straßen nach Hierarchie (Highway, Boulevard, Allee, Straße, Gasse, Landstraße), Zugstrecke und Wasser, jeweils als gerade Linien oder mit Pinsel; Einrasten an Punkten, Linien und 5-m-Raster, Auswahl mit Art/Form/Ebene/Notiz, Punkte verschieben, Rückgängig, alte Karte zur Orientierung einblendbar. „Speichern“ schreibt `docs/karte/layout.json` (Dev-Server), sonst Export/Import als Datei. Die Welt baut ihre 32-m-Mesh-Kacheln jetzt per Streaming nur im Umkreis der Sichtweite und gibt weit entfernte wieder frei: beim Start 215 statt 400 Kacheln, halb so viele Eckpunkte im Grafikspeicher; bei der großen Karte bleibt das etwa gleich statt 4×.
- 2026-12-10 – **Handy schneller und stabiler:** Die Kamera zeichnet nur noch bis zum Nebelende (dahinter war eh alles Nebelfarbe), Wolken bleiben trotzdem sichtbar. Auf Touch-Geräten im Auto Schattenkarte 1024 statt 2048, zu Fuß volle 2048. Absturzschutz: verliert das Handy die Grafik, wird gewartet und notfalls nach 4 s mit gesichertem Spielstand neu geladen statt schwarz zu hängen.
- 2026-12-10 – **Hologramm = Auto auch bei Nitro, Fahrwerk, Getriebe, Licht:** Nitro-Flaschen, Federbeine und Getriebe kommen am Auto und im Hologramm aus derselben Bau-Funktion in 32 Voxel/m (vorher getrennt gebaut, das Flaschen- und Getriebe-Hologramm war eigentlich 16 Voxel/m). Federn als durchgehende Spirale um den Dämpfer. Ganzer Unterboden in 32 Voxel/m: Ölwanne mit Rippen, Getriebe mit Glocke, Rippen und Ölablass, Kardanwelle mit Gelenken, Differenzial mit Deckel und Achsrohren, Tank mit Spannbändern. Licht-Hologramm zeigt die echte vordere Ecke des Autos mit Scheinwerfer (und Neon), Neon-Leiste 24 und Sprühdose 32 Voxel/m.
- 2026-12-10 – **Aufladung und Ansaugung fein und echt hohl:** Turbo-Hologramme ohne blaue Schläuche und ohne Ladeluftkühler-Kasten, Druckdose klein und rund. Roots-Lader neu in 32 Voxel/m (Adapterplatte, Chromgehäuse mit gerundeten Kanten, Rippen, Schraubenreihen, Riemenscheibe); 4-71/6-71-Hutzen echt hohl mit Unterlippe und dunklem Laderzugang, 6-71 mit zwei Drosselklappen; 8-71 mit zwei Vergasern mit je vier offenen Bohrungen. Schraubenlader mit Längsrippen und hohler Drosselklappe, Zentrifugal-Lader mit hohlem Ansaugmund und Alu-Druckrohr. Ansaugung: Luftkasten mit Deckelrand, Rippen, Klammern und hohlem Schnorchel (Tauschfilter: rote Falten in der Fuge), Kaltluft als poliertes Alu-Rohr mit Silikonmuffen und Pilzfilter, Ansaugtrompeten hohl bis zur Drosselklappe auf einer Alu-Leiste mit Gestänge. Gilt im Hologramm und am Motor im Auto.
- 2026-12-10 – Reifen runder: bei allen Reifen außer Drift fehlt an beiden Schulterkanten die äußerste Pixelreihe.
- 2026-12-10 – **Auspuff am Auto wie im Hologramm (32 Voxel/m):** Endrohre am Auto und im Hologramm haben jetzt dieselben Maße und denselben Aufbau (polierter Rand, Rohr, Spannschelle, hohl mit Ruß, Kanone gold→lila→blau). Vorher waren sie am Auto nur 8–10 cm dick, bei 32 Voxel/m ein Klotz ohne Loch. Die Leitung unter dem Auto (rundes Rohr mit Schweißnähten, am Krümmer angelaufen, Kat, ovale Töpfe mit Naht und Etikett) ist jetzt auch 32 Voxel/m statt einer flachen 24er-Platte; Bodenfreiheit unverändert.
- 2026-12-10 – **Reifen sehen je Sorte anders aus, Felgenrand abgesetzt, Bremssättel als Tuning:**
  - Reifen: Serie grobes Profil + grauer Flankenring, Sport feines Pfeilprofil + weiße Flankenschrift, Drift komplett schwarz und glatt, Semislicks fast glatt mit zwei Rillen + gelber Flankenschrift.
  - Felgen: der äußerste Felgenring sitzt einen Pixel tiefer als Felgenfront und Reifenflanke, dadurch ist klar, wo die Felge aufhört. Hinter der Front sieht man das Felgenbett.
  - Neues Teil „Bremsen“ (Fahrwerk): Serie (1 Kolben, grau), Sport (4 Kolben, rot, +8 % Bremskraft), Rennsport (6 Kolben, gelb, geschlitzte Scheibe, +16 %), Big Brake Kit (8 Kolben, orange, gelochte Scheibe, +25 %). „Sattelfarbe“ mit 13 Farben, kostenlos. Der Sattel hängt am Achsschenkel: lenkt mit, dreht aber nicht mit; die Scheibe dreht mit. Sichtbar durch die Felge, mit Schriftzug ab Sport.
  - Prüfansicht: `wheelShots([...])` in tools/carview.js rendert Rad-Nahaufnahmen (auch gedreht).
- 2026-12-10 – **Garage: Auto fährt immer gerade vorwärts rein und steht genau auf dem Stand.** Beim Einfahren stehen die Vorderräder gerade (der Schau-Lenkeinschlag kommt erst, wenn das Auto steht, beim Rausfahren gehen sie wieder gerade). Nach einem Neustart in der Garage (Tod bei Verfolgung, Spielstart) stand das Auto bisher draußen vor dem Tor, weil die Position vom letzten Rausfahren übrig blieb; jetzt wird es immer auf die Bühne gesetzt.
- 2026-12-09 – **Kofferraum geht bei Nitro auf:** Wählt man in der Garage Nitro, klappt der Kofferraumdeckel (samt Flügel/Spoiler) wie die Motorhaube auf und man sieht die Flaschen; beim Verlassen geht er wieder zu. Pickup unverändert (Flaschen auf der Ladefläche).
- 2026-12-09 – Einstellungen (Fahrwerk-Feineinstellung) haben im Tuning einen eigenen Knopf „Einstellen“ neben Leistung / Fahrwerk / Optik. Im Garage-Menü und unter Fahrwerk sind sie raus. Zurück führt aus den Einstellungen wieder ins Tuning.
- 2026-12-09 – **Motoren fein nachgebaut, Turbo + Kompressor = „Aufladung“, Bodykit in Einzelteilen, Hologramme wie am Auto:**
  - Alle Motoren in 32 Voxel/m neu: Ölwanne mit Rippen, Block mit Schürze und Verstärkungsrippen, Kopfdichtung, Nockenwellendeckel mit zwei Buckeln und Zündspulen (DOHC) bzw. rundem Deckel mit Querrippen, gebogene Ansaugrohre in den Sammler mit Drosselklappe, Einspritzleiste, Einzelrohr-Krümmer (ab Stage 2 angelaufen), Steuerdeckel mit Nockenwellen-Buckeln, Riemenantrieb mit Lichtmaschine, Servopumpe, Klima, Ölfilter, Peilstab, Motorlager, Getriebeflansch. V-Motoren mit schrägen Bänken, Boxer mit feinen Kühlrippen und Gebläse, Wankel mit Scheibenstapel.
  - Turbos: Druckdose mit Stellstange, Ölleitungen, Schelle; Pilzfilter fein mit 16 Falten.
  - „Schwebende Rechtecke“ weg: Ladeluftkühler hängt jetzt per Schlauch am Turbo, Auspuff-Flansch rund mit Ohren, Luftfilter sitzen an einer Drosselklappe statt an einem Sammler-Klotz.
  - Turbo und Kompressor sind eine Kategorie „Aufladung“ (nur eins von beiden), neues Turbo-Schnecken-Symbol. Alte Spielstände werden umgerechnet.
  - Bodykit-Set kauft man im Laden; es schaltet Front, Schweller, Heck und Kotflügel als Einzelteile frei (Flügel ist nie dabei). Eingebaut wird jedes Teil einzeln, Teile verschiedener Sets lassen sich mischen.
  - Hologramm = Teil am Auto: Front, Schweller, Heck, Kotflügel und Flügel werden aus dem Auto ausgeschnitten (24 Voxel/m); Endrohre, Nitro-Flaschen und Federbeine sind am Auto jetzt 32 Voxel/m wie im Laden.
- 2026-12-09 – **Drift-Wertung wird zur Drift-Strecke:** Statt 60 s in einer Zone fährt man jetzt eine abgesteckte Strecke. **Driftplatz:** Pylonen-Parcours (223 m, 7 m breit, 2 Runden, 100 s): Start im Osten, Slalom um 3 Pylonen, Haarnadel West, voller Kreis (Donut) um eine Pylone, Haarnadel Ost. **Sternplatz-Kreisel:** 3 Runden auf dem Ring in Verkehrsrichtung (75 s). 10 bzw. 6 lila Tore (lila Pylonen + lila Linie) müssen der Reihe nach durchfahren werden, die nächsten zwei sind sichtbar, lila Punkte zeigen die nächsten 60 m. Pylonen sind echte Voxel (16/m, orange mit weißen Bändern), umgefahrene fliegen weg und bleiben liegen. Wertung: Drift-Punkte (Tempo × Winkel × Kette) nur auf der Strecke, Abzug 300 je Pylone, 600 je verpasstes Tor, 400 je Verlassen der Strecke (über 5 s daneben = Abbruch), Zeitbonus 60 je übrige Sekunde; Medaille nur bei geschafften Runden. Strecke ist während der Wertung verkehrsfrei (`Traffic.setClear`). Neue Datei `src/driftcourse.js`.

- 2026-12-09 – **Radlauf wieder eng in Serienform, Reifen taucht beim Tieferlegen unter den Kotflügel, schaut aber nie durch:** Sichtbare Radlauf-Öffnung bei Serienhöhe mit 3 cm Luft (statt 6 cm). Hinter der Außenhaut ist das Radhaus bis zum tiefsten Fahrwerk samt Wanken/Nicken frei. Kotflügel über dem Rad so hoch, dass die runde Schulter die Reifenoberkante deckt. Neu `steerVis`: Das Modell rechnet mit den echten Reifen-Voxeln aus, wie weit die Vorderräder sichtbar einlenken dürfen, ohne durch die Haut zu stoßen (ganz tiefe Autos lenken sichtbar weniger ein, wie echte tiefe Autos). Geprüft: 11 Autos × Kits 0–6 × Serie/ganz tief × Wanken/Nicken × Lenkeinschlag, 0 sichtbare Durchstöße.
- 2026-12-09 – **Polizei mit Lebenspunkten, Sterne nur noch für Schüsse, Rampenwagen ohne Hängenbleiben:**
  - Fahndungssterne gibt es nur noch fürs Beschießen und Zerstören von Polizeiautos und fürs Töten von Polizisten. Rammen von Polizeiautos und Unfälle während der Jagd geben keine Sterne mehr.
  - Einsatzfahrzeuge haben Lebenspunkte (Streife 12, dicker Streifenwagen 16, SWAT 22, Militär-LKW 30, Panzer 48; ein Pistolentreffer = 1, Rakete = 12) und explodieren bei 0: Feuerball, Druckwelle, Crew daneben stirbt mit, +1 Stern. Tanklaster-Explosionen beschädigen Polizeiautos auch. Polizisten haben weiter Lebenspunkte (2, SWAT/Militär 4) und sterben bei 0.
  - Zivilisten und zivile Autos bleiben unverwundbar (nur der Tanklaster explodiert).
  - Autotransporter: Die Kollisionsbox beginnt erst dort, wo das Deck mehr als 30 cm über dem Wagenboden liegt (`CARRIER_STEP` in `src/traffic.js`). Die flache Rampe hinten blockiert nie mehr; die Optik ist unverändert. Gemessen: Vorher blieben 6 von 15 schrägen oder seitlich versetzten Anfahrten an der Rampe hängen, jetzt keine mehr.

- 2026-12-09 – **Hologramme laufen in die beste Ansicht hinein:** Felgen, Reifen und Auspuff starten 20° vor der Direktansicht und drehen nach ca. 0,5 s genau frontal auf Felgenseite bzw. Endrohre.

- 2026-12-09 – **Autohaus zum Wischen, Hologramme starten in bester Ansicht:** Im Autohaus ist die Liste rechts weg: nur das Auto auf dem Drehteller (dreht sich langsam von allein), unten eine Leiste mit allen Werten und dem Kaufen-Knopf, oben links „Zurück“. Nach links/rechts wischen (oder Pfeile/Pfeiltasten) = nächstes/voriges Auto, das Auto gleitet seitlich raus und das nächste rein. Teile-Hologramme fangen bei jedem neuen Teil neu an zu drehen und starten in der besten Ansicht: Felgen und Reifen frontal auf die Felgenseite, Auspuff von hinten auf die Endrohre.

- 2026-12-09 – **Reifen schauen nie mehr durch die Karosserie, Radlauf mit mehr Luft:** Ursache: Wanken und Nicken waren einzeln auf 2,5 cm begrenzt, zusammen ergaben sie an der Radecke bis 5 cm, und der eingetauchte Reifen (Radlauf in Serienform) stieß beim Fahren durch Kotflügel und Haube. Jetzt: Wanken + Nicken zusammen höchstens 2,5 cm; der Radlauf lässt das Rad beim tiefsten Fahrwerk mit 6 cm Luft frei (vorn 3,5 cm mehr für den Lenkeinschlag), bei Serienhöhe mindestens 6 cm rundum; die oberste Kotflügel-Lage liegt ganz über dem Radlauf; Bodykit-Schweller enden mit Abstand zum Rad. Geprüft per Messskript: 11 Autos × alle Kits × Serie/ganz tief × Wanken/Nicken × Lenkeinschlag – keine Berührung der Außenhaut.

- 2026-12-09 – **Straßenrennen: Route frei von Verkehr in Fahrtrichtung:** Sobald ein Straßenrennen startet, fährt auf der ganzen Route kein Verkehr mehr in Rennrichtung; Gegenverkehr bleibt. Autos, die schon drauf sind, werden abseits (über 80 m vom Spieler) neu eingesetzt, an Kreuzungen biegt niemand mehr in Rennrichtung auf die Route ein. Nach dem Rennen fließt der Verkehr wieder normal (`Traffic.setClear` in `src/traffic.js`).

- 2026-12-09 – **Neue Repo-Regel 9: Cache-Lesen klein halten:** In `CLAUDE.md` steht jetzt, wie Claude-Sessions Token sparen (Aufrufe bündeln, gezielt lesen, kurze Ausgaben, Renders als ein Rasterbild, breite Suche per Subagent, neue Aufgabe in neuer Session).

- 2026-12-09 – **Testlink zeigt immer den neuesten Stand:** Neue Regel 8 in `CLAUDE.md`: nach jedem Push auf `main` wird der Build als neue Version desselben Testlinks veröffentlicht. Neues Skript `scripts/publish-testlink.sh` holt `main`, baut die Einzeldatei und legt sie im Projektordner ab. Testlink auf Stand `c94900e` (Sounds Teil 2) gebracht.

- 2026-12-09 – **Sounds Teil 2: Turbo-Flattern wie echt, kein Elektro-Ton, neue V10/V12-Aufnahmen:** Turbos flattern jetzt mit einem langen ersten Ton und danach längeren „tu-tu-tu“, die etwas schneller und tiefer werden (kleine Lader hell „ti“, T42 tief „TUUU – TU – TU“). Der „Raumschiff“-Ton im Hintergrund kam aus dem Synth-Motor (reine Sägezahn-Töne) und bei den 4-Zylindern zusätzlich aus einem Pfeifton des Prüfstands in der Aufnahme: der Synth ist ~15 dB leiser, der Pfeifton ist herausgefiltert. V10 und V12 klangen nach Wind (die V10-Hochdreh-Aufnahme hatte nur 15 % Motor-Obertöne): neue Aufnahmen (Lamborghini, Aventador SVJ) mit 70–82 % Motor-Obertönen, außerdem lauter (Vollgas −19 statt −24 dB).

- 2026-12-09 – **Kotflügel über dem Rad rund statt eckig:** Über dem Rad wurde der Kotflügel auf volle Breite gezwungen (damit er den Reifen seitlich abdeckt) – und zwar nach der Schulter-Rundung, die dadurch dort verloren ging: harte Ecke zwischen Oberseite und Flanke. Jetzt kommt erst die Mindestbreite, dann die Rundung. Außerdem haben alle Autos statt der 45°-Fase eine runde Schulter (Radius 14 cm, Supra behält ihre eigene). Reifen bleiben auch ganz tief abgedeckt.

- 2026-12-09 – **Radlauf in Serienform, Motoren gleich hoch, Fahrwerk bewegt nur die Räder:** Der sichtbare Radlauf hat jetzt die Serienform (Serienfahrwerk), die Karosserie behält über dem Rad ihre Rundung. Beim Tieferlegen taucht der Reifen hinter die Außenhaut des Kotflügels (innen ist Platz bis zum tiefsten Fahrwerk, die Oberfläche bleibt mindestens 5 cm über dem Reifen). Alle Motoren eines Autos (Serie und Swaps) sitzen auf derselben festen Einbauhöhe, so hoch, dass der größte noch unter die Haube passt; Fahrwerk und Motorwahl verschieben ihn nicht mehr, oben wird nichts mehr abgeschnitten (nur die von oben unsichtbare Ölwannen-Unterseite, damit 3 cm Bodenfreiheit bleiben). Unterboden-Teile (Auspuff, Tank) hängen fest an der Karosserie. Die Federbein-Köpfe stachen durch die Haube (graue Klötze, beim Tieferlegen schwarze Löcher) – sie bleiben jetzt im Radhaus.

- 2026-12-09 – **Sounds: keine Pups-Knaller mehr, jeder Motor, Auspuff und Turbo klingt eigen:** Die Fehlzündungs-Knaller waren Aufnahmen, die zufällig tiefer abgespielt wurden und lange nachklangen (eine begann sogar mit anschwellendem Rauschen) – das klang wie Pupsen. Jetzt ist jeder Knall kurz und hart (Knack + Wumms, nach 0,07 s vorbei). Serienauspuff: keine Knaller und keine Flammen mehr. Nitro: ein Knall beim Zünden, dann Gasrauschen statt Dauerknattern. Alle 14 Motoren haben einen eigenen Klang (Bass, Resonanz, Rauheit, Unrundheit, z. B. blubbernder Ford-V8, hohler Porsche-Boxer, Honda mit VTEC-Umschalten, sägender Wankel). Alle 8 Auspuffe klingen eigen (vorher klangen 5 davon wie Serie). Jeder Turbo pfeift in eigener Tonhöhe und flattert eigen („tu-tu-tu“: T25 hell und schnell, T42 tief und langsam, Biturbo doppelt, T28 mit Abblasventil).

- 2026-12-09 – **Autolampen leuchten selbst, zwei Rücklicht-Quellen:** Die Pixel von Scheinwerfern, Rückleuchten und Blinkern sind ein eigenes Leucht-Material ohne Abdunkelung durch das Tonemapping. Die Scheinwerfer-Pixel haben die Farbe der eingebauten Lampe: Halogen deutlich gelblich, Xenon kalt weiß, LED fast reinweiß (helle Kerne jeweils etwas heller). Auch die bisher grauen Linsen in den Raster-Scheinwerfern (190 E, S14, 964, R34, Supra) leuchten jetzt. Hinten gibt es statt einer roten Lichtquelle in der Heckmitte zwei, je eine genau an der Mitte jeder Rückleuchte, direkt vor der Leuchte: zwei Lichtflecken statt einer rot gefluteten Heckwand.

- 2026-12-09 – **Fix fehlende Voxel-Reihen und Farbstreifen an den Autos, Bodykits passen sich jedem Auto an:** Ursache der fehlenden Reihen: Bauteile wurden in Schritten von 1/24 m gesetzt; weil 1/24 als Kommazahl nicht exakt ist, landeten zwei Schritte in derselben Zelle und eine Reihe blieb leer. Der Zellindex rechnet jetzt mit Toleranz. Dazu: die Dachkante geht stetig in Front- und Heckscheibe über (keine Stufe mehr), der Entenbürzel sitzt ohne Luftspalt auf dem Heck, einzelne schwebende Voxel werden angeschlossen oder entfernt, kantige Overfender reichen bis zum Schweller. Streifen: die aufgemalte Zierlinie in Zweitfarbe an der Flanke (und die Supra-Seitenlinie) ist weg, Türfugen und der schwarze Unterkanten-Streifen bleiben auf der Serienkarosserie und laufen nicht mehr über Bodykit-Schweller, Fugen und Linien sind genau 1 Voxel breit. Bodykit-Sets setzen jetzt je Spalte an der echten Nase bzw. am echten Heck des jeweiligen Autos an und laufen oben bündig hinein (kurze/lange Überhänge, flache oder hohe Fronten); Endplatten, Diffusor und Endrohr-Ausschnitte wandern mit.

- 2026-12-09 – **Bodykit-Sets:** Neue Kategorie „Bodykit-Set“ (Garage → Optik, Tuning-Shop) mit 6 kompletten Sätzen, die auf alle Autos passen: Street (rund), Drift eckig (90er), Aero-Skulptur, Overfender-Kit, Super Silhouette, Time-Attack GT. Ein Set formt Front- und Heckstoßstange komplett neu: eigenes Profil von unten nach oben (Wölbung, Lippenstufen, Keil-Splitter), Ecken rund, gefast oder eckig, Stoßstange dünn oder massiv. Dazu Schweller mit eigenem Querschnitt (rund, kastig, gestuft, flache Planke), Kotflügel (gebördelt, Widebody, kantige Backen, genietete Overfender) und ein passender Flügel. Alle Öffnungen sind echte Löcher mit Tiefe: Ladeluftkühler- und Gittermund, Seiteneinlässe mit stehenden Lamellen, runde Nebelscheinwerfer, Kiemen hinter dem Vorderrad, Lufteinlass im Schweller, Ausschnitte um die Endrohre, Diffusor mit Finnen. Die Innenwände der Löcher sind dunkel (Schatten). Einzelteile (Lippe, Splitter, Flügel, Kotflügel) lassen sich weiter dazu kombinieren. Gegner bei Drag- und Straßenrennen fahren teils auch mit Sets.

- 2026-12-09 – **Fix fehlende Blöcke an Start- und Zielbrücke:** Die Welt wird in 32-m-Abschnitten gezeichnet, deren Höhe bisher nach der Boden-Ebene bemessen wurde. Bauteile über der Fahrbahn (Brückenträger, Pfostenspitzen) zählen dort absichtlich nicht als Boden und wurden deshalb abgeschnitten. Jetzt merkt sich die Welt je Spalte den höchsten echten Block, und der Abschnitt wird bis dorthin gezeichnet.
- 2026-12-09 – **Autotransporter mit Sprungrampe, Drag-Fixes:** Neue LKW-Art im Verkehr (Highway und Stadt, je ein Drittel der LKW): Autotransporter (16,5 m mit Rampe, 16 Voxel/m) mit heruntergelassener Rampe hinten, ansteigendem Oberdeck, kleiner Schanze überm Fahrerhaus und einem geladenen Auto auf dem Unterdeck. Rampe und Deck sind befahrbar, auch während der LKW fährt (man wird mitgenommen, beim Absprung kommt sein Tempo dazu). Vorn springt man schräg nach oben ab; Sprungpunkte nach Weite, Flugzeit und Höhe (Anzeige während des Flugs, Geld = Punkte / 5, bei Bruchlandung nichts). Drag-Rennen: nach dem Rennen (Sieg, Niederlage, Frühstart) steht man wieder bei der Crew, wo man gestartet ist; die Kamera steht am Start tief hinter dem Auto (Ampel komplett im Bild) und schwenkt mit steigendem Tempo nach oben.
- 2026-12-09 – **Checkpoints als Linie, 2 Sterne nach Straßenrennen:** Checkpoints sind jetzt eine grüne Linie quer über die Fahrbahn (nur Bordstein bis Bordstein, Mittelstreifen überbrückt) mit einer Flagge an jedem Ende; das Ziel ist grün-weiß kariert. Durchfahren zählt in Fahrtrichtung über die ganze Breite. Nach dem Straßenrennen hat man 2 Fahndungssterne.
- 2026-12-09 – **Rennen auf der Karte, Checkpoints:** Im Straßenrennen steht die ganze Strecke als grüne Linie auf Minimap und großer Karte (und als Punkte auf der Straße). Checkpoints etwa alle 120 m als schwebende grüne Flaggen ohne Ring, müssen der Reihe nach abgefahren werden (sichtbar sind immer die nächsten zwei), die letzte ist das Ziel. In der Drift-Wertung ist der Rand der Zone eine lila Linie auf der Karte.
- 2026-12-09 – **Schwebende Symbole schlichter:** Flagge und Kurvenstraße über den Kreisen jetzt nur noch in der Farbe des Bodenrings, ohne Scheibe dahinter und ohne Kontur (2 Voxel tief, 16 Voxel/m).
- 2026-12-09 – **Straßenrennen und Drift-Wertung:** Drei grüne Kreise (schwebende Pixel-Zielflagge) an breiten Straßen: Gegner-Gruppe wählen (Locker 3 Autos/400 €, Ernst 4 Autos/2.000 €, Profi 4 Autos/6.000 € Einsatz), Ladebildschirm, Startaufstellung, Countdown, dann quer durch die Stadt zur Zielflagge (grüne Navi-Route). Gegner fahren die Route und bremsen vor Kurven, Platz und Reststrecke werden angezeigt. Sieger kassiert alle Einsätze, Platz 2 bekommt seinen zurück. Zwei lila Kreise (schwebende Pixel-Kurvenstraße) am Driftplatz und am Sternplatz-Kreisel: 60 s Drift-Wertung in der Zone, Punkte aus Tempo × Winkel × Kette, Anstoßen kostet die Kette, Medaillen (Bronze/Silber/Gold) mit Bonusgeld, Bestwert wird gespeichert. Der Drag Club hat jetzt ein Ampel-Symbol. Neue Dateien src/streetrace.js und src/markericon.js.
- 2026-12-09 – **Drag-Strecke umgebaut (16 Voxel/m):** Neue Startampel mit runden Linsen, Blenden, Vorstufen-/Stufen-Birnchen und den Schildern „PRE STAGE“ / „STAGE“, Lampen zeigen zu den Fahrern, im Rennen leuchten genau die Linsen (bei Frühstart nur Rot auf deiner Spur). Reifenwände aus gestapelten Reifen an beiden Seiten statt Betonwand, rot-weiße Randstreifen, Trennung in der Mitte (erst Leitplanke, dann Betonschutzwand). Tribünendach und Dachstützen entfernt.
- 2026-12-09 – **Drag-Rennen:** Im Fahrerlager vor dem Drag Club stehen fünf Tuner mit getunten Autos (zufällige Teile, Lack, Felgen), Leute tanzen, aus den Boxen wummert ein Beat (leiser mit Abstand). Im lila Kreis (Symbol: Zielflagge) fragt man nach einem Rennen: drei Gegner (Locker 500 €, Ernst 2.500 €, Profi 8.000 €) mit vorausberechneter Bestzeit, daneben deine eigene. Gegner wählen → Ladebildschirm → beide Autos an der Startlinie, die Startampel in der Mitte leuchtet (Vorstufe, Stufe, 3× Gelb, Grün). Gas vor Grün = Frühstart, Rotlicht, verloren. Zeit läuft ab Grün; Auswertung mit Zeit über 201 m, Reaktion und Endtempo, Gewinn oder Verlust der Wette, Ruf steigt beim Sieg. Neue Datei src/dragrace.js.
- 2026-12-09 – **Polizei nach Sternen (bis 5):** 1 Stern Streifenwagen (Festnahme wie bisher), 2 Sterne dazu dicke Streifenwagen (Pickup), 3 Sterne Polizei-Hubschrauber (kreist über dir, Schütze in der Tür, nachts Suchscheinwerfer; unter Brücken/Viadukt/Tunnel sieht er dich nicht), 4 Sterne SWAT-Transporter, 5 Sterne Militär: LKW mit Bord-MG und Kampfpanzer mit drehbarem Turm, der Granaten schießt. Ab 2 Sternen halten die Einsatzwagen neben dir an, die Besatzung steigt aus und schießt; fährst du weg, laufen sie zurück zum Auto. Polizei fährt jetzt über das Straßennetz zu dir statt geradeaus in Häuser. Einsatzkräfte kann man erschießen oder überfahren, Panzer, LKW und Hubschrauber mit der Panzerfaust zerstören. Wer lange gejagt wird, bekommt alle 45 s einen Stern mehr. Stirbst du während einer Fahndung, wachst du in der Garage auf: Bargeld weg, Bankgeld bleibt, Auto steht da. Sterne steigen beim Rammen nur noch, wenn du selbst rammst. Neue Datei src/military.js (Panzer, Militär-LKW, Hubschrauber in 16 Voxel/m).
- 2026-12-08 – **Karten-Umbau (nach Julius' Skizze):** Der Berg im Osten ist weg, dort liegt jetzt ein neues Viertel mit Straßen und Häusern (K8/L8) und die **Drag-Strecke** (K2–L7): 201 m gerade Strecke mit Start- und Zielbrücke, Startampel, Leitwänden, Markierungen, Reifenstapel am Ende, zwei überdachten Tribünen voller Zuschauer und Flutlicht; bei J2 die Halle **„DRAG CLUB“** mit Fahrerlager und Musikboxen, daneben ein Zuschauerparkplatz. Der Highway endet jetzt am Hafenplatz: Er senkt sich auf den Boden und geht in die Straße nach Norden über (Verkehr kehrt vorher außer Sicht um). Die Bahn biegt an der alten Kreuzung nach Süden ab und fährt auf einem 17 m hohen **Viadukt** auf Pfeilern durch die Stadt, über den Highway und im Süden in die Felswand. **Baumarkt** auf C8 mit Parkplatz und Paletten. Grünflächen belebt: großer Brunnen mit Café-Tischen im Park, kleine Brunnen, Café-Ecken und Spielplätze (Schaukel, Rutsche) in Höfen. Neues Werkzeug `tools/mapgen.mjs` zeichnet die Karte mit Planquadraten nach `docs/karte.png`.
- 2026-12-08 – **Feine Felgen:** Räder der Spielerautos sind jetzt 3× feiner gerastert (48 Voxel/m, Ausnahme von der 16-Voxel-Regel, von Julius erlaubt). Alle 11 Felgen zeigen dadurch echte, spiegelsymmetrische Speichen; Deep Dish und Dreiteiler haben den Stern echt vertieft hinter dem Chrom-Horn. Verkehr und Polizei unverändert.
- 2026-12-08 – **Detailliertere Teile und mehr Felgen:** Auspuffe sind jetzt echte hohle Rohre (Endrohre offen, innen Ruß), mit Flansch und Schrauben, Schweißnähten, Gummi-Aufhängern, Anlauffarben am Krümmer (Gold, Bronze, Blau), Topf mit Endkappen und Etikett; Kanone, Hochrohre und Zoomies oben offen und angelaufen. Turbo: offener Ansaugstutzen mit sichtbarem Verdichterrad. Nitro-Flasche: Etikett, roter Streifen, Ventil mit rotem Handrad, Manometer, blauer Anschluss, Stahlflex-Leitung. Gewindefahrwerk: blau eloxierter Dämpfer, Gewindehülse, roter Federteller, Domlager mit Stehbolzen. Getriebe: Schraubenkranz, Ablassschraube, Schaltmanschette, roter Kugelknauf beim Sequenziellen. Pilzfilter mit Falten und Chrom-Schelle. Im Tuning-Shop wird das angetippte Teil nur noch nach vorn gezogen, drehen tut nur das Hologramm. Felgen: 6 neue Formen (6-Speichen, Y-Speichen, Vielspeichen, Turbofan, Moon-Disc, dreiteilig mit Nieten und vertieftem Stern), alle spiegelsymmetrisch; dazu **Felgenfarbe** in 12 Farben (Garage → Fahrwerk → Felgenfarbe).
- 2026-12-08 – **Viele neue Tuningteile**, im Tuning-Shop in Gruppen (Motor, Fahrwerk, Karosserie, Licht): Luftfilter (Serie, Sportfilter, offener Pilz, Ansaugbrücke mit Einzeltrichtern, Cold-Air), Turbos von T25 bis T42 durch die Haube und Biturbo (mit Blow-off-Ventil, externem Wastegate und Ladeluftkühler), Kompressoren in Stufen (Zentrifugal, Schraube, Roots 6-71 und 8-71 durch die Haube mit Hutze), Nitro mit 5- bis 2×15-lb-Flaschen im Kofferraum oder auf der Pickup-Ladefläche (Taste N oder NOS-Knopf, blaue Flamme, Spülventil-Wolke). Auspuffe: Doppelrohr, Quad, mittig, Kanone, seitlich, hochstehende Stacks und Zoomies. Federn einzeln mit Tiefe und Farbe, Gewinde- und Luftfahrwerk; Sturzstreben, Spurplatten, Lenkwinkel-Kit und Pro-Achse schalten in der Garage Regler frei (Höhe, Härte, Sturz vorn/hinten, Spurplatten, Radstand). Bodykit einzeln kombinierbar: Frontlippe/Splitter, Seitenschweller, Heckschürze/Diffusor, Kotflügel (Widebody, angeschraubte Overfender mit Nieten), Heckflügel (Entenbürzel bis Swan-Neck und Doppeldecker), Hauben (Lufteinlässe, Hutze, Carbon). Lack & Neon: Lackart (Metallic, Perleffekt, Candy, Chrom, matt), Folien (Rennstreifen, Seitenstreifen, Flammen, Startnummer, zweifarbig, Tarnfolie, Karo-Haube, Carbon-Dach) mit Akzentfarbe. Spielstand wird automatisch umgestellt. Alles steckt in der Tuning-Leiste der Garage (neue Kacheln unter Leistung/Fahrwerk/Optik, Regler unter Fahrwerk → Einstellungen) und im Teileladen (Kacheln für jede Teileart unten, Hologramm zeigt das Teil). Neues Prüfwerkzeug `tools/carview.html` rendert ein Auto aus 6 Winkeln.
- 2026-12-08 – Handbremse und Bremse zu einem Pedal zusammengelegt: Der Handbremshebel ist weg, das Bremspedal sitzt jetzt an seiner Stelle und ist größer (19 × 24 vh, zwischen Gas und alter Bremse). Optik als Mischung aus Gas und alter Bremse: Hängepedal mit Hebelarm, senkrechte Rillen, roter Füllstand von unten wie beim Gas. Stufenlos: je weiter oben der Finger, desto stärker (unten 20 %, bis Vollbremsung). Die obersten 20 % (gelb-orange Warnstreifen) sind „zu stark“ = Hinterräder blockieren wie früher die Handbremse; ein einzelner Tipp dort + lenken startet den Drift. Im Stillstand fährt die Bremse rückwärts (auch ganz oben). PC: S = kräftig bremsen, Leertaste = Drift-Zone.
- 2026-12-08 – Tuning-Shop wie die Garage bedient (Julius): Die Liste rechts ist weg. Teil im Laden antippen → Kamera fährt hin, unten die wischbare Leiste mit allen Teilen dieser Art (Schloss = noch nicht gekauft), rechts schwebt das Teil als Hologramm, darüber Werte-Balken und KAUFEN-Knopf. Zurück oben links: erst zurück zur Übersicht, dann raus aus dem Laden. Teile mehr verteilt: Lochwand vor dem Regal (Auspuff, Flügel, Fahrwerk, Licht), zwei Werkbänke (Motor, Getriebe / Lader, Lack, Neon), Räderregal (Reifen, Felgen), Podest mit Motorhaube.
- 2026-12-08 – **Tuning-Shop als Teile-Laden** (nach Julius' Bild): Statt deines Autos auf der Hebebühne stehen im Laden eine Lochwand und ein Werkbank-Tisch mit allen Teilen, die es im Spiel gibt, als Voxel-Modelle (16 Voxel/m): Motor, Getriebe, Lader, Lackdose und Reifen auf dem Tisch, Auspuff, Heckflügel, Neon-Leiste, Fahrwerk, Felge, Scheinwerfer und Motorhaube an der Wand. Ein Teil antippen: Kamera fährt hin, Teil dreht sich leicht im Spot, rechts stehen nur noch diese Teile mit Werte-Vergleich; ein Teil in der Liste antippen zeigt genau dieses Teil an seinem Platz (z. B. andere Felge, andere Lackfarbe). Daneben tippen = wieder alles. Gekauft wird hier, eingebaut in der Garage.
- 2026-12-08 – Neue feste Regel: Die Räder sind immer das Niedrigste am Auto. Der Unterboden (Ölwanne, Getriebe, Kardanwelle, Tank, Auspuff) hing beim tiefsten Fahrwerk bis 7,5 cm unter den Boden; jetzt bleibt er immer mindestens 3 cm über dem Boden und rückt bei tiefem Fahrwerk in den Wagenboden hoch. Nachgemessen: alle 11 Autos × alle Fahrwerke, Auspuffanlagen, Bodykits und Reifen, tiefster Punkt überall 3,0 cm oder höher. Regel 7 in CLAUDE.md.
- 2026-12-08 – Garage: Kamera lässt sich mit dem Finger/der Maus drehen (ziehen) und zoomen (Pinch/Mausrad), im Stand und im Tuning; jede neue Teil-Ansicht setzt sie zurück, sie bleibt immer im Raum. Hologramm: ohne Streifen-Hintergrund, ohne Projektor-Kegel, das Teil schwebt ganz und kleiner (auf eine Kugel eingepasst, ragt beim Drehen nie aus dem Bild); Schloss klein oben links statt mittig über dem Teil. Motorsound in der Garage entfernt (Motor, Auspuff, Turbo stumm).
- 2026-12-08 – **Echte Motorsounds.** Motor, Turbo und Fehlzündungen klingen jetzt nach echten Aufnahmen von Pixabay (Quellen in docs/sounds.md): eigene Klänge für 4-Zylinder, 6-Zylinder, V8, V10 und V12, je eine Leerlauf- und eine Hochdrehzahl-Aufnahme, die mit der Drehzahl umgestimmt und überblendet werden (Tonhöhe passt bei allen Motoren von 850 bis 8000 U/min zur Zündfrequenz, im Browser nachgemessen). Jeder Auspuff klingt anders: Serie gedämpft, Sportauspuff satt mit Bass, Titan rau, Straight Pipe laut und verzerrt; ab Sportauspuff knallt es beim Gaswegnehmen. Turbo pfeift (großer Turbo tiefer, mit Flattern), Kompressor heult. Neue Motor-Swaps: Audi 5.2 V10 und BMW S70/2 V12.
- 2026-12-08 – Bordsteine mit klarer Kante: An schrägen und gebogenen Straßen war die Grenze zwischen Fahrbahn und Gehweg eine Treppe aus 1-m-Blöcken. Jetzt liegt über jeder Randzelle eine hauchdünne Deckfläche, die genau an der echten Straßenkante geteilt ist (Fahrbahn-Seite Asphalt, außen Gehweg; Texturen laufen nach Weltposition mit 16 px/m ohne Naht). Genauso die äußere Gehwegkante zu Rasen und Plätzen (Breite je Stelle gemessen) und die Kante der Boulevard-Mittelstreifen. Aus sechs Winkeln an mehreren schrägen Straßen geprüft.

- 2026-12-08 – **Garage und Tuning neu.** Garage: links unten kleiner Zurück-Pfeil (Tor geht auf, Auto fährt rückwärts raus), rechts unten drei Knöpfe Tuning / Garage / Werte. Beim Reinfahren fährt das Auto durchs Rolltor auf die Hebebühne (Antippen überspringt). Tuning: Bühne fährt hoch (Arme schwenken unters Auto), Auto steht links, unten eine wischbare Icon-Leiste (Leistung / Fahrwerk / Optik → Motor, Lader, Auspuff, Getriebe, Federung, Reifen, Felgen, Lack, Bodykit, Motorhaube, Licht, Neon → Teile), Zurück oben links geht immer einen Schritt zurück. Die Kamera gleitet je Teil weich hin (Motor: Haube klappt echt auf, Blick von vorn in den Motorraum; Räder; Unterboden; Auspuff). Rechts dreht sich das Teil als Hologramm, darüber Segment-Balken (blau = besser, rot = schlechter) und Einbauen-Knopf, nicht gekaufte Teile mit Schloss. Einbauen nur noch in der Garage, mit Schlagschrauber-Sound; im Tuning-Shop wird nur gekauft. Unterboden mit Ölwanne, Getriebe, Kardanwelle, Differenzial, Tank und Auspuff je Anlage. Neue Dateien: src/lift.js, src/holo.js, src/icons.js.
- 2026-12-08 – Fahrwerk verändert nur noch die Räder: Die Karosserie (Radläufe, Kotflügel) wird bei Serien-, Sport- und Gewindefahrwerk identisch gebaut, die Räder wandern nur nach oben in die Radhäuser. Vorher wurden Radläufe und Kotflügelhöhe aus der jeweiligen Radlage neu berechnet, dadurch sah die Karosserie mit jedem Fahrwerk anders aus. Radhäuser sind jetzt für das tiefste Fahrwerk ausgelegt (3 cm Luft beim Gewindefahrwerk, beim Serienfahrwerk entsprechend mehr Radlauf-Spalt). Verkehr und Polizei unverändert.
- 2026-12-08 – Schlankes HUD und Pause-Menü: Die acht Knöpfe oben rechts sind weg, stattdessen ein kleiner Pause-Knopf oben mittig mit Pixel-Menü (Lautstärke getrennt für Gesamt, Musik, Motor, Effekte in 10 Stufen, Grafik, Kamera, Steuerung, nächstes Lied, Auto zurücksetzen; Esc). Pause hält Spiel und Uhr an. Geld erscheint nur kurz, wenn es sich ändert (zählt hoch, mit +/−), sonst nur in Läden; der Ruf („Niemand“ usw.) nur, wenn er steigt oder fällt. Uhrzeit und Jahreszeit werden nicht mehr angezeigt, Tag/Nacht lässt sich nicht mehr umschalten (Tag dauert 20 Minuten). Garage nur noch durch Hinfahren. Alle Hilfetexte und die Zoom-Knöpfe der Karte sind weg, die große Karte ist größer und mittig. Aussteigen: großer Knopf erscheint, sobald das Auto 1 s steht (oder E). Zu Fuß: Schuss geht in Laufrichtung der Figur, nicht in Blickrichtung; runder Schussknopf (Fadenkreuz, Knopf 1 Pixel breiter); Munition als ein Balken darunter; Nachladen klein daneben; Lebensbalken unten mittig. Seiten getauscht: Laufen links, Schießen rechts. Zielfernrohr für Sturmgewehr (3×) und Scharfschützengewehr (7×): Knopf über dem Schussknopf (oder Q), großes Pixel-Fadenkreuz, Ziehen zum Zielen, außerhalb des Kreises tippen schließt.
- 2026-12-08 – **Werkstatt-Geräusche** aus der echten Aufnahme `src/assets/sounds/werkstatt.mp3`: In Garage (leise) und Tuning-Shop läuft das Hallen-Ambiente. Beim Betreten des Tuning-Shops steht das Auto erst auf den Rädern, die Hebebühne fährt sichtbar hoch (Schlitten und Arme, Auto und Kamera mit), dazu der Pumpenmotor aus der Aufnahme, ein Klacken je Sicherungsraste und oben der echte Metallschlag beim Einrasten – Bild und Ton laufen nach echter Zeit und kommen zusammen oben an. Teile tauschen klingt nach Werkzeug: Räder/Reifen = 4× Schlagschrauber, Motor/Turbo/Auspuff/Getriebe/Fahrwerk = Ratsche + Schlagschrauber + Teil ablegen, Licht/Haube/Bodykit = Ratsche + Ablegen, Lack = Lackierpistole, Neon = Klicken + Brummen, Garagen-Einrichtung und Autowechsel = Metallschlag.

- 2026-12-08 – Driftplatz: Die Kreise und der rot-weiße Ring waren dunkelbraun statt weiß bzw. rot-weiß (die Linien zeigten mit der Rückseite nach oben und bekamen kein Licht). Gilt auch für den Kreis auf dem Gipfel.

- 2026-12-08 – Brücken und Auffahrten: Über die große Hängebrücke kann man wieder fahren und laufen (die Querriegel der Pylone hoch über der Fahrbahn zählten fälschlich als Boden und wirkten wie eine unsichtbare Wand). Alle Highway-Rampen schließen jetzt ebenerdig an die Straße an: Die Steigung ist so verteilt, dass jede Rampe den Boden erreicht, bevor sie eine Straße berührt (vorher begannen 6 von 8 Rampen als bis zu 1,6 m hohe Platte über der Fahrbahn). Alle 5 Brücken und alle 8 Rampen per Fahr- und Lauftest geprüft.

- 2026-12-08 – Tuning-Shop: Die Kamera steht jetzt fest, gedreht wird das Auto mit der Hebebühne (Finger waagrecht = drehen, senkrecht = kippen, um auch drunter zu schauen). Der Boden bleibt stehen.

- 2026-12-08 – Kartensymbole schärfer und ehrlicher: alle Symbole neu als 16×16-Pixel-Art (vorher 12×12), Schraubenschlüssel mit Gabel und Ring. Die Minikarte zeichnet in echter Bildschirmauflösung (keine Unschärfe durch Herunterskalieren mehr) und zeigt nur noch Orte, die wirklich im Kartenausschnitt liegen; die am Rand festgeklebten Richtungs-Symbole sind weg. Spielerpfeil mit schwarzer Kontur.

- 2026-12-08 – Musik: 12 eigene Stücke im Stil der 2000er-Rennspiele, alles ohne Gesang und live per WebAudio erzeugt. Garage/Läden: ruhiger Liquid DnB. Fahren: Liquid DnB und Liquid Rollers, ab und zu instrumentaler Nu-Metal und Big Beat; je schneller man fährt, desto mehr Schlagzeug, Reese-Bass und Melodie. Polizeijagd: sofort harter DnB oder Nu-Metal, danach ein neues ruhigeres Stück. Songname wird eingeblendet, 🎵-Knopf an/aus, Taste M nächstes Stück.
- 2026-12-08 – Hupen wie im echten Leben: Verkehr hupt nur noch, wenn man ihn provoziert (vor ihm im Weg stehen, obwohl er fahren könnte; ihn schneiden, sodass er scharf bremsen muss; ihn rammen). Rote Ampel, Stau oder normales Hinterherfahren lösen kein Hupen mehr aus.
- 2026-12-08 – **Tuning-Shop mit Hebebühne.** Das Auto steht frei (ohne Raum) auf einer hochgefahrenen Zwei-Säulen-Hebebühne (16 Voxel/m) über einem Pixel-Boden mit Markierungen. Mit Finger oder Maus in alle Richtungen drehen (auch von unten), mit zwei Fingern bzw. Mausrad zoomen; nach 6 s ohne Berühren dreht es sich langsam. Reifen kommen auch mit ganz tiefem Fahrwerk nicht mehr durch die Kotflügel: Radhaus-Oberkante bleibt immer mindestens 1 Voxel stark, Kotflügel decken die Reifen seitlich ganz ab, Kotflügel sitzen höher (Rad + 10 cm), sichtbares Wanken/Nicken begrenzt auf max. 2,5 cm Radweg. Für alle 11 Autos per Strahltest von oben geprüft (0 Treffer).

- 2026-12-08 – Licht wie in echt: zwei Scheinwerfer (links und rechts an den Leuchten, leicht nach außen) statt einem in der Mitte, dazu ein schwacher Lichtkegel je Seite auf der Straße. Hinten rotes Licht: roter Schein am Boden hinter beiden Rückleuchten und beim eigenen Auto ein rotes Licht, das beim Bremsen heller wird. Verkehrsautos und LKW haben nachts ebenfalls zwei Lichtkegel vorn und Rotlicht hinten (Wracks ohne Licht).

- 2026-12-08 – Lauf-Kreis (zu Fuß) als Pixel-Art wie das Lenkrad: schwarzer Rand, Metallring mit Licht von oben links, vier Pfeile, Knopf als Pixel-Kugel mit geriffelter Mitte; der Knopf bleibt auch ganz ausgelenkt im Ring.

- 2026-12-08 – Himmel: Sonne ist jetzt eine flache 2D-Pixelscheibe (heller Kern, dunklerer Rand, Strahlenkranz in harten Pixel-Ringen) und wandert von Osten nach Westen; sie versinkt wirklich hinter dem Horizont. Mond als Pixelscheibe mit Kratern. Morgen-/Abendrot als gestuftes Glühen am Horizont auf der Sonnenseite, Nachglühen nach Sonnenuntergang. Tief stehende Sonne strahlt die Stadt rot an, lange Schatten nach Sonnenstand. 120 Voxel-Wolken ziehen je nach Bewölkung Voxel für Voxel auf und wieder ab und leuchten bei Auf-/Untergang rot.

- 2026-12-08 – **Läden und Welt in Auto-Auflösung (16 Voxel/m).** Alle Laden-Innenräume neu gebaut (Bank, Tuning-Shop, Autohaus, Waffenladen, Möbelhaus, neue Datei `src/interiorRoom.js`): Böden mit Fugen in 16 px/m (Marmor, Epoxid mit Flocken, Großfliesen, Schiefer, Parkett-Dielen), Wände mit echten 3D-Leisten, Kassetten, Trapezblech-Sicken und Lochwand mit offenen Löchern, eingelassene Deckenleuchten. Einrichtung im Detail: Bankschalter mit Glas und Messingrahmen, runde Tresortür mit Riegeln und Handrad, Geldautomat mit Tastatur, Absperrpfosten mit Kordel; Schwerlastregal mit Reifen, Felgen, Turbos, Auspuffanlagen und Ölkanistern, Werkzeugwagen, Kompressor; Drehteller mit LED-Fuge, Verkaufstisch, Prospektständer; Sofa mit Kissen, Couchtisch, Sessel, Stehlampe, Bücherregal, Bett. 3D-Leuchtschrift (BANK, TUNING, AUTO, WAFFEN). Personal hinter jeder Theke. **Spielfigur** neu in 16 Voxel/m (Gesicht mit Nase, Augen, Ohren, Kragen, Gürtel, Schuhe); gilt auch für Fußgänger, Verkäufer und die Figur zu Fuß (Waffe sitzt jetzt in der Faust). **Läden außen:** Schild mit 3D-Leuchtbuchstaben statt 1-m-Leuchtblock, Schaufensterpfosten, Sockel, Kämpfer, Türgriffe und Bögen in 3D. **Straße:** Laternen, Bänke, Mülleimer, Hydranten, Büsche, Blumen, Klimageräte, Dachlüfter, Bäume in der Nähe, alle Geländer und Leitplanken, Ampeln, Gleise, Schranken mit Andreaskreuz, Zug (Lok + Wagen mit Fenstern, Türen, Drehgestellen), Kakteen und Schilderbrücken („AUSFAHRT“) in 16 Voxel/m. Verkehrsautos in der Nähe (6 nächste bis 40 m) und die Polizei in 16 Voxel/m, weiter weg 0,125 m als Detailstufe.
- 2026-12-08 – **Leben, Munition, freie Kamera, feine Figur und Läden.** 100 Lebenspunkte: Angefahren werden (nach Tempo, 36 km/h ≈ −50), Explosionen, Stürze ab ~2 m und harte Unfälle im Auto kosten Leben; nach 7 s ohne Treffer erholt man sich langsam, bei 0 ist man bewusstlos und wacht neben dem Auto auf (Fahndung und Auftrag weg). Waffen haben Magazin und Vorrat (z. B. Pistole 12 Schuss, Nachladen 1,2 s), leer = automatisch nachladen, NACHLADEN-Knopf bzw. R; Munition gibt es im Waffenladen. Zu Fuß lässt sich die Kamera durch Wischen bzw. Maus-Ziehen frei drehen und neigen, Mausrad = Abstand; beim Schießen schaut die Figur dorthin, wohin die Kamera schaut. Spielfigur jetzt in 0,0625 m (Gesicht, Ohren, Gürtel, Schuhe; Verkäufer mit Mütze und Bart). Alle Innenräume (Bank, Tuning, Möbel, Autohaus, Waffenladen) in 0,0625-m-Voxeln mit feinen Fugen, Dielen und Lochwand, Leuchtschrift „WAFFEN“.

- 2026-12-08 – **Waffenladen + Laufen zu Fuß.** Neuer Laden „Waffenladen“ in der Stadt (gelbgrünes Schild, eigenes Kartensymbol). Innen: Verkäufer hinter dem Tresen, Waffen an der Lochwand, Pistole und Revolver im Tresen. Waffe antippen (im Raum oder in der Liste) = Kamera fährt hin, Waffe dreht sich, Werte-Balken (Schaden, Feuerrate, Reichweite, Genauigkeit). 7 Waffen in 16 Voxel/m: Pistole (gratis), Revolver, Maschinenpistole, Schrotflinte, Sturmgewehr, Scharfschützengewehr, Raketenwerfer. Schießen geht nur noch **zu Fuß**: 🚶-Knopf oder E = aussteigen, rechts ein Knopf im großen Kreis zum Laufen (WASD am PC), links der SCHUSS-Knopf (F). Zielhilfe auf Fahrzeuge vor einem, Laden zu Fuß betreten („🚪 Betreten“), „🚗 Einsteigen“ am Auto. Autos schieben bzw. werfen die Figur um, Explosionen auch; die Polizei jagt einen zu Fuß.

- 2026-12-08 – Supra: die zwei äußeren Scheinwerfer-Voxel zeigen hinter dem Glas das dunkle Gehäuse statt einer Linse.

- 2026-12-08 – Supra: äußere Linse wieder da und jetzt oben wie unten 3 Voxel breit (Voxel darüber ist auch Linse hinter Glas statt Karosserie).

- 2026-12-08 – Porsche 964: Front neu (Kotflügel höher als die Haube, Haube fällt nach vorn ab, Stoßstange steht vor), kleine runde Scheinwerfer ohne Rahmen stehen aus den Kotflügeln, Chrom-Reflektor und Linse hinter gewölbtem Glas. Supra: grauer Linsen-Voxel außen unten durch Karosserie ersetzt. CLAUDE.md Regel 6: vor jeder Meldung aus mehreren Winkeln prüfen.

- 2026-12-08 – Echte eingelassene Scheinwerfer (wie bei der Supra) auch bei R34 (Linse + Reflektor nebeneinander), Silvia S14 (schmal, schräg mit Blinker außen), 964 (rund, Chrom-Reflektor unter gewölbtem Glas) und 190 E (eckig unter flachem Glas, Blinker außen). Neues Feld `lamp` je Auto: Raster aus G/H/L/R/B-Zellen.

- 2026-12-08 – Supra-Schnauze runder (Bug stärker eingezogen, Ecken runder).

- 2026-12-08 – Supra-Scheinwerfer: dunkle Lücke am äußeren Ende mit Karosserie gefüllt, Gehäuse schließt außen direkt an der Linse ab.

- 2026-12-08 – Supra-Scheinwerfer: Karosseriekante über dem Glas entfernt (Glas reicht bis an die Haube), innen das dunkle Ende mit Karosserie gefüllt.

- 2026-12-08 – LKW und Tanklaster: Koffer-LKW und Tanklaster (16 Voxel/m) vor allem auf dem Highway (rechte Spur, 80 km/h), ein paar in der Stadt. Tanklaster explodieren beim Rammen ab 50 km/h oder nach 3 Treffern: Feuerball, Rauch, Trümmer, Druckwelle (schleudert Autos weg, zündet Tanklaster in der Nähe mit), brennendes Wrack. Neu: Schießen aus dem Auto (Taste F / Button SCHUSS). Fix: Aufprall aufs Heck langer LKW wurde übersehen.


- 2026-12-08 – Supra-Front runder: Karosserie über den Scheinwerfern weiter zurückgenommen, Bug gleichmäßig gewölbt (neuer Wert `endPow`), Ecken etwas runder.

- 2026-12-08 – Supra-Scheinwerfer schmaler (8 statt 9 Voxel) und runder: obere Außenecke abgeschrägt, Ende innen läuft eine Reihe tiefer aus.

- 2026-12-08 – Supra-Scheinwerfer: keine schwebenden Karosserie-Voxel mehr im Gehäuse (je Spalte gemeinsame Rückwand), Linsen stehen als helle Blöcke vor dem dunklen, tieferen Gehäuserahmen (wie Vorlage), Glas etwas heller getönt.

- 2026-12-08 – Supra-Scheinwerfer exakt nach Julius' Vorlage abgezählt (Gehäuse 9×3 Voxel, zwei Linsen je 3×2, innen 1 Voxel tiefer gezogen), flacher in der Front statt um die Ecke; Front weniger stark gerundet. Dunklere Schatten in Vertiefungen (Innenwände je Tiefe dunkler, kräftigere Eckschatten am Auto).

- 2026-12-08 – Supra-Scheinwerfer tiefer (5 Voxel) mit durchgehender getönter Glasscheibe bündig vorne; Linsen stehen aus dem Gehäuseboden.

- 2026-12-08 – Supra-Front echt 3D: Scheinwerfergehäuse 3 Voxel tief eingelassen mit getöntem Glas, Reflektor und Leuchtmittel; breiter Lufteinlass und Seitenöffnung als echte Vertiefungen (Schatten vom Renderer statt schwarz aufgemalt). Kein Kennzeichen mehr vorne bei der Supra.

- 2026-12-08 – Supra-Front nach Fenrate: eingelassenes dunkles Scheinwerfergehäuse mit zwei runden Linsen nebeneinander, darunter breiter Lufteinlass und kleine Öffnung außen; Nase höher, keine Scheinwerfer mehr auf der Haube.

- 2026-12-08 – Scheinwerfer unter Glas (Supra, Klappscheinwerfer-Blinker u. a.): durchsichtiges Glas, dahinter Hohlraum, Chrom-Reflektor und runde Leuchtmittel. Offene Scheinwerfer bleiben Lichtquelle direkt vorne.

- 2026-12-08 – Motorraum wie in echt (ohne Haube sichtbar): runde Radhausschalen, Federbeindome, Federbein-Bleche, Boden; vorne Kühler mit Lüfterzarge und Schlossträger, Spritzwand mit Dämmung, Bremskraftverstärker und Hauptbremszylinder, Batterie, Kühlwasser- und Scheibenwasserbehälter. Mittel-/Heckmotor: Trennwand zum Innenraum.

- 2026-12-08 – Autohaus und Tuningshop zeigen die Autos mit Haube (Motor nur noch auf dem Ständer bzw. mit „Ohne Motorhaube“ sichtbar).

- 2026-12-08 – Kotflügel decken die Räder immer ab (keine Räder mehr durch die Haube). Motorhaube ist jetzt immer ganz da oder per Tuning „Ohne Motorhaube“ (350 €, −14 kg) komplett weg; keine halb geöffnete Haube mehr in der Garage. Ohne Haube bleibt die ganze Front, der Motorraum folgt der runden Karosserie und die Radhäuser bleiben zu.

- 2026-12-08 – Karosserien in allen Achsen rund (alle Autos): Bug und Heck oben/unten eingezogen, Ecken zu Dach und Boden hin runder, runde Unterkante, leicht gewölbte Hauben und Dächer. Supra besonders stark gerundet.

- 2026-12-08 – Supra: gewölbtes Dach (längs und quer rund statt platt).

- 2026-12-08 – Supra: A-Säulen zwischen Front- und Seitenscheiben (folgen der Frontscheibe).

- 2026-12-08 – Durchsichtige Autoscheiben (alle Autos): Glas als eigenes transparentes Material, Innenraum hohl mit Sitzen, Kopfstützen, Mittelkonsole, Armaturenbrett und Lenkrad.

- 2026-12-08 – Supra-Form neu nach den Fenrate-Screenshots vermessen: Seitenprofil als Höhenkurve (hohes Heck, Liftback, steigende Haube), gewölbte Haube statt Delle, runde Glaskuppel mit gebogener Windschutzscheibe, hoher Bogenflügel, Radstand-Lage korrigiert.

- 2026-12-08 – Supra runder nach Fenrate-Vorbild: Kotflügel-Buckel, runde Schultern, rundere Nase, eine Seitenlinie statt schwarzer Radläufe, flacherer Heckflügel, helle Felgen.

Neueste oben. Jede Session trägt hier ein, was sich geändert hat (Details in [docs/sessions/](docs/sessions/)).
### 2026-12-08 – Karten-Symbole weiß und dick, ohne Kasten
- Symbole auf großer Karte und Minikarte: nur noch weiße, dicke Pixel-Symbole mit schmaler schwarzer Kontur, kein farbiger Kasten mehr dahinter.
- Pixelgenau: Symbole werden als Sprite in Geräte-Pixeln gezeichnet (Kartenleinwand in echter Auflösung, keine Glättung).
- Bank ist jetzt ein Säulengebäude, Auftrag ein Paket mit Deckel (sahen vorher wie weiße Kästen aus).

### 2026-12-08 – Kleeblatt-Schleife, 90°-Abfahrt, kein Sand auf den Fahrbahnen
- **Süd:** Die Ausfahrt der Ostrichtung ist jetzt eine Kleeblatt-Schleife (270° nach rechts), die unter dem Highway hindurch in den Zubringer Süd führt (ersetzt die Auffahrt auf der Außenseite).
- **Ost:** Die Ausfahrt Richtung Süden fährt neben dem Highway hinunter und biegt in einer 90°-Kurve direkt auf den Ring gegenüber der E335 ab (statt über den Zubringer Ost).
- Kein Sand mehr auf den Rampen: Gelände neben tiefen Rampenteilen wird weiter abgesenkt, und der Zwickel zwischen zwei Rampenfüßen (Trompete) ist asphaltiert.

### 2026-12-08 – Echte Autobahn-Anschlüsse: Trompete, Raute, Verzögerungsstreifen
- Alle Rampen sind jetzt einspurig und je Fahrtrichtung getrennt, liegen rechts der Fahrtrichtung und haben Verzögerungs- bzw. Beschleunigungsstreifen (Keil, Parallelstreifen, Trenninsel, Breitstrich auf dem Highway).
- **Trompete Südwest:** Der Zubringer unterquert den Highway; auf der Wüstenseite eine Schleife (270°) zur Auffahrt Richtung Osten und eine Bogenrampe außen herum für die Ausfahrt; auf der Stadtseite eine Auffahrt Richtung Westen.
- **Süd:** Ausfahrt auf der Stadtseite, Auffahrt auf der Außenseite (Zubringer unterquert den Highway).
- **Ost (Hafenboulevard):** Halbanschluss mit Aus- und Auffahrt auf der Stadtseite; zwischen Auffahrt Ost und Ausfahrt Süd läuft ein Verflechtungsstreifen um die Ecke.
- **West:** Ausfahrt zur Wüstenpiste mit Verzögerungsstreifen (der Streifen der Auffahrt Südwest läuft bis dorthin durch).
- Schilderbrücken nur noch vor Ausfahrten; Dünen werden unter und neben Rampen abgesenkt (ragten vorher durch die Fahrbahn).
- Alle 8 Rampen per Simulation durchfahren (Steigung höchstens etwa 12 %).

### 2026-12-08 – Saubere Kreuzungen, Rampen mit Zubringern, Zoom-Karte mit Symbolen
- Diagonale läuft vom Sternplatz gerade bis zur Brückenallee am Fluss; die Querstraßen in diesem Feld (W265 östlich der Westachse, WV248 zwischen Brückenallee und Wüstenallee) sind weg, die Diagonale teilt es in zwei dreieckige Blöcke statt schmaler Splitter.
- Straßen überschneiden sich nicht mehr: Diagonale und Nord-Süd-Straßen neu geführt, enden sauber an Uferstraße und Ring; spitzwinklige Kreuzungen bekommen eine größere Kreuzungsfläche; Fahrbahnmarkierungen werden auf fremder Fahrbahn nicht mehr gezeichnet.
- Hängebrücke: Seitenfelder mit Hängern enden an der Kaimauer, die Tragseile laufen in Betonanker statt über Land und Straßen.
- Highway-Rampen liegen nicht mehr auf der Straße, sondern kommen neben ihr herunter und gehen in eigene Zubringer über (Zubringer Ost, Süd, Südwest), die als T-Kreuzung auf das Stadtnetz treffen.
- Große Karte: zoomen (Mausrad, zwei Finger, +/−), verschieben durch Ziehen, Antippen setzt bzw. löscht das Ziel.
- Orte auf Karte und Minikarte als weiße Pixel-Symbole: Garagentor (Garage), Auto (Autohaus), Geldschein (Bank), Schraubenschlüssel (Tuning), Sofa (Möbel), Paket (Lieferung), Hut (Mafia), Flagge (Ziel), Pin (Wegpunkt).
- Fix: Endlosschleife beim Zeichnen gestrichelter Linien (Rundungsfehler) behoben.

### 2026-12-08 – Supra nach Fenrate-Vorbild
- Toyota Supra nach Julius' Vorlage (Fenrate-Voxelmodell, Screenshots) angepasst: Kabine weiter vorn, schmaleres Glashaus, dunkle Scheinwerfer, die bis auf die Haube reichen, hoher Bogenflügel mit Endplatten außen, rote Rückleuchten mit schwarzer Blende, graue Scheiben, helle Felgen, neue Werksfarbe „Super White (Creme)“. Kein Voxel-für-Voxel-Kopieren (Modell ist nicht frei lizenziert), sondern in unserem 16-Voxel/m-Raster nachgebaut.
- Fenrate-Supra hat etwa 15 Voxel pro Meter (Rad ≈ 10 Voxel), also fast dieselbe Feinheit wie unsere 16.

### 2026-12-08 – Neue Stadt: Gelände, Straßennetz, Häuser, Stelzen-Highway
- Stadt ist ebenerdig, der Fluss läuft tief eingeschnitten hindurch (Wasser 6 m unter der Straße), im Hafenbecken bis 86 m breit, mit Kaimauern, Promenaden und Geländern.
- Große Hängebrücke über das Hafenbecken (Pylone 40 m hoch, Tragseile, Hänger, Versteifungsträger), weitere Brücken mit Pfeilern.
- Straßenhierarchie statt Raster: Boulevards mit Mittelstreifen und Bäumen, Alleen, Straßen, Gassen; Ring mit runden Ecken, Diagonale, Uferstraßen; drei Kreisverkehre mit Obelisk, Gründer-Statue und Brunnen; Aussichtsturm im Park; Bahnhof mit Uhrturm.
- Highway auf Stelzen (9 m hoch) statt auf dem Hügel: schneidet die Nordost-Ecke ab, läuft außen um die halbe Stadt, verschwindet an beiden Enden im Fels; vier Rampen in die Stadt, Schilderbrücken vor den Ausfahrten, Pfeiler mit Köpfen.
- Wüste rund um die Stadt mit Canyon, Felsen, Kakteen; Berg mit Serpentinen bleibt.
- Häuser: Altbau, Büro, Plattenbau, Loft, Laden, Reihenhaus mit Vorgarten, Parkhaus; Türen, Schaufenster, Garagentore, Fensterbänder in 16 px/m; dazu feine Gesimse, Balkone, Markisen, Vordächer, Wassertanks, Antennen, Ladenschilder.
- Straßen fein statt fette Balken: Markierungen, Bordsteine, Rinnsteine, Gullys, Flicken, Zebrastreifen und Haltelinien an Ampeln, Highway-Linien.
- Welt-Texturen jetzt 16 Pixel pro Meter (Feinheits-Regel erfüllt).
- Verkehr fährt auf dem Straßengraphen: Spuren je Straßenklasse, Abbiegen auf Bögen, Kreisverkehre, Ampeln mit zwei Phasen, Wenden in Sackgassen; Highway-Autos wenden im Tunnel.
- Navi rechnet auf zwei Ebenen (Boden und Highway, Wechsel über die Rampen); Auto, Kamera, Marker und Rücksetzpunkte kennen die Höhe (unter oder auf dem Highway).
- Fußgänger laufen auf den Gehwegen entlang der Straßen, Bahnschranken reichen über den Boulevard.
- Greedy-Mesher für feine Modelle: Szene von 13,6 auf 3,8 Mio. Dreiecke.

### 2026-12-08 – Echte Kollisionsphysik
- Neues Modul `src/physics.js`: Zusammenstöße als Starrkörper-Stoß mit Masse, Drehimpuls, Stoßzahl und Reibung am echten Kontaktpunkt. Autos sind Kästen statt Kreise.
- Treffer ins Heck oder an die Ecke drehen das Auto, schwere Autos schieben leichte weg, Impuls bleibt erhalten.
- Verkehrsautos (1300 kg) werden weggestoßen, drehen sich aus und fahren danach zurück auf ihre Spur; auch die Polizei stößt jetzt mit dem Verkehr zusammen.
- Zug reißt das Auto mit seiner echten Geschwindigkeit mit, statt es auf feste 9 m/s zu setzen.
- Wände: Abprall am Kontaktpunkt, schräg treffen = an der Wand entlangrutschen, Ecke treffen = wegdrehen.

### 2026-12-08 – Echte Autos, echte Motoren, Upgrades
- 11 echte Autos: Ford F-150 und Mazda MX-5 (Startauto zur Wahl), Mercedes 190 E, Ford Mustang 1967, BMW 635 CSi, Nissan Silvia S14, Mazda RX-7, Porsche 964, Nissan Skyline R34, Honda NSX, Toyota Supra. Alle als eigene Voxel-Modelle (16 Voxel/m) nach echten Maßen.
- Serienwerte recherchiert (PS, Nm, Gewicht, 0–100, Spitze), die Fahrphysik ist pro Auto so abgestimmt, dass die Werte im Spiel stimmen (`docs/autos-und-motoren.md`).
- Autohaus sortiert von schwach nach stark, mit Balkendiagramm im Vergleich zum eigenen Auto. Preis nach Gesamtwertung.
- Jeder Serienmotor als Voxel-Modell in echten Farben (2JZ, RB26, SR20, 13B, C30A, M64, M30, M102, 289, 300 Six, B6) plus LS3-Swap. In der Garage ist die Haube offen, im Tuning-Shop steht das Teil auf einem Ständer.
- Neue/umgebaute Teile: Stage 1/2, Motor-Swaps, Turbos GT28/GT35, Roots-Kompressor (schaut aus der Haube), Auspuff (Sport, Titan, Straight Pipe). Teile tauschen sich optisch aus, Preise richten sich nach dem PS-Gewinn.
- Alte Spielstände: alte Autos werden erstattet, danach Startauto wählen.

### 2026-12-07 – Garage in Auto-Auflösung + Feinheits-Regel
- Garage-Raum und ganze Einrichtung jetzt in 0,0625 m (16 Voxel pro Meter), genau wie das Spielerauto. Ziegel, Fugen, Fliesen, Ölflecken, Poster (32 × 40 Pixel), Deckenträger als I-Profil, Rolltor-Lamellen, LED-Raster, Lochwand, runde Zylinder (Reifen, Fass, Kompressor, Boxsack) sind feiner.
- Unsichtbare Außenflächen von Wänden, Decke und Boden werden nicht mehr erzeugt (rund 300 000 statt 555 000 Dreiecke).
- Neue feste Regel in `CLAUDE.md`: Alle Gegenstände in 16 Voxel pro Meter, große Flächen mit Pixel-Texturen in derselben Auflösung, gröber nur als Detailstufe in der Ferne. Offene Abweichungen stehen in `docs/objekte-aufloesung.md`.

### 2026-12-07 – Stufenloses Gaspedal mit Pedal-Optik
- Gas ist jetzt stufenlos: je weiter oben der Finger auf dem Gaspedal, desto mehr Gas (ganz unten 15 %, ganz oben Vollgas). Der Finger kann beim Halten rauf und runter rutschen.
- Pedal-Optik für Gas und Bremse: Metallrahmen, geriffelte Gummiplatte, Gelenk unten. Das Gaspedal kippt je nach Gasstellung nach hinten, ein grüner Füllstand zeigt die Gasmenge.
- Tastatur: W/↑ = Vollgas, Shift + W/↑ = halbes Gas.
- Pedale und Handbremse als Pixel-Art (wie das Lenkrad, auf kleinen Canvas gezeichnet und hochskaliert): Gaspedal als Stehpedal mit Gelenk (oben breit, unten schmal), der Gas-Füllstand leuchtet zeilenweise grün in den Gummirillen. Bremse als Hängepedal mit Hebelarm, leuchtet rot beim Treten. Handbremse als Hebel mit rotem Knopf, der beim Ziehen hochklappt und rot wird.

### 2026-12-07 – Schräge Straßen statt Stufen
- Steigende Straßen (Auffahrten, Zubringer-Rampen, Serpentine, Touge-Abfahrt, Übergänge) sind jetzt glatte Schrägen statt 1-m-Treppen. Optik: eigene schräge Fahrbahnflächen mit denselben Pixel-Texturen und Markierungen; darunter bleiben die Blöcke.
- Physik: `topAt()` liefert auf schrägen Zellen die exakte, ungerundete Höhe (bilinear zwischen den Ecken). Das Auto rollt gleichmäßig hoch und runter, ohne Hüpfer oder Ruckeln; Hangabtrieb und Neigung wirken stetig.

### 2026-12-07 – Fahrphysik: Drift nur mit Handbremse, kein Zurückziehen mehr
- Driften startet nur noch mit der Handbremse: Leertaste/Handbremse einmal antippen und lenken (der Tipp gilt noch 0,45 s, falls erst danach gelenkt wird). Ohne Handbremse fährt das Auto normal mit Grip – Traktions- und Stabilitätshilfe fangen das Heck ein, Vollgas in der Kurve bricht nicht mehr aus.
- Fehler behoben, der das Auto im Drift „nach hinten/außen gezogen“ hat: Die Drehung des Autos wurde in der Physik doppelt gerechnet (Scheinkraft m·v·ω gegen die Kurve). Das Auto rutschte im Drift fast geradeaus seitwärts und verlor viel Tempo. Normales Lenken reagiert dadurch auch direkter.
- Hinterreifen im Drift realistisch: durchdrehende Räder, die Reibkraft wirkt gegen die Rutschrichtung und schiebt das Auto um die Kurve. Vorderräder lenken im Drift automatisch gegen; reinlenken = Drift enger, gegenlenken = weiter. Gas weg = Auto fängt sich, Fußbremse beendet den Drift.
- Gemessen (Startauto, Vollgas): ~35–42° Driftwinkel, ~0,9 g Querbeschleunigung, Tempo sinkt nur leicht statt ~10 km/h pro Sekunde.
- Kamera zieht im Drift weniger weit zurück; Lenkrad stellt sich im Drift auf die Mitte zurück.

### 2026-12-07 – Feine Geländer, Leitplanken und Garage
- Brückengeländer und Leitplanken sind jetzt feine Modelle (0,125 m) statt roter 1-m-Blöcke: drei Brückenarten (grünes Stahlgeländer, Steinbalustrade, rotes Fachwerk), Betonschutzwand mit Rückstrahlern am Highway, Stahlschutzplanke an Bergstraßen. Sie folgen Kurven und Diagonalen lückenlos (neue Datei `src/barriers.js`).
- Garage komplett in 0,125-m-Voxeln: echte Backsteinwand, Rolltor mit Lamellen, Werkbank mit Schraubstock und Schubladen, Lochwand mit Werkzeug, Werkzeugwagen, 2-Säulen-Hebebühne, Kompressor, Reifenstapel, Ölfass, Couch/Ledersofa mit Tisch, Hantelbank, Rack, Boxsack, Pixel-Poster.
- Liste der Objekte nach Auflösung: [docs/objekte-aufloesung.md](docs/objekte-aufloesung.md).

### 2026-12-07 – Tageszeiten und Jahreszeiten
- Fließender Tag-Nacht-Zyklus statt Schalter: Sonne und Mond wandern, Morgen- und Abendrot, Sterne. Laternen, Scheinwerfer und Fenster gehen in der Dämmerung von selbst an. 1 Spieltag = 20 Minuten, Uhrzeit wird gespeichert.
- Jahreszeiten (je 3 Spieltage): Baumblüte im Frühling, Herbstlaub mit fallenden Blättern, kahle Bäume und Schnee im Winter, Gras färbt sich mit. Tage im Sommer länger als im Winter.
- Wetter pro Tag: klar, bewölkt, Regen bzw. Schneefall.
- Uhr-Anzeige im HUD. Testen: N = vorspulen zum Abend/Morgen, J oder Uhr antippen = nächste Jahreszeit.

### 2026-12-07 – Große Welt, Autohaus, Tuning-Shop, feinere Autos, Sounds
- Welt 640 × 640 m statt 256 × 256 m. Stadt in der Mitte mit vierspurigen Hauptachsen und Außenring, Zebrastreifen.
- Highway-Ring um die Stadt (vierspurig, Leitplanken, Damm) mit Zubringern und geschwungenen Auffahrten.
- Wüste im Westen mit Dünen, Tafelbergen, Kakteen und großem Driftplatz. Berg im Osten mit Wald, Serpentinen hinauf zum Gipfelplateau und kurviger Abfahrt zurück zum Highway.
- Bahnstrecke im Norden mit Gleisen, Zug, Bahnhof und Bahnübergang mit Schranken und Zughorn.
- Ampeln an allen Kreuzungen (Stadtverkehr hält bei Rot), 30 Stadtautos + 14 auf dem Highway, Fußgänger auf den Gehwegen (weichen aus).
- Navi: Ziel auf der großen Karte antippen, verpixelte Route auf Karte und Straße. Aufträge sind beim Durchfahren des Zielkreises erledigt.
- Tuning-Teile, Felgen und Lack gibt es nur noch im Tuning-Shop (antippen = Vorschau auf der Bühne, kaufen = einbauen). In der Garage baut man nur Gekauftes ein und rüstet die Garage auf.
- Autohaus mit 5 Modellen (Kompakt, Pickup, Coupé, V8, Supersportler), jedes mit eigenen Werten. Mehrere Autos besitzen und in der Garage wechseln.
- Autos doppelt so fein (16 Voxel pro Meter): Türfugen, Griffe, Spiegel, Scheinwerfer je Modell, Kennzeichen, Auspuffrohre, Felgen-Designs mit Bremsscheibe und Bremssattel.
- Neue Unterbodenbeleuchtung: weicher Lichtschein, LED-Leisten, echtes Licht.
- Ab jetzt landet alles auf `main` (Regel in CLAUDE.md).
- Sound: Hupe (Lenkradmitte / H), neuer Motorklang mit Obertönen und V8-Blubbern, Schaltgeräusche mit Zündunterbrechung, Abblasventil, Zughorn, hupender Verkehr.

### 2026-12-07 – Drift-Update
- Reifenkurve, Arcade-Drift-Steuerung, Reifenqualm, durchgehende Spuren, Fehlzündungen, Drift-Anzeige.

### 2026-12-07 – Läden und feine Details
- Gebäude, Laternen und Pflanzen in Auto-Auflösung (0,125 m), Minikarte zum Vergrößern, echte Läden zum Hineingehen, Fluss fließt, Rückwärts-Bug an der Bank behoben. Unendlich Geld (Testmodus) und höhere Kamera.

### 2026-12-07 – Grafik-Update
- Detailliertere Autos, Pixel-Knöpfe, Kamera höher und schräger, Himmel, Wolken, Schatten, Handy-Layout auch am PC testbar.

### 2026-12-07 – Prototyp
- Erste spielbare Version: Voxel-Stadt, Fahrphysik mit Driften, Tuning, Garage, Jobs, Polizei.

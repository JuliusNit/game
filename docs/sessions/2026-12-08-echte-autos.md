# Session 2026-12-08 – Echte Autos, Motoren, Upgrades

## Wunsch (Julius)
- Echte Autos: Toyota Supra (Sketchfab-Voxelmodell als Vorbild), Mazda RX-7, Nissan Skyline R34, Silvia S14, Honda NSX, BMW E24, Mercedes 190E, Porsche 911 (964), alter Ford Mustang.
- Serienwerte recherchieren (Spitze, PS, Gewicht, Beschleunigung), Balkendiagramme beim Autokauf, sortiert von schwach nach stark, Werte für die Dramaturgie leicht anpassen.
- Pro Auto den Serienmotor als Voxel-Modell, im Laden und im Auto sichtbar, echte Farben.
- Allgemeine Upgrades (Turbos, Motoren, Auspuff), die das alte Teil optisch austauschen und die Werte ändern, Preis nach Werten.
- Startauto: Wahl zwischen altem Ford F-150 und einem schwachen 20–35 Jahre alten Sportwagen, unterschiedlich verteilt gleich gut.

## Umgesetzt
- `src/cars.js`: 11 Autos mit Serienwerten und 12 Motoren (inkl. LS3-Swap). Tabelle + Quellen: `docs/autos-und-motoren.md`.
- `src/perf.js`: misst 0–100 und Spitze in der echten Fahrphysik; `scripts/calibrate.mjs` stimmt Wirkungsgrad/Luftwiderstand pro Auto ab, sodass die Serienwerte im Spiel stimmen. Höchstdrehzahl wird so gewählt, dass PS **und** Nm stimmen.
- Fahrphysik (`car.js`): Radstand und Radgröße je Auto, Wirkungsgrad je Auto.
- `src/carModel.js`: 11 neue Karosserien nach echten Maßen (Klappscheinwerfer, Supra-Dreifachlinsen, 964-Froschaugen, R34-Scheinwerfer, Mustang-Dreifach-Rückleuchten, Supra-Bogenflügel, R34-Flügel, MX-5-Stoffverdeck, Mercedes-Grill mit Stern, BMW-Nieren, Gullydeckel-Felgen). Motorhaube kann aufgeklappt werden (vorne, Mittelmotor, Heckmotor) und zeigt den eingebauten Motor.
- `src/partsModel.js`: Motoren als Voxel-Modelle (Reihen-4/6, V6/V8, Boxer, Wankel) mit Serienfarben, Turbos, Ladeluftkühler, Roots-Kompressor, Sportluftfilter (Stage 1), Fächerkrümmer + polierte Deckel (Stage 2), Auspuffanlagen, Getriebe.
- Teile: Motor (Serie, Stage 1, Stage 2, Swap 2JZ/RB26/LS3), Lader (GT28, GT35, Roots), neuer Auspuff (Sport, Titan, Straight Pipe seitlich), Getriebe je Auto. Tausch ist sichtbar (Motorraum, Endrohre, Kompressor aus der Haube) und hörbar (Auspuff lauter). Preis = PS-Gewinn am eigenen Auto.
- UI: Autohaus sortiert nach Gesamtwertung, Datenblatt mit Balken (PS, Nm, Spitze, 0–100, Gewicht) im Vergleich zum eigenen Auto. Tuning-Shop: Teil auf einem Ständer + Balken „mit diesem Teil“. Werte-Tab mit Balken (grau = Serie). Garage zeigt das Auto mit offener Haube.
- Startauto-Wahl bei neuem Spiel: F-150 (stark, robust, +50 % Lieferlohn) oder MX-5 (leicht, schnell, Drifter). Alte Spielstände: alte Autos werden erstattet, dann Startauto wählen.
- Sketchfab-Supra: keine freie Lizenz, nur über Patreon → nicht übernommen, Autos nach Vorbild selbst als Voxel gebaut.

## Offen
- Feinschliff der Karosserien (Details wie Türgriffe/Spiegel je Modell, Mustang-Chromstoßstangen, 964-Kotflügelform) nach Julius' Feedback.
- Autos tauschen in der Stadt (Verkehr nutzt noch die alten Fantasie-Karosserien).
- Echtes Allrad für den R34 (Spiel hat nur Hinterradantrieb).

## Nachtrag: Vorlagen-Suche und Supra nach Fenrate
- Julius wollte freie Voxel-Vorlagen je Auto. Ergebnis: freie, lizenzierte Voxel-Modelle gibt es kaum (RX-7 von meat_boze, CC BY). Kostenpflichtig: RX-7 FD und Silvia S15 (sk8troad3, itch.io). Teardown-Mods (10 Voxel/m, ohne Lizenz zum Weiterverwenden): Supra Mk4, Silvia S14, 964. Für NSX, E24, 190 E, F-150 nichts gefunden. Downloads von Sketchfab/itch/CGTrader sind aus der Cloud-Umgebung gesperrt; Dateien muss Julius hochladen.
- Supra nach Julius' Screenshots der Fenrate-Supra umgebaut (Proportionen, Lichter, Flügel, Farben), Vergleichsbild unter /mnt/project-files/prototyp/screens/vergleich-supra.png. Fenrate-Auflösung geschätzt ≈ 15 Voxel/m.
- Offen: Julius' Urteil zum Vergleich; ggf. weitere Autos nach Vorlagen.

## Nachtrag: Supra-Form (Runde 2)
- Neue Body-Flags in carModel.js: `fenders` (Kotflügel-Buckel), `round` (runde Schultern), `rcF` (eigener Radius vorne), `sideLine` (eine Seitenlinie), `archTrim: 0` (keine schwarzen Radläufe).
- Heckflügel flacher, Felgen heller (0xcfc3ad).
- Offen: Front (große dunkle Mund-Öffnung, Scheinwerfer-Pods) und längere, rundere Kabine wie bei Fenrate.
- Vergleichsbild: /mnt/project-files/prototyp/screens/vergleich-supra-2.png

## Nachtrag: Supra-Form (Runde 3, nach Julius' Kritik „null ähnlich“)
- Seitenprofil aus Fenrates Seiten-Screenshot ausgemessen (Pixel → Meter, ~253 px/m) und als `topProf`/`roofProf` (stückweise lineare Höhenkurven) in BODY.supra hinterlegt. Generator nutzt diese, wenn vorhanden.
- `crown` (gewölbte Haube/Heckdeckel, keine Delle mehr), `dome` (runde Glaskuppel, gebogene Windschutz- und Heckscheibe in der Draufsicht). `fenders` entfernt.
- Julius will eine 1:1-Kopie als Basis und sagt dann, was geändert wird. Eine Datei gibt es nicht (Fenrate-Patreon, keine Lizenz), daher Nachbau aus den 4 Screenshots.
- Vergleichsbild: /mnt/project-files/prototyp/screens/vergleich-supra-3.png

## Nachtrag: Durchsichtige Scheiben
- voxel.js: neue Materialgruppe `glass` (transparent, Deckkraft 0,24). Glas zeichnet nur Flächen zur Luft, feste Voxel hinter Glas werden gezeichnet.
- carModel.js: C.GLASS in Gruppe `glass`. Innenraum wird ausgehöhlt (`cabinIn`), dazu `interiorAt`: Sitze (C.SEAT), Mittelkonsole/Armaturenbrett (C.DASH), Lenkrad links (+x). Boden C.INTERIOR.
- A-Säulen für Kuppel-Autos (dome): Frontscheiben-Rand (ax > 0,74·hwc) und Seitenfenster vor wsZ(y)−0,11 in Lackfarbe.
- Gewölbtes Dach: `roofCrown` (Querwölbung 0,08 m) und Längsbogen im `roofProf` (Scheitel 1,18 m).
- Rundung in allen Achsen (alle Autos): `endR`/`endRr` (Bug/Heck je Höhe eingezogen), `cornerBoost` (Eckradius wächst nach oben/unten), runde Unterkante (r 0,17), `crown` Standard 0,035, `roofCrown` Standard 0,04. Glasfärbung nutzt `eSw` (echte Seitenflächen), sonst Lackpunkte auf gewölbtem Glas.
- Kotflügel über den Rädern: Oberkante wird über den Rädern mindestens auf Radoberkante + 8 cm angehoben (passt sich der Fahrwerkshöhe an).
- Motorhaube: neue Tuning-Kategorie `hood` (Serienhaube / Ohne Motorhaube). Keine aufgeklappte Haube mehr (Garage zeigt den echten Zustand). Shops zeigen das Auto weiterhin ohne Haube, damit der Motor sichtbar ist.
- Motorraum folgt der Karosserie (Wand ~2 Voxel), Radhäuser bleiben geschlossen, Bug/Heck mit Rundung bleiben stehen.
- Autohaus/Tuningshop: Haube drauf (Julius).
- Motorraum-Details (Julius: „nicht so eckig, wie in echt“): Radhausschale, Dom, Apron, Boden im Fill-Loop; Kühler/Spritzwand/Bremskraftverstärker/Batterie/Behälter per boxM. Keine Fotos verfügbar (Bildseiten gesperrt), nach typischem Aufbau gebaut.
- Scheinwerferglas: C.LENS ist jetzt Gruppe `glass` (durchsichtig). Nachlauf vor dem Meshen: hinter jedem Glasvoxel 1 Voxel Hohlraum, dann Chrom-Reflektor, runde Leuchtmittel (C.HEAD) im 12-cm-Raster.
- Supra-Front: head 'supraF' (Gehäuse + 2 Linsen), `sideVent` (Einlass + kleine Außenöffnung), `hoodLens` statt darkLens für Haubenlinsen (jetzt aus). Nase im topProf höher.
- Regel von Julius: Was im Vorbild 3D aussieht, wird geometrisch 3D gebaut (Vertiefungen/Kanten), nicht als schwarze Voxel aufgemalt. Umsetzung: `frontRecess` (Höhlen in der Front je (x,y)-Säule ab Frontfläche ausgehöhlt). Andere Autos (Grills/Einlässe) noch aufgemalt, als Nächstes umstellen.
- Scheinwerfer nach Vorlage gezählt (9×3, Linsen 3×2), headY 0,3, rcF 0,5, cornerBoost 0,15, endR 0,07. Vertiefungs-Innenwände je Tiefe dunkler (GAP/INTAKE), Auto-AO-Kurve [0,38 0,6 0,8 1].
- Scheinwerfer-Feinschliff: Rückwand je Spalte (zMin über alle Zeilen), sonst standen auf der gewölbten Front einzelne Lackvoxel frei im Gehäuse. Gehäuserahmen H 2 Voxel tief (HOUSING), Linsen L 1 Voxel tief (LENSG), Glastönung 0x4a5058. Vergleich: prototyp/screens/supra-scheinwerfer-vergleich.png.
- Julius: „zu breit und eckig, aber sonst richtig“ → GRID ['.HLLHLLH','HLLLHLLH','.......H'] (8 breit, Außenecke oben weg). Einlass/Öffnung unverändert.
- Julius: „oben Karosserie zurück, Front minimal runder“ → supra endR 0,1 mit endPow 1,6 (Einzug ∝ sy^1,6 statt Kreisbogen, sonst Wulst in der Mitte), cornerBoost 0,2, rcF 0,56.
- Julius-Markierung (rot = Karosserie füllen, gelb = Karosserie weg bis Glas): GRID ['.GGGGGG.','.HLLHLL.','HLLLHLL.'], obere Reihe G = Glas vor dunklem Gehäuse, inneres Ende/Auslauf entfernt.
- Julius-Markierung außen links → GRID ['..GGGGG.','..LLHLL.','.LLLHLL.'] (äußere H-Zellen weg).
- Julius: „Schnauze noch runder“ → supra endR 0,13, cornerBoost 0,26, rcF 0,66.
- Scheinwerfer-Raster verallgemeinert: `b.lamp = { grid, xo, top, perCell?, dome? }` (G Glas vor Gehäuse, H Gehäuse, L Linse, R Chrom-Reflektor, B Blinker). Gilt nur für Spielerauto (nicht Verkehr/Polizei), dann malt headAt nichts. Supra, R34, S14, 964 (perCell wegen schräger Kotflügel, dome = gewölbtes Glas), 190 E. Offen: Kühlergrills/Einlässe der anderen Autos noch aufgemalt; RX-7/NSX/MX-5 (Klappscheinwerfer), E24, Mustang noch alt.
- Julius: 964 hässlich, Scheinwerfer kleiner/3D/ohne Rahmen; Supra-Lücke außen. → lamp.pod (Topf in Wagenfarbe, Front = Karosserie in Lampenmitte + pod, Zellen mit Karosserie davor bleiben Karosserie), 964 4×4-Raster, topProf mit abfallender Haube, crown −0,1 (Kotflügel höher). Supra GRID ['..GGGGG.','..LLHLL.','..LLHLL.']. Prüf-Skript /tmp/multi.sh (vorne, schräg links/rechts, Seite, oben). Neue Regel 6 in CLAUDE.md. 964 ohne Foto-Vorlage gebaut (Bildseiten gesperrt).
- Julius: Supra-Änderung rückgängig, Voxel darüber auch Glas → GRID ['..GGGGG.','.LLLHLL.','.LLLHLL.'].
- Julius: außen hinter Glas dunkler Hintergrund statt Lampe → GRID ['..GGGGG.','.GLLHLL.','.GLLHLL.'].
- Julius: Auto im Tuning-Shop frei auf hochgefahrener Hebebühne, mit Finger drehbar, Reifen dürfen bei tiefem Fahrwerk nicht durchschauen. → interior.js buildLiftStage/buildLift (Raum ausgeblendet, LIFT_H 1,75, Orbit yaw/pitch/dist, Auto-Drehung nach 6 s), main.js Pointer/Pinch/Rad. Ursache Durchschauen: Kotflügeloberkante nur 1 cm über dem Radhaus-Ausschnitt und runde Schulter verengte hw. Fix in carModel.js: need = yc+WR+0,1, oberste Lage über dem Radhaus bleibt, hw bis topX auf Reifenbreite, Pritsche behält Radkästen. car.js: Wanken/Nicken auf 2,5 cm Radweg begrenzt. Prüfung: Strahltest (window.rayTest) über allen Rädern, SUSP 0/2 × 5 Posen, alle 11 Autos 0 Treffer. Bilder: prototyp/screens/tuning-hebebuehne.png, reifen-tief-alle.png. Hinweis: anderer Thread hat Läden fein gemacht (interiorRoom.js, this.room).
- Julius: „Es ist die Kamera die drehbar ist nicht das Auto.“ → Kamera fest (leicht von oben), Gruppe tilt (Boden + spin) kippt um Wagenmitte, spin (Hebebühne, Auto, Unterlicht) dreht. Boden einseitig, verschwindet beim Blick von unten. Bild: prototyp/screens/tuning-auto-dreht.png.
- Julius: Garage + Tuning neu (Skizzen: Zurück links unten, 3 Knöpfe rechts unten; im Tuning Zurück oben links, unten wischbare Icon-Leiste; Vorlage Icons, Segment-Balken). Umgesetzt: carModel `hinge` (Klapphaube: geschlossenes Auto als Raster gebaut, Außenhaut über dem Motorraum + 1 Lage darunter wird eigenes Teil mit Scharnier an der Kabinenseite, Rest der Karosserie exakt wie geschlossen; Motor 14 cm tiefer), Unterboden-Raster (2 Lagen unter dem Boden), lift.js (Säulen, Schlitten, 4 schwenkbare Arme), garage.js (Rolltor beweglich, Hof draußen, Ansichten home/over/engine/front/wheel/side/under/rear, playEnter/playLeave, setViewOffset für Auto links), holo.js (eigene Szene, Scissor-Viewport rechts), icons.js (16×16 Pixel-Icons). main.js: setGv-Zustände off/idle/anim/tune/panel, TUNE-Kategorien, gvItems/gvSelect/gvBack, Läden kaufen nur noch. Offen: Dyno beim Werte-Knopf, Tuning-Shop als Pixel-Laden (Julius-Bild: Teile an der Wand antippen).
- Julius: Kamera in der Garage drehen/zoomen → garage.orbitBy/zoomBy (Versatz um p.look, weich, Grenzen x ±5,7, y ≤ 4,6, z ≥ −3,7), main.js Pointer/Pinch/Rad auch in der Garage. Julius: Hologramm-Motor ganz, kleiner, ohne Hintergrund → CSS-Streifen weg, Ring/Kegel aus, Einpassung über Bounding-Sphere (r 0,5), Kameraabstand aus FOV und Seitenverhältnis. Julius: Motorsound in der Garage weg → audio.update garage: engGain/exGain/turboGain 0. Offen: Tuning-Shop als Pixel-Laden (angefangen, Patch noch nicht im Repo: Wand mit Teilen, antippen), Dyno beim Werte-Knopf.
- Julius: nichts darf an den Boden, Räder sind das Niedrigste → carModel MIN_CLEAR 0,03: Unterboden-Raster hängt höchstens bis 3 cm über Boden (bei Gewindefahrwerk im Wagenboden). Messung /tmp/clear.cjs (alle Autos × Fahrwerk × Auspuff × Bodykit × Reifen): Minimum 3,0 cm. CLAUDE.md Regel 7.
- Julius: Tuning-Shop wie sein Ladenbild → interior.js buildPartShop (Lochwand z −2,45, Tisch z −1,25, SPOTS je Kategorie mit Größe/Drehung/wall), setPartModel, pickPart, setPartFocus, updatePartShop (Kamera-Lerp, Wackeln, Spot). main.js: shopMake(k,i) über buildHoloPart, shopCat filtert die Liste, Klick im Raum wählt Kategorie, Listen-Klick tauscht das Ausstellungsstück. Hebebühnen-Bühne im Shop nicht mehr gebaut (buildLiftStage/setPart ungenutzt). Fix: Einfahr-Animation setzte nach openShop wieder die Garage.
- Julius: Supra hinten zu dick, Rücklichter fehlen. Befund: Heck war schon immer ein rundes Kissen (topProf 0→0,42, endRr, round), Rücklichter nur dünne rote Striche auf der Rundung. Angefangen: echte 3D-Rückleuchten (Patch /mnt/project-files/prototyp/wip/supra-ruecklichter.patch, noch nicht im Repo: Gehäuse-Ellipse je Seite, zwei runde Leuchten auf flacher Ebene zP). Warte auf Julius' Heckfoto, dann Heckblende/Stoßstange/Leuchten neu.
- Julius: im Shop Leiste + schwebendes Teil wie in der Garage, Zugang per Antippen im Raum, mehr Tische/Regale → gv-Zustand 'shop' (Klassen tune+shop), gvShopOpen(k), gvSelect-Shop-Zweig (Hologramm + Ausstellungsstück), data-buy im Info-Kasten, garage-ui im Shop aus, Tuning-Kamera ohne ViewOffset. Möbel: Lochwand x −5,2…−2,4 z −3,75, Werkbänke bei x −5,1 und −2,5 (z −1,7), Räderregal x 0,2 z −3,35, Podest x 0,3 z −1,4.
- 2026-12-09 Julius: Einstellen als eigener Knopf im Tuning, nicht in der Garage → TUNE-Ebene 1 bekommt Kachel data-setup (öffnet Panel nur mit Tab Einstellungen, gv.setupFromTune, Zurück → Tuning); 'setup' aus Fahrwerk-Subs und Garage-Tabs entfernt.

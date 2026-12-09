# 2026-12-09 – Auflösung 24/32, Motor passt in den Motorraum, neue Hauben

## Gewünscht (Julius)
- Vergleichsbilder: Wie viele Voxel/m hätte ein Pixel-Car-Racer-Auto (geschätzt 75–80 px/m)? Auto + Felge bei 16/24/32, aus mehreren Winkeln; Motor, Turbo, Auspuff bei 16/24/32; eingebaut mit offener Haube; 32er Teile im 24er Auto.
- Entscheidung: **Autos 24 Voxel/m, Bodykit/Spoiler usw. auch 24, Motorteile 32.** Alles auf `main` pushen.
- Motorteile dürfen nicht durch die Karosserie glitchen: beim Kompressor ein Loch in die Haube oder Teile innen abschneiden; nichts durch Haube, Seitenkarosserie oder in die Reifen. Der Motorraum darf sich minimal ändern, wenn z. B. ein Turbo mehr Platz braucht. Motorteile haben Vorrang und dürfen nicht verdeckt werden.
- Unterschiedliche Haubenformen mit verschiedenen Luftein- und -auslässen.

## Umgesetzt
- `src/carModel.js`: `VS = 1/24`; Felgen fest 1/48. Neuer Block „Motor einpassen“: `prepareEngine` baut den Motor fein, dann wird längs (Schritte 4 cm, Vorzug Spritzwand), quer (±8 cm) und in der Höhe die Lage mit dem wenigsten Abschneiden gesucht. Grenzen: Haube innen (Oberkante − 2 Auto-Voxel), Seitenwand (Breite − 10 cm), Reifen (Innenkante − 11 cm vorn wegen Lenkung, Radlage über den ganzen Federweg vom aktuellen bis zum tiefsten Fahrwerk), Kühler. Ölwanne darf unter den Wagenboden, bleibt aber ≥ 5 cm über der Straße (Regel 7 nachgemessen: 3 cm Luft bei allen 11 Autos, offen und zu). Lader-Voxel (`poke`) dürfen durch die Haube, die Haube bekommt dort ein Loch (`hoodHole`). Motorraum-Einbauten in den Spalten des Motors werden entfernt. Unterboden-Ölwanne entfällt, wenn der echte Motor drin ist. Kühler rückt bei langen Motoren bis 20 cm an die Front, Lüfterzarge nur, wenn Platz. Motor darf bis 20 cm unter das Windlauf-Blech.
- Vier neue Hauben (`hood: cowl, naca, gt, dual`) in `src/tuning.js` + `src/carModel.js`.
- `src/partsModel.js`: Teile-Raster `FG` (Grob-Koordinaten wie bisher, gespeichert 2× feiner = 32 Voxel/m), runde Formen fein über `fineDisc` (Zylinder, Scheiben, Schnecken, Rohre mit dünner Wand). Turbos in echter Größe, längs eingebaut (`turboL`), hinten-oben am Krümmer; T42 ganz oben mit Steigrohr, schaut durch die Haube. Zentrifugal-Lader vorn seitlich am Block. Motoren eine Ölwannen-Lage flacher (`g.flat`), Wankel-Deckel eine Lage flacher. Motor wird auf den Block zentriert (Lader mittig).
- Prüfwerkzeug `tools/carview.js`: `window.hood = 1` (Haube offen), `shots([[winkel, höhe, abstand], …], fokusZ, fokusY, spalten)`; Statistik des Einpassens in `model.group.userData.engFit`.
- Prüfung: 11 Autos × alle Motoren/Turbos/Kompressoren/Ansaugungen durchgerechnet: abgeschnitten meist 0–2 %, Extremfälle (V12-Swap im RX-7, Biturbo + Einzeldrosseln) bis ~2–6 %. Sichtprüfung aus mehreren Winkeln, im Spiel Garage → Leistung → Turbo (Haube offen, T42-Vorschau, Hologramm), keine Konsolenfehler.

## Offen
- Bauzeit: Spielerauto ~0,2 s, mit Klapphaube (Garage) ~0,4 s pro Umbau. Ggf. optimieren (geschlossenen Zweitbau sparen).
- Verkehr nah und Polizei noch 16 Voxel/m (siehe `docs/objekte-aufloesung.md`).
- Hologramme einiger Teile (Felgen, Flügel, Lippe) in `src/holo.js` noch 16 Voxel/m.

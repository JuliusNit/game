# 2026-12-08 – Viele neue Tuningteile

## Gewünscht
Julius wollte (per Sprache, teils unverständlich, Nachricht brach bei „Und“ ab): mehr Auspuffe, optisch verschieden, auch herausstehende (dicke „Kanone“, Rohre nach oben); Luftfilter in verschiedenen Arten; Kompressoren in mehr Stufen; Nitro-Flaschen, die im Kofferraum eingebaut werden (verschiedene Flaschen); echtere Turbos und mehr Motor-Stufen; Regler für Radstand, Sturz usw., abhängig von gekauften Teilen; Federn einzeln (Tiefe, Farbe sichtbar, Dämpfer); Bodykit getrennt in Front, Heckflügel, Kotflügel/Radläufe, Seite, frei kombinierbar, mehrere Kit-Stile (Widebody/Overfender); Lack mit Flammen, Metallic/Matt, Folien.

## Umgesetzt
- `src/tuning.js`: neue Teile-Kategorien (engine, intake, turbo, compressor, nitro, exhaust, gearbox, suspension, arms, tires, rims, front, side, rear, fender, wing, hood, lights) in Gruppen Motor/Fahrwerk/Karosserie/Licht; FINISHES (Lackarten), LIVERIES (Folien) mit Akzentfarbe; Regler-Werte `tune` je Auto, `tuneRanges()` hängt an Fahrwerk/Achse; Spielstand v3 mit Migration der alten Teile-Indizes.
- `src/car.js`: Kompressor-Ladedruck (Verdränger ab Standgas, Zentrifugal mit Drehzahl), Nitro (Taste N/NOS-Knopf, ab 2500 U/min, füllt langsam nach, Spülventil), Lenkwinkel-Kit, Sperre.
- `src/carModel.js`: Bodykit-Teile, Turbo/Roots durch die Haube, Hauben, alle Auspuffstile, Nitro-Flaschen (Kofferraum offen in Garage/Shop, Pickup auf der Ladefläche), Federn/Luftbälge im Radhaus, Sturz, Spurplatten, Folien, Lackarten.
- `src/partsModel.js`: Ständer-Modelle für alle neuen Teile, Motor mit Lader/Luftfilter.
- `src/main.js`: Shop-Gruppen-Chips, Lack-Tab (Lackart, Folie, Akzentfarbe), Garagen-Regler, NOS-HUD und Knopf, blaue Nitro-Flamme.
- `tools/carview.html`: Prüfansicht aus 6 Winkeln (Regel 6).
- Geprüft: Renderansichten (Kompressoren, T42, Zoomies, Kanone, Stacks, Flügel, Overfender, Widebody, Sturz, Nitro S14/F-150, Folien), im Spiel Kauf, Einbau, Regler, Nitro; Build ohne Fehler, Konsole ohne Fehler.

## Offen
- Federn sind im Radhaus von außen fast nur von unten zu sehen (Reifen verdeckt sie); Farbe gut auf dem Shop-Ständer sichtbar.
- Nitro-Flaschen im Shop sieht man nur, wenn man das Auto zum Heck dreht.
- Was Julius nach „Und“ noch sagen wollte, ist unbekannt.

## Zusammenführung mit main
- Auf main war inzwischen der Tuning-Ablauf neu (Garage mit Hebebühne, Tuning-Leiste und Hologramm, Tuning-Shop als Teileladen). Die neuen Teilearten hängen jetzt dort: Leistung (Motor, Luftfilter, Turbo, Kompressor, Nitro, Auspuff, Getriebe), Fahrwerk (Federung, Achse, Einstellungen = Regler, Reifen, Felgen), Optik (Lack, Lackart, Folie, Akzentfarbe, Front, Schweller, Heck, Kotflügel, Flügel, Haube, Licht, Neon). Im Teileladen stehen unten Kacheln für jede Teileart.
- Regler sind ein eigener Garagen-Reiter „Einstellungen“. CSS-Klasse der Regler heißt `.tunerow` (`.tune` war schon vom Garagen-Tuning belegt und machte das Bild schwarz).
- Unterboden-Auspuff von main kennt die neuen Anlagen (Kanone = Titan, Quad = doppelt, Zoomies ohne Leitung nach hinten); Turbo-Sound: T35/T42 = großer Lader, Kompressoren heulen.

## Nachtrag: mehr Details und Felgen
- Julius: Auspuff-Endrohre waren volle Kreuze → jetzt hohle Rohre mit Ruß innen; mehr Details/Farben an allen Teilen (Auspuff, Turbo, Nitro, Fahrwerk, Getriebe, Luftfilter). Regal-Teil im Laden dreht nicht mehr, wird nur vorgezogen.
- Felgen: 6 neue Formen + Felgenfarbe (`RIM_COLORS`, je Auto gespeichert). Muster werden aus dem Winkel ab oben berechnet → links/rechts spiegelgleich.
- **Offen (Entscheidung Julius):** Bei 16 Voxel/m ist die Felgenfläche nur ca. 6×6 Voxel, feine Speichen sind dort nicht darstellbar. Prüfansicht kann Räder testweise feiner rastern (`window.rimRes = 0.0625/3` in `tools/carview.html`, Zoom `'wheel'`); im Spiel bleibt es bei 16 Voxel/m (Regel 5), bis Julius eine Ausnahme für Felgen erlaubt.
- Prüfansicht: `showPart(kind, index)` zeigt ein Einzelteil aus 6 Winkeln.
- **Entschieden:** Julius erlaubt feinere Felgen. Räder der Spielerautos haben jetzt 48 Voxel/m (`rW = r / 3` in `carModel.js`), die Felgenfront bleibt 1 Auto-Voxel tief, der Reifen-Profilring ebenso. Regel 5 in `CLAUDE.md` und `docs/objekte-aufloesung.md` nennen die Ausnahme.

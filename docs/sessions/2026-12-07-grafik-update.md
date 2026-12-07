# Session 2026-12-07 (2) – Grafik-Update nach erstem Feedback

## Feedback von Julius
- Autos detaillierter. Garage bleibt so, wie sie ist.
- Knöpfe ebenfalls im Pixel-Stil, „alles sollen Pixel sein“.
- Kamera weiter oben, nicht so direkt von hinten.
- Aufwendigere Grafik, gerne herumprobieren.

## Umgesetzt
- **Autos:** doppelt so feine Voxel (0,125 m). Schräge Front- und Heckscheibe, Spiegel, Türfugen und Griffe, Sicke, Blinker, Kennzeichen, Diffusor, runde Radhäuser und Reifen, Felgen mit Speichen (je nach Bodykit in Silber/Schwarz/Gold). Widebody-Kotflügel folgen den Radläufen, Flügel mit Endplatten, Carbon-Optik.
- **Kamera:** höher (ca. 7 m) und weiter weg, folgt weicher und mehr der Fahrtrichtung (im Drift sieht man das Auto schräg). Schiebt sich nicht mehr in Gebäude.
- **Pixel-UI:** Pixel-Schriften (Pixelify Sans, Press Start 2P), eckige Knöpfe mit Pixel-Kanten, Lenkrad als Pixel-Art, eckige Minikarte.
- **Grafik:** Pixel-Look-Modus (Bild wird in niedriger Auflösung gerendert und scharfkantig hochskaliert), Schatten standardmäßig an, Farbverlaufs-Himmel mit Pixel-Sonne, Sterne nachts, Voxel-Wolken, Wasser mit Wellen und Glitzern, Bremsspuren beim Driften, Scheinwerferkegel auf der Straße, Lichtkegel unter Laternen plus echte Lichter in der Nähe nachts, ACES-Tonemapping.
- **Grafik-Knopf (⚙️)** wechselt jetzt zwischen „Pixel-Look“, „Scharf“ und „Schnell (ohne Schatten)“.
- **Ausprobiert:** Stadtverkehr. 14 Autos fahren auf den Spuren (Rechtsverkehr), biegen an Kreuzungen zufällig ab und bremsen vor dem Spieler. Wer bei einer Verfolgung einen Unfall baut, bekommt mehr Fahndung.

## Offen
- Performance auf echten Handys prüfen (Schatten + Verkehr).
- Autoform weiter verfeinern (mehrere Karosserie-Typen?).

## Nachtrag: Handy-Layout am PC
- Die Touch-Steuerung (Pedale + Lenkrad) wird jetzt auch am PC angezeigt. Das Lenkrad lässt sich mit gedrückter Maus im Kreis kurbeln, die Pedale per Klick bedienen.
- W/S/Leertaste lassen die Pedale auf dem Bildschirm mit aufleuchten, A/D drehen das Lenkrad sichtbar.
- Der 📱-Knopf (nur am PC) blendet die Bildschirm-Steuerung aus und wieder ein.

# Session 2026-12-07 (3) – Feine Welt, echte Läden, Minimap, Testmodus

## Wünsche von Julius
- Gebäude, Laternen, Pflanzen in derselben Auflösung wie das Auto.
- Minimap antippen zum Vergrößern.
- Läden und Bank echt: in den Kreis fahren, aussteigen (Knopf nur dort), in den Laden gehen, dort einkaufen/Bankgeschäfte. Läden gestaltet.
- Bug: an der Bank fuhr das Auto von selbst rückwärts.
- Fluss soll sichtbar fließen.
- Unendlich Geld und Kamera noch weiter oben.
- Frage nach Gratis-Quellen für Modelle → siehe docs/assets.md.

## Umgesetzt
- **Pixel-Texturen** (8 × 8 Pixel pro Meter = 0,125 m wie das Auto) auf allen Blöcken: Backstein, Putz, Paneele, Fenster mit Rahmen und Kreuz, Gehwegplatten, Asphalt, Gras, Kies-Dach, Brückenbeton … Die Welt bleibt aus 1-m-Blöcken (Kollision, Leistung).
- **Feine Modelle (0,125 m)** per Instancing: Laternen mit Ausleger, Bäume (3 Sorten, Detailstufen: nah 0,125 m, mittel 0,25 m, fern 0,5 m), Büsche mit Blüten, Blumen, Parkbänke, Mülleimer, Hydranten, Klimageräte an Fassaden, Lüfter/Antennen auf Dächern.
- **Fluss fließt**: Strömungsstreifen und Schaumpixel wandern flussabwärts, Wellen bewegen sich mit.
- **Echte Läden**: Im Kreis vor Garage/Bank/Tuning-Shop/Möbelhaus anhalten → Knopf „🚶 Aussteigen“. Die Spielfigur steigt aus und läuft zur Tür, dann Innenraum mit fester Kamera: Bank (Marmor, Schalter mit Glas, Tresor, Geldautomat), Tuning-Shop (Regale mit Reifen/Felgen/Turbos, getuntes Ausstellungsauto, Theke), Möbelhaus (Sofas, Sessel, Stehlampe, Regal). „Zurück zum Auto“ lässt die Figur wieder einsteigen.
- **Bug behoben**: Beim Shop-Besuch wurde „Bremse“ gesendet, was im Stand den Rückwärtsgang einlegte. Jetzt steht das Auto mit Handbremse.
- **Große Karte**: Minimap antippen → ganze Stadt mit Legende, antippen zum Schließen. Minimap ist jetzt eckig.
- **Testmodus „Unendlich Geld“** (standardmäßig an, unter „Werte“ abschaltbar).
- **Kamera**: 🎥-Knopf mit drei Höhen (Nah, Hoch = Standard, Sehr hoch).

## Hinweise
- Szene hat ca. 1,2 Mio. Dreiecke. Auf schwachen Handys ggf. ⚙️ → „Schnell“.

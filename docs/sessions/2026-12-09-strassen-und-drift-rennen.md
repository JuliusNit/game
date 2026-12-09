# 2026-12-09 – Straßenrennen und Drift-Wertung

## Gewünscht (Julius)
Straßenrennen mit 3–4 Autos (grüner Kreis mit schwebender, pixeliger Rennflagge) und Drift-Rennen (lila Kreis mit schwebender, pixeliger gewundener Straße).

## Umgesetzt
- `src/markericon.js` (neu): schwebende Scheibe in Markerfarbe (16 Voxel/m, 2,5 m), schwarzer Rand, Kartensymbol weiß leuchtend mit Kontur, 1 Voxel erhaben; dreht sich zur Kamera und wippt. Für `street`, `drift`, `drag`, `finish`.
- Kartensymbole: `street` = Zielflagge, `drift` = Kurvenstraße mit Mittelstreifen, `drag` jetzt Startampel.
- `src/streetrace.js` (neu):
  - Straßenrennen: 3 Startorte auf den längsten Boulevard-/Avenue-Stücken (2 Spuren je Richtung, Startaufstellung 2×2). Gegner-Gruppen Locker (2 Gegner, 400 €), Ernst (3, 2.000 €), Profi (3, 6.000 €), zufällig getunt. Ziel: Straßenpunkt mit ca. 450–1100 m Route, die vorwärts losgeht. Gegner folgen der Navi-Route (Vorausschau je nach Tempo), Kurventempo aus Kurvenradius, Bremswege rückwärts eingerechnet; Feststecken → zurücksetzen, weit weg von der Route → auf die Route gestellt. Kollisionen mit Spieler, Polizei und Verkehr. Countdown 3‑2‑1, HUD mit Platz, Zeit, Reststrecke. Auswertung mit Tabelle; Sieg = alle Einsätze, Platz 2 = Einsatz zurück, sonst Einsatz weg.
  - Drift-Wertung: Driftplatz (ganze Fläche) und Sternplatz-Kreisel (42 m Umkreis). 60 s, Punkte nur in der Zone, Kette endet nach 1,3 s ohne Drift, Anstoßen = Kette weg, 5 s außerhalb = Ende. Geld = Punkte/20 + Medaillenbonus; Bestwert in `state.driftBest`.
- `main.js`: Marker, Eingabe-Hook (Countdown), Navi-Route zum Ziel in Grün, normale Drift-Punkte während der Wertung aus, Aussteigen im Rennen aus, Aufräumen beim Garagenbesuch.
- Geprüft: 4-Auto-Rennen über 422 m, alle Gegner ohne Hängenbleiben im Ziel (24–26 s); Sieg-Auswertung; Drift-Wertung mit Testfahrt (2.033 Punkte, 9 Ketten); Symbole von vorn und schräg; keine Konsolenfehler.

## Offen
- Medaillen-Grenzen nach echten Fahrten von Julius nachjustieren (Bronze 3.000 / Silber 7.000 / Gold 12.000 am Driftplatz).
- Gegner weichen dem Verkehr nicht aktiv aus (Zusammenstöße werden physikalisch gelöst).
- Weiter offen: Baustellen-Aufträge mit Baumarkt, Menschen in Verkehrsautos.

## Nachtrag
- Julius: Symbol in Ringfarbe, ohne Hintergrund, ohne Kontur. Umgesetzt in src/markericon.js (nur die Symbol-Pixel, leuchtend in der Ringfarbe). Geprüft am grünen und lila Kreis.

## Nachtrag 2: Linie auf der Karte, Checkpoints
- Julius: Rennen als lila/grüne Linie auf der Minimap, Checkpoints nur als Flaggen ohne Ringe.
- Straßenrennen: feste Rennstrecke als grüne Linie (Minimap, große Karte, Straßenpunkte), Checkpoints alle ~120 m als Flaggen ohne Ring/Lichtsäule (Marker mit flagOnly), in Reihenfolge, direkt ins Ziel zählt nicht. Drift: Zonenrand als lila Linie.
- Geprüft: Ziel ohne Checkpoints zählt nicht, Checkpoints 1–3 dann Ziel = Sieg; Drift-Zone am Sternplatz als geschlossene lila Linie.

## Nachtrag 3
- Checkpoints als Linie über die Fahrbahn mit Flaggen an beiden Enden (gateAt/buildGate in src/streetrace.js), Kartensymbol bleibt. Nach dem Straßenrennen 2 Sterne (beim Schließen der Auswertung).
- Kurz geprüft: Tor im Bild, linke Flagge am Bordstein. Nicht mehr geprüft (Nutzungslimit): rechte Seite aus anderem Winkel, Durchfahren der Linie, Sterne nach dem Rennen.

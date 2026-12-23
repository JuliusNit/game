# 2026-12-23 – Mittelhohe Häuser ohne Lücken um Kurven

## Gewünscht (Julius)
- Mittelgroße Häuser stehen auf geraden Stücken Kante an Kante, in Kurven und unklaren Ecken entstanden große Lücken. Dort sollen Häuser um die Kurve gehen, gern als Trapez, und die ganze Fläche füllen.
- Nur die mittleren Häuser, nicht die Hochhäuser. Das Keilhaus (Bank) bleibt, wie es ist.

## Umgesetzt (`src/neuwelt/haeuser.js`)
- `denseLoop`/`denseHouse` für Zone `mid`: Nachbarhäuser teilen sich dieselbe Seitenwand. An einem Knick steht sie auf der Winkelhalbierenden, die Häuser werden Trapeze. Eckhäuser nur noch an annähernd rechten Winkeln.
- `fitHouse` schneidet Häuser an Blockkante und Nachbarn zu (Grundrisse mit 3 bis etwa 8 Ecken). Reststücke werden eigene Häuser oder gehen im Nachbarn auf.
- Schmale Blöcke füllt ein Haus von Straße zu Straße, mitteltiefe teilen sich zwei Zeilen.
- `openYard` (Einfahrt durch Weglassen eines Hauses) nimmt bevorzugt gerade Häuser, damit in Kurven keine neue Lücke entsteht.

## Geprüft
- `tools/hauscheck.mjs` (neu) misst Lücken und zeichnet eine Karte von oben: vorher 77 Lücken in 53 Blöcken, jetzt 25 Öffnungen, davon rund 20 gewollte Garageneinfahrten und Wohngassen.
- Hochhaus-Grundrisse und Bank sind gleich wie vorher, Läden, Garagen und Treffen an ihren Plätzen (zwei Läden 4 bis 15 m verschoben).
- 3D-Bilder von Kreiseln und Kurven aus mehreren Winkeln.

![Kurven und Kreisel](bilder/2026-12-23-haus-ecken.jpg)
![Karte von oben: grün mittel, blau hoch, gelb klein, rot Öffnung](bilder/2026-12-23-haus-ecken-karte.png)

## Offen
- Frei bleiben die Spitze des Dreiecksblocks bei 591/188, der Rand an der Tunnelrampe 787/376 und der Streifen an der Bahntrasse 242/280 (zu schmal für Häuser).
- Lose Mittelhäuser im Küsten-Wohnviertel und an Wohngassen stehen weiter einzeln.
- Hochhaus-Blöcke an Kreiseln haben noch Lücken (nicht gewünscht zu ändern).

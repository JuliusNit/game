# 2026-12-11 – Mittelhohe Häuser der neuen Welt

## Gewünscht
Julius: „mach die mittelgroßen Häuser in Vierteln, die verschwimmen, so aus den gezeigten Stilen, die mit Stil eins bitte gerne mit Rettungstreppen so wie Bild eins.“ Vorlagen: NY-Backsteinhäuser mit Feuertreppen, Shinjuku/Akihabara/Shibuya mit Leuchtschildern, Backstein-Loft mit hohen Fenstern.

## Umgesetzt
- Neues Modul `src/neuwelt/mittelhaus.js`: `planMid` (Hauptthread, nur Zahlen) und `midOps` (malt eine Säule). `towerVox` in `hochhaus.js` malt Türme und Mittelhäuser (`T.mid`), `midLOD(V)` setzt die Detailstufe.
- `haeuser.js`: Häuser ab 11 m gehen in `pend`; unter 26 m wird `planMid` benutzt. Je Kante wird zusätzlich `street` bestimmt (Abstand zur Straße 1,2 m vor der Kante < 1,6 m).
- Drei Stile als Zahlenvektoren mit je zwei Mittelpunkten im Stadtring (r ≈ 300–330 m), Mischung nach verzerrtem Abstand + Zuschlag je Haus (JIT 1,3). Ja/Nein-Merkmale (Ziegel, Lisenen, Bogenfenster, Feuertreppe, Schilder …) werden gegen den Mischwert gewürfelt, daher Mischformen im Übergang.
  - NY Backstein: Ziegel (7 Töne, Textur BRICK), Stürze/Sohlbänke, gestuftes Gesims mit Zahnschnitt, Feuertreppen (über 2–3 Achsen, Gitterrost, Geländer mit Stäben, Konsolen, Zickzack-Treppen mit Stufen und Handlauf, Loch im Podest über der Treppe, Fallleiter bis 2,4 m, Steigleiter übers Gesims), Läden mit Holztüren, Markisen, Wassertank.
  - Tokio: Fliesenfassaden, Fensterbänder mit Alu-Sprossen, senkrechte Leuchtschilder (Ecken + Achsgrenzen, Zeichen aus 3×3-Zellen auf beiden Seiten), Werbetafeln je Stockwerk, bunte Ladenblende mit Schrift, Dach-Reklame auf Stützen, Klimageräte.
  - Loft: Lisenen, Segmentbogen-Fenster mit Sprossenraster und dunklem Ziegelbogen, Steinsockel, Blechgesims auf Ziegel-Auskragung, Kugellampen.
- Farb-IDs 192–223 (alte `facadeId` in `blocks.js` jetzt bis 191; in der neuen Welt unbenutzt).
- Geprüft in `tools/neuwelt.html` (Vorschau `game-2`): je Stil vorne, schräg links/rechts, oben, Seite, Fußgänger; Feuertreppe nah aus vier Winkeln; Übergänge; Fernstufen. Keine Konsolenfehler. Ein Haus braucht ~34 ms zum Voxeln (24/m).

## Offen
- Kleine Häuser (hellgrün, < 11 m) sind noch Platzhalter.
- Leuchtschilder leuchten nachts noch nicht (neue Welt hat keine Nacht).
- Feuertreppen nur an Straßenseiten; Hinterhöfe ohne.

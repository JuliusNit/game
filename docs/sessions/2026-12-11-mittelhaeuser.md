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
- Feuertreppen nur an Straßenseiten; Hinterhöfe ohne.

## Nachtrag: Neon nachts
Julius: „die Neon-Schilder sollen nachts wie auf den Bildern leuchten, also manchmal die Schrift, manchmal der Hintergrund und die Schrift, manchmal nur Hintergrund.“
- Leuchtfarben = Kopien der Schilderfarben mit `group: 'neon'` (IDs 184–190). `Cols.mesh(buf, nb)` legt sie in einen eigenen Puffer, `chunkGroup` zeichnet ihn mit `neonMat()` (Lambert + `totalEmissiveRadiance += vColor * uNeon`), `NEON.value` 0 bei Tag, 1 nachts.
- Je Schild (Fahne, Tafel, Dach-Reklame, Ladenblende) würfelt `glowMode` eine von drei Arten: 0 nur Schrift (Grund dunkel), 1 Grund + Schrift, 2 nur Grund (Schrift dunkel/unbeleuchtet).
- Flug-Ansicht: Knopf „Nacht“ bzw. `setNight(true)` (dunkler Himmel, Mondlicht).
- Korrektur: `facadeId` wieder bis 223. Die alte Welt würde sogar bis 253 belegen; mit 191 hatte sie Varianten verloren. Neue-Welt-IDs 184–223 überschneiden sich damit, beide Welten laufen nie zusammen.
- Geprüft: Nacht (Straße schräg, nah, vorne), Tag unverändert, keine Konsolenfehler. Bild: `bilder/2026-12-11-neon-nacht.jpg`.
- Offen: Fenster und Laternen leuchten nachts in der neuen Welt noch nicht.

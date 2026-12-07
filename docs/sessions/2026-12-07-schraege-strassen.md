# Session 2026-12-07 – Schräge Straßen

## Gewünscht
„Mache Straßen nicht so blockig, sondern mit Schrägen, damit das Auto besser fährt.“

## Ursache
Jede Straßenzelle wurde beim Stempeln auf ganze Meter gerundet (`roadY = Math.round(p.y)`), die Physik las die ganzzahlige Spalten-Oberkante (`top[]`). Rampen und Bergstraßen waren dadurch 1-m-Treppen, das Auto ruckelte/hüpfte von Stufe zu Stufe.

## Umgesetzt (`src/world.js`)
- `roadF[]`: exakte Fahrbahnhöhe pro Zelle (Pfade, Plätze, Stadtstraßen) zusätzlich zu `roadY`.
- `buildRoadSlopes()` (am Ende von `generate()`): Eckhöhen = Mittel der angrenzenden Straßenzellen (`cornerH`). Zellen, deren Ecken nicht alle auf Blockhöhe liegen, werden `slopeCell`: oberste Blöcke entfernt, Oberflächen-Block (Asphalt/Markierung) gemerkt (`slopeInfo`, `slopeTop`).
- `buildSlopeMesh()`: schräge Vierecke + Seitenschürzen zu Nicht-Schrägen-Nachbarn, gleiche Attribute wie der Voxel-Mesher (Farbe, `tile`) → gleiche Pixel-Texturen, Schnee usw. Wird in `buildMeshes()` angehängt.
- `topAt()`: auf Schrägzellen bilineare Interpolation → Auto, Verkehr, Kamera, Spuren nutzen automatisch die glatte Höhe.
- Minimap nimmt bei Schrägzellen den gemerkten Oberflächen-Block.
- ~12 800 Schrägzellen. Getestet: Serpentine steigt gleichmäßig (~0,06 m pro 1 m), Zubringer-Rampe bei 50 km/h ohne Abheben, Neigung stetig bis ~9°.

## Offen
- Gelände neben der Straße und Leitplanken bleiben blockig/stufig (bewusst, Blockstil).
- Querneigung (Rollen des Autos) wird nicht aus dem Gelände berechnet.
- Parallel arbeitete eine andere Session an `world.js`/`main.js` (Leitplanken, `barriers.js`); Änderungen hier sind kleine, gezielte Einfügungen.

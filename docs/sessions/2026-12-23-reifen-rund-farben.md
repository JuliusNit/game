# Driftreifen abgerundet, Farben für Semislicks (2026-12-23)

**Gewünscht:** Driftreifen auch abgerundet, mehr Farben für die Semislicks.

**Umgesetzt**
- `src/carModel.js`: Driftreifen haben dieselbe abgerundete Schulter wie Serien-, Sport- und Semislick-Reifen (äußerste Pixelreihe der Kante weg). Raddurchmesser und Lenkeinschlag unverändert (alle 11 Autos nachgemessen).
- `src/tuning.js`: `TIRE_COLORS`, 12 Farben für die Flankenschrift der Semislicks (Gelb ab Werk, Weiß, Rot, Orange, Blau, Türkis, Grün, Neongrün, Pink, Lila, Bronze, Silber). `state.tireColor` wird je Auto gespeichert.
- `src/main.js`: Garage → Tuning → Fahrwerk → „Reifenfarbe“ (kostenlos), nur sichtbar, wenn Semislicks eingebaut sind. Eigenes Symbol in `src/icons.js`.

**Offen:** Gegner und Verkehr nutzen die neuen Farben nicht (Semislicks der Gegner bleiben gelb).

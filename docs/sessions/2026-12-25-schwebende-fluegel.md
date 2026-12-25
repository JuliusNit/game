# Schwebende Heckflügel (2026-12-25)

**Gewünscht:** Julius: „manche Flügel schweben“ (Bild aus der Garage: Stütze endet unter dem Blatt in der Luft).

**Ursachen und Umsetzung (`src/carModel.js`):**
- **NSX (Alu, Geschwungen, Clubsport, Serie):** Die Füße standen auf dem Motordeckel. Sobald die Garage den Deckel als eigenes Teil baut, wurde dort alles weggeschnitten. Jetzt stehen die Füße hinter dem Deckel (`kMax` über `z0: 0.42` bei Mittelmotor), und alle Flügel-Zellen bleiben am Auto (`wingStay`).
- **Porsche 964:** Über dem ausgeschnittenen Motorraum fanden die Füße kein Blech und standen woanders, Reste blieben beim Öffnen am Auto. Jetzt kommt der ganze Flügel vom geschlossenen Auto und klappt mit dem Deckel (`wingLid`).
- **Entenbürzel:** Beim Delta sitzt er an der Dachkante (`wingZ`) statt hinter der Scheibe, bei abfallendem Heck (Impreza) reicht er bis aufs Blech.

**Geprüft:** alle 16 Autos × 8 Flügel plus Serie, in Garage/ohne Haube/mit Nitro, dazu `node tools/wingcheck.mjs` mit Bodykits (prüft jetzt alle Flügel, vorher nur die vier neuen). Keine losen Voxel.

**Offen:** nichts bekannt.

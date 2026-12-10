# 2026-12-10 – Reifen-Optik, Felgenrand, Bremssättel

**Wunsch (Julius):** Reifen sollen je Sorte unterschiedlich aussehen (Drift ganz schwarz, die anderen passend anders). Felgen am äußersten Rand einen Pixel nach innen versetzt, damit klar ist, wo die Felge ist. Neue Tuningoption Bremssättel mit verschiedenen Arten, Farben und Stärken; Sättel drehen beim Fahren nicht mit, sind aber durch die Felge sichtbar.

**Umgesetzt:**
- `src/carModel.js` (`wheelGeo`): Rad in Lagen aufgebaut (je 1 Auto-Voxel): 0 Felgenfront, 1 tiefe Speichen (Deep Dish/dreiteilig), 2 Bremssattel, 3 Bremsscheibe, 4 Sattelbrücke, ab 5 Ankerblech; Felgenbett am Rand durchgehend. Äußerster Felgenring (1 Rad-Pixel) einen Pixel zurückversetzt. Reifenlook über `st.tireLook` (Profil, Flankenring, Flankenschrift `C.TIRELET`). Bremssattel (`C.CALS`, Schriftzug `C.CALT`) als eigenes Mesh `wheels[i].cal` am Pivot: lenkt mit, dreht nicht mit. Verkehr/Polizei (grobe Räder) bleiben bei der einfachen Bauweise.
- `src/tuning.js`: Reifen mit `look`, neues Teil `brakes` (kind 0–3, `brake` = Bremskraft-Faktor, Werksfarbe), `CALIPER_COLORS`, `caliperColor` je Auto. computeStats liefert `caliper`, `brakeKind`, `brakeF`, `tireLook`.
- `src/car.js`: Bremskraft × `brakeF`. `src/main.js`: Unterpunkte „Bremsen“ und „Sattelfarbe“ unter Fahrwerk, Hologramm zeigt Rad samt Sattel (`src/holo.js`).
- `tools/carview.js`: `wheelShots(list, winkel, auto, drehung, abstand)` für Rad-Nahaufnahmen; `_spin` je Zeile.
- `C.CALIPER` (Batteriepol, Nitro-Etiketten) ist jetzt fest rot und hängt nicht mehr an der Sattelfarbe.

**Nachtrag:** Reifenschulter abgerundet: bei Serie/Sport/Semislick fehlt an beiden Kanten die äußerste Pixelreihe (Drift bleibt kantig und ganz schwarz).

**Offen:** Gegner in Straßen-/Drag-Rennen bekommen noch keine zufälligen Bremsen/Sattelfarben. Bremskraft ist ein einfacher Faktor (über dem Grip-Limit unrealistisch, spielerisch gewollt).

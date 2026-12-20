# 2026-12-20 – Auto fährt gerade in die Garage

**Gewünscht:** Das Auto fuhr schräg/quer in die Garage ein (Screenshot), es soll gerade einfahren.

**Ursache:** Beim Hineingehen zu Fuß ruft `updateCity` (Laufweg) `enterGarage()` auf. Danach lief der restliche Stadt-Frame weiter, `player.syncModel(playerModel)` setzte Fahrtrichtung (`heading`), Neigung und Rollen aus der Stadt auf das neu gebaute Garagen-Auto. `garage.place()` setzte nur die Position zurück, nicht die Drehung.

**Umgesetzt:**
- `src/main.js`: `syncModel` nur noch, wenn `mode === 'city'`.
- `src/garage.js` `place()`: Gruppe und Karosserie werden immer auf Drehung 0 gestellt.
- Geprüft per `__game`: heading 1,1 + roll 0,1 gesetzt, `enterGarage()` + Stadt-Schritt → Rotation 0/0; auch nach manuellem `syncModel` setzt `garage.update` sie auf 0.

**Offen:** nichts.

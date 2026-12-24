# Unendlich Geld: wieder alle Autos (2026-12-24)

**Gewünscht:** Im Testmodus „Unendlich Geld“ sollen wieder alle Autos dir gehören (am 23.12. abgeschaltet, weil der F-150 ungefragt neben dem Startauto stand).

**Umgesetzt:**
- `unlockAll()` (`src/tuning.js`) gibt nach der Startauto-Wahl alle Autos, aber ohne Stellplatz. `unlockGarages()` parkt nur noch das aktuelle Auto von selbst.
- Garage → Autos: Liste „Deine anderen Autos“ mit „Herholen“ (freier Platz) oder, nur im Testmodus bei voller Garage, „Tauschen“ (nimmt den Platz des aktuellen Autos und wird gefahren).
- Autohaus: Knopf bei eigenen Autos heißt „Gehört dir schon“.

**Offen:** Schaltet man „Unendlich Geld“ aus, bleiben die Autos (wie Teile und Lacke) im Besitz.

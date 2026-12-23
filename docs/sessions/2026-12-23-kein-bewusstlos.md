# Kein Bewusstlos-Werden mehr (2026-12-23)

- **Gewünscht:** Das Bewusstlos-Werden entfernen.
- **Umgesetzt:** `knockedOut` in `src/main.js` ist weg (kein Versetzen neben das Auto, kein Auftragsverlust, keine Meldung). Ohne Fahndung sinkt `game.hp` höchstens auf 1 und erholt sich wie bisher.
- **Unverändert:** Bei Fahndung führen 0 Leben weiter zu `killedInChase` (Garage, Bargeld weg). Umgeworfen werden (kurz liegen, wieder aufstehen) gibt es weiterhin.
- **Offen:** nichts.

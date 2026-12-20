# 2026-12-20 – Unendlich Geld: alle Autos

**Gewünscht:** Im Unendlich-Geld-Modus soll man auch alle Autos besitzen.

**Umgesetzt:**
- `unlockAll` (`src/tuning.js`) trägt jetzt alle `CARS` in `state.cars` ein – aber erst, wenn das Startauto gewählt ist (`starterPending`), damit die Startauto-Wahl bleibt.
- Nach der Startauto-Wahl ruft `main.js` im Testmodus `unlockAll` erneut auf (die Wahl setzt `cars = [id]`).
- Greift auch beim Laden eines alten Spielstands und beim Einschalten unter „Werte“. Text im Schalter angepasst.
- Geprüft im Browser: neuer Spielstand → Startauto → 11 Autos; alter Spielstand mit 1 Auto → nach Laden 11; keine Konsolenfehler.

**Offen:** Ausschalten des Modus nimmt Autos (wie Teile) nicht wieder weg.

# 2026-12-18 – Bodykit-Einzelteile einbaubar

**Gewünscht:** Nach dem Kauf eines Bodykit-Sets im Shop zeigten Front, Schweller, Heck und Kotflügel in der Garage „gekauft“, aber der Knopf sagte „Nur im Bodykit-Set …“. Man soll sie einfach einbauen können.

**Ursache:** `grantKit` schaltet die Teile beim Kauf korrekt frei (`state.owned`). In `renderGv` (src/main.js) wurde aber `x.it.fromKit` vor dem Fall „gekauft → EINBAUEN“ geprüft, darum war der Knopf immer gesperrt.

**Umgesetzt:** Die Sperre „Nur im Bodykit-Set“ greift nur noch, solange das Teil nicht besessen wird. Im Spiel geprüft: Street-Set gekauft → Garage → Optik → Front → Street-Front zeigt „EINBAUEN“ und lässt sich einbauen.

**Offen:** nichts.

# 2026-12-18 – Bodykit-Einzelteile einbaubar

**Gewünscht:** Nach dem Kauf eines Bodykit-Sets im Shop zeigten Front, Schweller, Heck und Kotflügel in der Garage „gekauft“, aber der Knopf sagte „Nur im Bodykit-Set …“. Man soll sie einfach einbauen können.

**Ursache:** `grantKit` schaltet die Teile beim Kauf korrekt frei (`state.owned`). In `renderGv` (src/main.js) wurde aber `x.it.fromKit` vor dem Fall „gekauft → EINBAUEN“ geprüft, darum war der Knopf immer gesperrt.

**Umgesetzt:** Die Sperre „Nur im Bodykit-Set“ greift nur noch, solange das Teil nicht besessen wird. Im Spiel geprüft: Street-Set gekauft → Garage → Optik → Front → Street-Front zeigt „EINBAUEN“ und lässt sich einbauen.

## Teil 2: Testmodus schaltet alles frei

**Gewünscht:** Mit „Unendlich Geld“ soll auch alles freigeschaltet sein.

**Umgesetzt:** `unlockAll(s)` in src/tuning.js gibt alle Teile (auch Bodykit-Einzelteile), Lacke, Lackarten, Folien und Garagen-Deko in den Besitz; wird beim Laden und beim Einschalten des Testmodus aufgerufen. `toolLevel` liefert im Testmodus die höchste Stufe. Im Spiel geprüft: alle Teillisten komplett im Besitz, keine Schlösser, Silhouette-Front (Stufe 3) einbaubar.

**Hinweis:** Der Besitz bleibt, wenn man den Testmodus wieder ausschaltet (nur die Werkzeugstufe fällt zurück). Autos werden nicht automatisch geschenkt.

**Offen:** nichts.

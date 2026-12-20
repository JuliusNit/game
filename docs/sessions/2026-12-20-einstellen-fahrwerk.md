# 2026-12-20 – „Einstellen“ unter Fahrwerk

**Gewünscht:** Der Knopf „Einstellen“ (Fahrwerk-Feineinstellung) soll unter Fahrwerk sitzen, nicht als eigene Kachel in der Tuning-Leiste.

**Umgesetzt:** `renderGv` in `src/main.js`: Kachel aus der obersten Tuning-Ebene entfernt, unter Kategorie `chassis` als letzter Knopf (Symbol Federung) eingefügt. Zurück aus dem Einstell-Panel landet wieder in Fahrwerk (gv.cat bleibt erhalten). Im Browser geprüft: Tuning zeigt Leistung | Fahrwerk | Optik, Fahrwerk zeigt … | Sattelfarbe | Einstellen.

**Offen:** nichts.

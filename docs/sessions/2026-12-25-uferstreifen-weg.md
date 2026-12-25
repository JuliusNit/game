# 2026-12-25 – Asphaltstreifen am Fluss entfernt

**Wunsch (Julius):** Die beiden Straßen am Fluss unter den Pfeilern entfernen (Bild mit grünen Kreisen).

**Umgesetzt:** Es waren keine Straßen aus `ROADS`, sondern zwei automatisch erzeugte Parkflächen unter dem Highway (x ≈ 955, Nordufer z ≈ 470, Südufer z ≈ 520). `UFER_FREI` in `src/neuwelt/layout.js` nimmt diesen Bereich aus, `hwPark` in `haeuser.js` überspringt Flächen darin. Die Böschung reicht jetzt bis an den Gehweg.

**Geprüft:** Flug-Ansicht aus sechs Winkeln. Flächen unter dem Highway 16 → 14, Stellplätze 1923 → 1917, Blöcke, Häuser und Hallen unverändert, keine Warnungen.

**Offen:** nichts.

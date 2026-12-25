# 2026-12-25 – Weniger Verfolgungsjagden in der Stadt

**Wunsch (Julius):** Weniger Verfolgungsjagden durch die Stadt.

**Umgesetzt (`src/traffic.js`):**
- Höchstens eine Jagd gleichzeitig (`CHASES` 2 → 1) statt dauernd zwei.
- Nach jeder Jagd 4–8 Minuten Ruhe (`JAGD_PAUSE`), die erste kommt 1,5–3 Minuten nach dem Start (`JAGD_ERSTE`).
- Ist die Jagd weit weg oder auseinandergerissen (und außer Sicht), endet sie (`endChase`), statt sofort neben dem Spieler neu zu starten. In der Pause sind die Autos aus dem Verkehr raus, keine Sirene, die Szene-Autos sind für die Treffpunkte frei.
- Die Fahndung nach dem Spieler selbst ist unverändert.

**Gemessen (Simulation, Spieler fährt im Verkehr mit):** 15 Jagden, im Schnitt rund 80 s lang, 9 davon kamen näher als 90 m. Mit der Pause also etwa alle 7 Minuten eine Jagd.

**Offen:** nichts. Noch seltener/häufiger: `JAGD_PAUSE` ändern.

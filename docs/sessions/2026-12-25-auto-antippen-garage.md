# Auto in der Garage antippen (2026-12-25)

**Gewünscht:** Julius: Das Auto wechseln, indem man es in der Garage anklickt.

**Umgesetzt:**
- `trifftAuto()` in `src/garage.js`: findet das Auto unter dem Finger. Möbel davor verdecken es, Bühnen und Teppiche nicht.
- `tippeAuto()` / `wechsleAuto()` in `src/main.js`: geparktes Auto = damit fahren, eigenes Auto = Tuning. Nur in der normalen Garagen-Ansicht, nicht beim Einrichten oder Tunen. Ziehen (über 10 px) und langes Drücken lösen nichts aus.
- Beim Wechsel tauschen beide Autos den Platz, die übrigen bleiben stehen. Das gilt auch für „Nehmen“ in der Autoliste.

**Offen:** nichts bekannt.

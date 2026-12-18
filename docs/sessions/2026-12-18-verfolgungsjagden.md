# 2026-12-18 – Verfolgungsjagden im Verkehr

**Wunsch (Julius):** Manche getunten Autos fahren durch die Stadt und werden von der Polizei verfolgt, als Verfolgungsjagd. Einfach halten, beide bleiben in ihrer Spur.

**Umgesetzt (`src/traffic.js`, `src/main.js`):**
- `CHASES = 2` Paare: Raser (zufälliger Sportwagen aus s14/rx7/mustang/supra/r34/nsx/p964/e24 mit 50–100 % Leistungs- und 60–100 % Optik-Tuning, Spielerauto-Auflösung) und Streifenwagen (Polizei-Modell, nah 1/16 per `updateLod`, Lichtbalken blinkt).
- Der Raser merkt sich an jeder Kreuzung Kante und Spur (`trail`), der Streifenwagen nimmt dieselbe Wahl. Er hält den Abstand direkt über die Entfernung zum Raser (≈ 8 m), weil der normale Blick nach vorn ihn in Kurven verliert. Raser und Streifenwagen ignorieren sich gegenseitig beim Bremsen.
- Raser 17–20 m/s, Polizei 22 m/s. Kurven 10 bzw. 12 m/s statt 7, stärkere Beschleunigung. Bei Rot fahren sie nur durch, wenn die Kreuzung frei ist (`junctionBusy`), sonst gibt es ein Knäuel mit dem Querverkehr.
- Nach 2,5 s Stillstand hinter einem Auto 3 s lang durchdrängeln (`ghost`), damit sie nicht in Knäueln hängen bleiben.
- Neu eingesetzt werden sie (`spawnChase`) auf einer freien, langen Stadtstraße 90–220 m vom Spieler, wenn das Paar mehr als 70 m auseinander ist bzw. der Streifenwagen die Spur verloren hat, oder wenn beide länger als 20 s mehr als 260 m weg sind. Das passiert auch während Straßenrennen auf der Route.
- Sirene: `traffic.sirenNear()` wird mit der Fahndungs-Sirene gemischt, voll bis etwa 90 m.

**Gemessen:** In 2 min Simulation ist der Streifenwagen 80 % der Zeit weniger als 20 m hinter dem Raser, der Raser steht nur 3 % der Zeit. Keine Konsolenfehler.

**Offen / gefunden:** Der normale Stadtverkehr verknäuelt sich mit der Zeit auch **ohne** Verfolgungsjagden: Ohne Jagd standen nach 4, 8 und 12 min 29 %, 62 % und 82 % der Stadtautos (Knäuel in Kreuzungen, die sich nie lösen). Das ist ein eigener Fehler, noch nicht behoben. Die Jagden haben keine Karten-Markierung und keine Interaktion mit der Fahndung (Rammen des Streifenwagens gibt nichts).

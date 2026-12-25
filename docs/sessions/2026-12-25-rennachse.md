# 2026-12-25 – Rennachse für schnelle Kurven

**Wunsch (Julius):** Eine Rennachse, die am besten ist, um bei hohen Geschwindigkeiten in Kurven nicht zu driften, sondern gut herumzukommen.

**Umgesetzt:**
- Neues Teil „Rennachse (Doppelquerlenker)“ unter Tuning → Fahrwerk → Achse, 10.000 €, Einbau wie Pro-Drift-Achse (Bühne Stufe 4 + Werkzeugwagen). Sturz und Spur verstellbar, normaler Lenkeinschlag. Die Preise der anderen Achsen sind gleich geblieben.
- Physik (`src/car.js`, `RACE_AXLE`): Ab 36 km/h wächst der Seitenhalt, voll ab 108 km/h (vorn +16 %, hinten +26 %), die Räder sind steifer geführt (weniger Schräglauf), das Heck wird früher eingefangen. Beschleunigen und Bremsen sind unverändert. Im Drift und mit Handbremse wirkt sie nicht.
- Grip-Balken im Tuning rechnet die Achse mit ein (Grip bei 144 km/h).
- 3D (32 Voxel/m): Hologramm mit Hilfsrahmen, roten Querlenkern, Radträgern, Spurstangen und blauem Stabilisator. Am Auto sitzen rote Querlenker in allen vier Radhäusern (`wishboneMesh`).

**Gemessen (`node tools/achsencheck.mjs`, alle 16 Autos, volle Lenkung):** Ab 90 km/h 12–18 % mehr Seitenhalt als die Serienachse, Schwimmwinkel höchstens 0,15 statt 0,20–0,24 (ab 0,22 zählt es als Drift). In jeder Messung ab 90 km/h besser als alle anderen Achsen. Querlenker: mindestens 10 cm Bodenfreiheit im tiefsten Fahrwerk.

**Offen:** Die Drift-Zone der Bremse löst auch mit der Rennachse einen Drift aus. Stärker/schwächer: `RACE_AXLE` ändern.

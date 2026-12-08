# 2026-12-08 – Fahrwerk verschiebt nur die Räder

## Gewünscht
Beim Wechsel des Fahrwerks im Tuning-Shop veränderte sich die Karosserie (Kotflügel/Radläufe sahen anders aus). Es sollen sich nur die Räder verschieben.

## Ursache
`src/carModel.js` baute die Karosserie um die aktuelle Radmitte `yc = WR - rideHeight`: Radhaus-Ausschnitt, Kotflügel-Mindesthöhe (`need`), Radhausschale, Radlauf-Zierleiste und Innenraumboden hingen alle von der Fahrwerkshöhe ab. Jedes Fahrwerk ergab dadurch eine andere Karosserie.

## Umgesetzt
- `computeStats` (`src/tuning.js`) liefert zusätzlich `rideBase` = Bodenfreiheit mit dem tiefsten Fahrwerk des Autos.
- `buildCarModel` baut die Karosserie immer um `rideBase` (Konstante `AIR` = 3 cm Luft über dem Reifen in tiefster Lage). Die Karosserie liegt weiter bei `body.position.y = rideHeight`, die Räder am Boden – relativ zur Karosserie wandern also nur die Räder.
- Ohne `rideBase` (Verkehr, Polizei) bleibt alles wie vorher (9 cm Luft um die echte Radlage).
- Geprüft: Vertex-Prüfsumme der Karosserie bei Serie/Sport/Gewinde identisch; Vergleichsbilder Supra (Haube ab, Bodykit) und F-150 aus Seite, schräg links/rechts, vorne.

## Offen
- Beim Serienfahrwerk ist der Radlauf-Spalt jetzt größer als vorher (Radhaus muss Platz fürs tiefste Fahrwerk haben). Falls zu groß: `AIR` in `carModel.js` verkleinern (min. ~1,5 cm, sonst berühren Reifen beim Gewindefahrwerk den Kotflügel).

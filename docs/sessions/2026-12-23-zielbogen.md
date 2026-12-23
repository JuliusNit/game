# 2026-12-23 – Ziellinie mit kariertem Bogen

## Gewünscht (Julius)
Eine Ziellinie mit Bogen, weiß-schwarz kariert.

## Umgesetzt
- **`src/zielbogen.js` (neu):** runder Bogen aus Voxeln (24/m), 1 m dick und tief, Karos 0,5 m, auf beiden Seiten spiegelgleich. Darunter eine 2 m tiefe karierte Ziellinie, die dem Gefälle folgt. Weiß leuchtet leicht, damit man das Ziel nachts sieht.
- Bei Straßenrennen, Straßen-Drifts und Drag-Rennen der neuen Welt, nur während des Rennens. Am Ziel ersetzt der Bogen die grünen bzw. lila Fahnen, Zwischentore bleiben.
- **Platz:** Füße neben der Fahrbahn (auf Brücken auf dem Gehweg), frei von Häusern, Laternen und Ampeln. Endet die Strecke in einer Kreuzung, zählt die Breite kurz davor. Bei k-d5 und k-c5 rückt das Ziel 1 m vor, weil dort eine Laterne stünde.
- **Kollision:** Autos prallen an den Füßen ab, Fußgänger laufen bei Straßenrennen nicht hindurch.

## Gemessen
- `scripts/strecken/zielbogen.mjs`: 52 Ziele, 0 auffällig.
- Im Spiel: Straßenrennen und Drag bis über die Linie gefahren, Aufprall mit 15 m/s auf einen Fuß (kein Durchfahren), Bogen nach allen drei Rennarten wieder weg. Der Bau dauert 0,12 bis 0,26 s hinter dem Ladebild.

![Ziele an verschiedenen Orten](bilder/2026-12-23-zielbogen-orte.jpg)
![Nachts im Rennen](bilder/2026-12-23-zielbogen-nacht.jpg)

## Offen
- Drag Club der alten Welt (`?altwelt`) behält sein Stahlportal, Runden-Drifts (Kreisel, Parcours) haben keinen Bogen.

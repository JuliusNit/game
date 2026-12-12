# 2026-12-12 – Straße N640 verlängert, Straßenkanten voll mit Häusern (neue Welt)

## Gewünscht
Julius (Screenshot Flug-Ansicht, Kreuzung Boulevard 7 / N560, gelb markiert): „die Straße erweitern siehe gelb und dann den Block an den Straßenkanten bündig mit Häusern voll“.

## Ursache
- N640 endete 17 m südlich von Boulevard 7 als Stummel vor einer Häuserzeile (`layout.js`: bis z 200).
- Häuser an der Straße (`haeuser.js`, Abschnitt „Häuser an der Straße“) fielen an vielen Kanten weg:
  1. An schrägen Straßen ist die Blockkontur eine Treppe aus ~1 m-Stufen (Douglas-Peucker mit 0,35 m ließ sie stehen). Jede Stufe zählte als Ecke (Knick > 20°), die Kante zerfiel in 2–11 m-Stücke ohne Platz für ein Haus.
  2. Der Eckpunkt wurde aus den kurzen Stücken der abgerundeten Ecke berechnet und lag bis 1,5 m daneben. Die Front des Nachbarhauses wurde schief, die Mitte lag > 2,4 m von der Straße weg („Front nur zur Straße“ schlug fehl).
  3. Stumpfe Ecken (110–150°, an Boulevard 7 überall) bekamen kein Eckhaus; das Rechteck daneben ragte hinten über die andere Straße und wurde verworfen.
  4. An kurzen Kanten überschnitten sich zwei Eckhäuser (Keil an spitzer Ecke + rechtwinkliges Eckhaus), eines fiel weg.

## Umgesetzt
- `layout.js`: N640 bis an N240 (z 240) verlängert.
- `haeuser.js`: Kontur für die Straßenhäuser mit 1,0 m geglättet; Eckrichtung aus den langen Nachbarkanten (≥ 4 m); Eckhäuser bis 150° (Front min. 0,45·D, damit sie nicht zu tief werden); überlappende Eckhäuser werden gleichmäßig gekürzt (Keil nur an der Front, nie unter die Keil-Mindestlänge); Toleranz „Front an der Straße“ +3,5 m statt +2 m (dA ist je Zelle gerundet).
- Messung (Mess-Skript im Browser, danach entfernt): Anteil der Straßenkanten-Zellen dichter Blöcke (mittel/hoch) mit Haus ≤ 2 m dahinter: **76 % → 93 %** in der ganzen Stadt, an Julius' Stelle **70 % → 91 %**. Häuser 1154 → 1196, 0 Warnungen.

![Draufsicht und Blick nach Süden](bilder/2026-12-12-strassenkanten-haeuser.jpg)

## Offen
- Niedrige Zone (hellgrüne Häuser) bleibt bewusst mit Vorgärten (4 m) und Lücken (5 m) – nicht angefasst.
- Spitze Ecken unter ~60°, an denen der Keil nicht passt, lassen noch eine kurze Lücke (z. B. Boulevard 5n / Boulevard 7 bei x 500, z 230).
- Größte Restlücken in der Stadt: Küstenstraße bei x 114, z 878 (92 m), um x 245, z 276, Kreisel 4/5 Südwest.

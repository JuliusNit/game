# 2026-12-09 – Fehlende Voxel-Reihen, Farbstreifen, Bodykits je Auto

## Gewünscht
- Manchmal fehlen Voxel-Reihen an den Autos: Ursache finden und beheben.
- Andersfarbige Streifen entfernen.
- Bodykit-Sets sollen sich individuell an jedes Auto anpassen.

## Umgesetzt (src/carModel.js)
- **Ursache fehlende Reihen:** `boxM`/`fillM` und andere Schleifen laufen in Kommazahl-Schritten `+= r` (r = 1/24). `Math.floor(v / r)` liegt dabei manchmal knapp unter der Zellgrenze, dann landen zwei Schritte in derselben Zelle und eine Reihe fehlt. Neuer Helfer `cell(v) = floor(v / r + 1e-6)` ersetzt alle Zellindex-Rechnungen.
- Dach (`topAt`-Kabine): die Dachkante an z1/z2 nutzt dieselbe Höhe wie die Dachmitte (`b.roof - 0.035`), so gibt es keine Stufe/Lücke mehr am Übergang zu Front- und Heckscheibe.
- Anbauteile in Wagenfarbe (Bürzel), die 1–2 Zellen über einem gewölbten Heck schweben, werden nach unten aufgefüllt.
- Einzelne schwebende Voxel (z. B. Glas auf gewölbter Supra-Front) werden zum nächsten Nachbarn (bis 2 Zellen) verbunden, sonst entfernt.
- Kantige Overfender (`flareBox`) reichen bis zum Schweller (kein Luftschlitz mehr).
- **Streifen:** Zierlinie in PAINT2 auf Gürtelhöhe und Supra-Seitenlinie entfernt. Türfugen, Griffe und der TRIM-Streifen unten gelten nur auf der Serienhaut (`onShell`), nicht auf Bodykit-Schwellern/Backen. Fugen/Linien `<= r*0.5` statt `< r*0.6`, damit sie genau 1 Voxel breit sind. Rücklicht-Ringe mindestens 1 Voxel breit.
- **Bodykits je Auto:** `rebuild()` misst je Spalte die Außenkante der Serienkarosserie direkt über der Stoßstange (`zBase`) und die Nase in der Mitte (`kitNoseF/kitNoseR`). Das Set-Profil wird von dort aus aufgebaut und läuft oben (t 0,7–1) bündig in die Serienkante. Endplatten, Diffusor, Endrohr-Ausschnitte beziehen sich auf die neue Nase.

## Geprüft
- Lückensuche im Gitter (leere Zelle zwischen gleichfarbigen Platten-Nachbarn) und Suche nach Voxeln ohne Nachbarn: 11 Autos × 7 Kit-Stufen, keine schwebenden Voxel mehr; verbleibende „Lücken“ sind gewollte Lamellen/Gitter/Kiemen.
- Renders vorne/hinten aller Autos mit Sets, Seiten-Nahaufnahmen (Bilder in `docs/sessions/bilder/2026-12-09-*.jpg`).
- Regel 7: tiefster Karosseriepunkt gegen Rad, tiefstes Fahrwerk, alle Autos und Sets: mindestens 3,2 cm.

## Offen
- Das Supra-Street-Set wirkt an der runden Supra-Nase etwas stufig (Treppen der Wölbung); ggf. Profil glätten.

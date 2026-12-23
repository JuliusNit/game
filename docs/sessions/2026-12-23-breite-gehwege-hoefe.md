# 2026-12-23 – Breite Gehwege, kleinere Innenhöfe

## Gewünscht (Julius)
- Viele Innenhöfe sind leer und verschwenden Platz. Häuser 2–3 m in die Mitte rücken, Gehweg entsprechend breiter, damit die Straße nicht so eng wirkt.
- Steht eine Garage im Hof: ein Haus weglassen, damit eine Lücke zum Hof bleibt. Die Höfe sollen nicht zu klein werden.

## Umgesetzt
- `haeuser.js`: Häuserzeilen (Zonen Mitte und mittel) stehen bis zu `INSET` = 3 m weiter innen, in kleineren Blöcken weniger, sodass mindestens 2 × `HOF_MIN` = 8 m Hof bleiben. Eingerückt wird nur zur Straße hin, nicht an Böschungen, Tunneln oder Zonengrenzen.
- Unverändert: volle Blöcke ohne Hof, lockere Wohngebiete mit Vorgärten, Strandpromenade (hat schon 8 m Gehweg), Gewerbehöfe.
- `welt.js` `stripGrid`/`strip`: Der neue Streifen ist dieselbe glatte Fläche wie der Gehweg (auch am Hang, keine Voxelstufen), `pv.wide` markiert die Zellen. `spiel.js` nutzt dort dieselbe Höhe für die Räder.
- `openYard`: Kommt ein Auto nicht vom Hof zur Straße (3,8 m Platz), fällt ein Haus weg. Gilt für Höfe mit Garage, Reihengaragen oder Tuning-Treffen. 7 Einfahrten sind so entstanden, vorher waren 5 dieser Höfe zugebaut.
- Eckhäuser mit sehr ungleichen Fronten an stumpfen Ecken bekommen keinen langen Keil mehr nach hinten.
- Häuserzeilen werden erst geplant, wenn die Einfahrten feststehen, damit an der Lücke Fenster sitzen.

## Geprüft
- Karte vorher/nachher verglichen, 3D-Bilder von Straße, Hang, Höfen und Läden.
- Im Spiel von jeder Garage aus einen befahrbaren Weg zur Straße gesucht.

## Offen
- Einige Läden und zwei Tuning-Punkte liegen in anderen Häusern als vorher, weil sich die Häuser verschoben haben.

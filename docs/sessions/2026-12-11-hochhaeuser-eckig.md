# 2026-12-11 – Hochhäuser kleiner, eckig, dichter

## Gewünscht
Julius (mit Screenshot der vielen runden Türme): „die Gebäude kleiner und nicht runde sondern eckige, bisschen dichter“.

## Umgesetzt
- `src/neuwelt/hochhaus.js`: Eckradius R in allen Stilen 0 (vorher Gitterturm 7, Grünglas 5, Lamellen 2). Kronen-Ring und Landeplatz nutzen den Quadrat-Abstand max(|a|,|b|) statt Kreis, Dachtechnik-Abstand zum Landeplatz ebenso.
- `src/neuwelt/haeuser.js`: Hochhaus-Grundstücke 17 × 16 m (vorher 26 × 20), Höhen 30–75 m Wunsch (vorher 30–140), mit Stilfaktor gebaut 31–76 m. 145 Türme.

## Geprüft
In `tools/neuwelt.html` mit `shots()` von Süd, Ost, nah, oben sowie Gitterturm/Grünglas-Viertel von Nord und Ost: keine runden Formen mehr, Türme dichter und niedriger.

## Offen
- Eine andere Session arbeitet parallel an der Stil-Durchmischung in `hochhaus.js` (`towerJit`, `SPREAD`); deren Änderungen sind hier nicht mit committet.
- Fasen (C) bei Dunkelglas und Blauglas sind geblieben (abgeschrägte Ecken, eckig). Falls Julius nur rechte Winkel will: C auf 0.
- Wie in der Hochhaus-Session: Nachtlicht, Vordächer, Übernahme ins Spiel.

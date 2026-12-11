# 2026-12-11 – Straßenkanten gerade (neue Welt)

## Gewünscht
Julius (Screenshot Straße 14 an der Bahnkurve beim Hafengelände): „die Straßenkanten bitte gerade und nicht mit Beulen“.

## Ursache
- Im Bodenraster (`fields()` in `src/neuwelt/welt.js`) hatte jede Straße an ihren Enden eine runde Kappe. Einmündende Straßen enden in der Mitte der Querstraße; die Kappe kam bis auf ~1 m an deren gegenüberliegende Kante, und die Eckenrundung (`ru`, Radius RF) zog diese Kante bis 1,5 m nach außen. Bei S560/Straße 21 war `tx/tz` am Ende 0, daher wird die Endrichtung aus den letzten Punkten berechnet.
- Plateaustraße lief bis z 428 statt bis zur Mitte von Dach 31 (z 423).
- An steilen Einmündungen (N330 an N560, Gasse an Boulevard 5) unterschieden sich die Höhen in der Ecke um gut 0,5 m: Rundung an/aus je Zelle → Zacken, Stufe, Grasspitze.

## Umgesetzt
- Offene Straßenenden flach abgeschnitten, nichts hinter der Endlinie zählt zum Feld.
- `LV = 1,5`: bis dahin eine Ebene (Rundung + zweite-Ebene-Logik einheitlich; echte Über-/Unterführungen haben ≥ 4 m).
- Höhe (`Hh`) in Ecken gewichtet aus allen Straßen derselben Ebene gemischt (Gewicht 1/(f+0,3)³, auf der Fahrbahn praktisch nur die eigene).
- Prüfskript (Flug-Ansicht): Asphaltkante aller achsparallelen Bodenstraßen je 1 m gegen die Sollbreite; vorher Beulen an Straße 14, Straße 21, Dach 31, jetzt 0. Keine Warnungen.

## Offen
- Die neue Welt ist noch nicht im Spiel (nur `tools/neuwelt.html`).
- N330 fällt direkt hinter der Einmündung mit ~25 % ab (Höhenangleichung über 15 m) – steil, aber kein Kantenfehler.

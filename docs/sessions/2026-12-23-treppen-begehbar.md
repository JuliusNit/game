# 2026-12-23 – Treppen begehbar

## Gewünscht
Julius: „mach die Treppen begehbar“.

## Umgesetzt
- **Flusspromenade** (2 große Treppen zu Straße 11 und Boulevard 5): `riverwalkStep` in `src/neuwelt/promenade.js` liefert die Stufenhöhe, `SpielWelt.topAt` benutzt sie. Die Brückenbrüstung ist oben an der Treppe auch in der Kollision offen. Geländer blockieren. Gilt auch für Autos (vorher fuhren sie durch die Treppe hindurch).
- **Laderampen** aller Lagerhallen: `hallStep` in `src/neuwelt/lagerhalle.js` (Treppe, Rampe, Geländer, Kisten, Fässer, Arbeiter). Nur für Figuren über `SpielWelt.fussAt`; für Autos bleibt die Rampe eine Wand.
- `src/main.js`: Laufen, Kamera zu Fuß, Schüsse, Sichtlinie und Polizisten zu Fuß nutzen `fussAt`. Die Figur gleitet von Stufe zu Stufe (`f.ys`).
- Gemessen im Spiel: beide Promenaden-Treppen hoch und runter (14 m bis ca. 21,7 m, größter Sprung 0,17 m, kein Sturzschaden), Geländer halten, alle Laderampen hoch und runter (vor und nach dem Einbau der vierspurigen Straße 11).

## Offen
- Feuertreppen an den Backsteinhäusern sind weiter nur Deko: Sie enden 2,4 m über dem Gehweg an einer Leiter, dafür müsste die Figur klettern können.

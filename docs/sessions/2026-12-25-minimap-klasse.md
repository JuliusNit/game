# Minimap: nur passende Rennen

- **Gewünscht:** Auf der Minimap nur Rennen anzeigen, die man mit dem aktuellen Auto von der Klasse her fahren kann.
- **Umgesetzt:** `drawMinimap` in `src/main.js` überspringt Marker mit `fremd` (setzt `StreetRaces.marke`/`checkClass`). Beim Wechsel von Auto oder Tuning passt sich die Anzeige an. Die große Karte ist unverändert (andere Klassen blass).
- **Offen:** nichts.

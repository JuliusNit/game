# 2026-12-16 – Promenaden-Treppen als Türme in der Ferne

**Gewünscht:** Julius sah aus der Ferne zwei hohe, schmale Türme über der Stadt; das sind die breiten Treppen an der Flusspromenade (Brücke 11 und 5). Nah sahen sie richtig aus.

**Ursache:** `plan()` in `src/neuwelt/promenade.js` rechnet die Stufenhöhen fest in 24 Voxeln/m. `riverwalkVox` setzt diese Werte direkt in die Kachel ein – auch in Fern-Kacheln mit 8/m bzw. 4/m. Dort wurden die Treppen dadurch 3× bzw. 6× zu hoch (Türme).

**Umgesetzt:** Faktor `f = V / 24` in `riverwalkVox`: Stufenoberkante und Handlauflinie werden auf die Kachel-Auflösung umgerechnet, Handlaufstärke ebenso (mind. 1 Voxel). Geprüft in der Flug-Ansicht: Fernansicht über die Stadt (keine Türme mehr), ~110 m (Treppe als Schräge zur Brücke), nah (breite Treppe unverändert).

**Offen:** nichts. Andere Bauwerke, die feste 24/m-Werte in `C.add` geben, wären genauso betroffen – bei Auffälligkeiten in der Ferne zuerst danach suchen.

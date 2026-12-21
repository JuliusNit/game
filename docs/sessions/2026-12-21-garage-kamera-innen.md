# 2026-12-21 – Garage: Kamera innen, Wände da

**Gewünscht (Julius):** Die Garage sah komisch aus: Wände fehlten, Kamera stand außen. Bei allen Garagen prüfen.

**Ursache:** Seit „Jede Garage ist ihr eigenes Gebäude“ ist der Raum das echte, kleinere Gebäude aus der Welt (Startgarage innen ca. 8 × 8,5 m, Haus mit Garage 3 × 7 m, nur 2,2 m hoch). Die Kamera-Ansichten in `src/garage.js` (`viewPose`) hatten aber noch die festen Positionen der alten 12 × 10,75-m-Garage (Startansicht 7,2 m vor dem Auto). Die Kamera stand also draußen, und `updateClip` schnitt die Wände dazwischen weg (Puppenhaus).

**Umgesetzt (`src/garage.js`):**
- `innerBox()` / `keepInside()`: Kamera wird auf der Linie Blickpunkt → Kamera so weit herangeholt, dass sie 0,3 m Abstand zu Wänden/Decke hat (wie ein Kamera-Arm). Danach wird auch die Kamerafahrt (Bogen ums Auto) in den Raum geklemmt.
- Weitwinkel: Wird der Arm kürzer, steigt das Sichtfeld so, dass der Bildausschnitt gleich bleibt (50–78°).
- Startansicht `home`: Ecke vor dem Auto rechts oben (in großen Hallen wie früher), Ausschnitt wie aus 6,5 m.
- Ist auf einer Seite zu wenig Platz (Seite, Über, Front usw.), geht die Kamera auf die gespiegelte Seite – außer ein geparktes Auto steht dazwischen, bei Teile-Ansichten (Felge, Nitro, Auspuff) oder wenn man selbst dreht.
- `updateClip()` schneidet nichts mehr weg.

**Geprüft:** Raster-Render Startgarage, Haus mit Garage, Hof-Garage, Große Garage, Alte Lagerhalle (Startansicht) plus Seite/Front/Über: Kamera überall im Raum, alle Wände sichtbar.

**Offen:** In der Startgarage steht rechts vom Arbeitsplatz nur ~1 m Platz; mit geparktem Auto links ist die Seitenansicht deshalb sehr nah (Weitwinkel) und der Hebebühnen-Pfosten steht im Bild. Der Hintergrund-Boden (`bg`) wird noch gezeichnet, ist aber nicht mehr nötig.

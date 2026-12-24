# Mehrere Hebebühnen, Stellplätze verschieben, laufen beim Einrichten (2026-12-24)

**Gewünscht:** Hebebühne auch auf die Fläche des gekauften Stellplatzes, mehrere Bühnen je nach Kapazität der Garage, im Boden-Menü laufen können, gekaufte Stellplätze verschieben.

**Umgesetzt**
- Bühnen sind normale Objekte, höchstens `R.hebebuehnen` je Garage. Startgarage von 1 auf 2 erhöht (beide Plätze sind breit genug). Ist alles belegt, tauscht eine neue Bühne die am Tor.
- Arbeitsbühne (dein Auto) = die Bühne, die dem Tor am nächsten ist und nicht auf einem Stellplatz steht (`Raster.arbeit`). Die übrigen stehen unten, geparkte Autos darauf.
- Bühnen rasten auf Stellplätzen ein (`aufPlatz`). Die alte Ausbaustufe „Hebebühne“ gibt es nicht mehr, sie wird beim Betreten zu einer Zwei-Säulen-Bühne.
- Verschobene Stellplätze stehen in `state.garages[..].orte[i] = { x, z, r }`. Ein neuer Platz sucht sich eine freie Stelle.
- Laufen und Umschauen gilt auch im Zustand `gar`. Die Kamera springt beim Greifen nicht zurück.
- Gelbe Linien lagen genau auf Höhe des Bodenbelags (Flackern): jetzt 6 mm darüber, nicht mehr zusätzlich in der Bodentextur.

**Geprüft:** im Browser in Startgarage und Alter Lagerhalle (kaufen, aufstellen, verschieben, auflösen, alter Spielstand); Belegungsregeln für alle Garagen gerechnet.

**Offen:** nicht auf einem echten Handy getestet. Zwei-Finger-Zoom gibt es beim Einrichten nicht mehr, dafür laufen und umschauen mit je einem Finger (Mausrad zoomt weiter).

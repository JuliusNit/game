# Stellplätze sperren erst nach dem Kauf Boden (2026-12-24)

**Gewünscht:** Die rote Fläche eines Stellplatzes soll erst da sein, wenn man ihn gekauft hat. Vorher kann man dort Sachen aufstellen.

**Ursache:** Das Raster sperrte schon nur gekaufte Plätze, aber „Unendlich Geld“ schaltete beim Start alle Plätze frei.

**Umgesetzt**
- `unlockGarages` (`src/tuning.js`) kauft keine Stellplätze mehr. Alte Spielstände: einmalig bleiben nur so viele Plätze, wie Autos in der Garage stehen (Merker `platzKauf`).
- `torzonen()` (`src/garagenRaster.js`): Die gelbe Fläche gibt es nur noch vor dem Tor des Arbeitsplatzes. Nebentore sperren erst mit gekauftem Platz.
- Steht beim Kauf etwas auf dem neuen Platz, kommt „Erst wegräumen: …“.

**Offen:** nicht auf einem echten Handy getestet.

![Vorher frei, danach gesperrt](bilder/2026-12-24-stellplaetze.jpg)

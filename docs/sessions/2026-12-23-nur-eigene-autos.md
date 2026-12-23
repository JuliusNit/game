# Nur eigene Autos in der Garage (2026-12-23)

**Gewünscht:** Am Anfang stand der Ford F-150 neben dem Startauto in der Garage, obwohl er nicht freigeschaltet war.

**Ursache:** `unlockAll()` (Testmodus „Unendlich Geld“) gab nach der Startauto-Wahl alle Autos; der F-150 ist der erste in `CARS` und bekam den freien Stellplatz der Startgarage.

**Umgesetzt:**
- `unlockAll()` gibt keine Autos mehr (Teile, Lacke, Deko, Garagen bleiben frei). Autos holt man im Autohaus, mit Unendlich Geld kostenlos.
- Alte Spielstände (`loadState`, Merker `autosSelbst`): geschenkte, nie gefahrene Autos werden einmalig entfernt. Gefahrene Autos und das aktuelle bleiben.

**Offen:** nichts.

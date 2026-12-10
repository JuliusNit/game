# 2026-12-10 – Garage: gerade Einfahrt, Auto genau auf dem Stand

## Gewünscht
Das Auto soll in die Garage immer gerade (nicht seitlich, nicht rückwärts) reinfahren und immer genau auf dem Stand (Hebebühne) zum Stehen kommen, nie außerhalb.

## Ursache
- `enterGarage(true)` (Spielstart, Neustart nach Tod bei Verfolgung in `killedInChase`) spielt keine Einfahr-Animation und hat `garage.carZ` nicht zurückgesetzt. Nach einem vorherigen Rausfahren blieb `carZ = -9` stehen → Auto stand draußen vor dem Tor (gemessen: vorher -9, jetzt 0,30).
- Die Vorderräder waren während der Ein- und Ausfahrt auf 0,35 rad eingeschlagen (Schau-Pose) → das Auto wirkte schräg/seitlich.

## Umgesetzt
- `src/garage.js`: neue Methode `parkNow()` (Auto ohne Animation auf den Stand, Tor zu, Arme drin). `steerE` steuert den Lenkeinschlag: bei Einfahrt 0, erst wenn das Auto steht weich auf den Schau-Einschlag; beim Rausfahren zurück auf 0. `playEnter` setzt auch `liftT = 0`.
- `src/main.js`: `enterGarage` ruft immer `garage.parkNow()` vor einer möglichen Einfahr-Animation.
- Geprüft per Simulation: Einfahrt nur entlang +z, Drehung 0, Räder 0 während der Fahrt, Endlage Radstand-Mitte 0,307 m = Bühne 0,30 m.

## Offen
- Nichts bekannt.

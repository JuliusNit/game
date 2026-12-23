# Lieferungen für Voss, Polizeistreifen, Schlafen (2026-12-23)

## Gewünscht
- Neue Auftragsart: Voss will auch etwas haben. Erster Anruf beim Fahren nach ein paar Tagen, Rennen und Umbauten, danach alle 2–3 Tage.
- Punkt auf der Karte (Lager oder Einfamilienhaus), Szene mit Übergabe, Paket in den Kofferraum oder fremdes Auto, auf Zeit zum Ziel, zweite Szene, mehr Geld als ein Rennen, danach im eigenen Auto weiter.
- Streifen in der Stadt: bis 150 km/h nichts, darüber oder bei Unfällen erst Verdacht, dann Verfolgung; abliefern erst nach dem Abschütteln.
- Aufgeregter Fahrer, passende Musik. Alle 24 Spielstunden in der Garage schlafen.

## Umgesetzt
- `src/story/lieferung.js`: Ablauf, Orte (aus den Häusern und Hallen der Stadt, geprüft auf Platz, Fußweg und Navi), Szenen, Verdacht, Bezahlung. `src/schlaf.js`: Müdigkeit und Schlafen.
- `src/main.js`: nur Anschlüsse. Der Kofferraum wird nur in den Szenen beweglich gebaut (`kofferraum`), `spawnUnit(kind, ort)` macht aus einer Streife einen Verfolger (`folgt`).
- `src/carModel.js`: `trunkAt` = Platz im Kofferraum (hinten, vorn beim 911/NSX, Ladefläche beim F-150). `src/traffic.js`: 3 Streifen.
- `src/music.js`: „Heiße Ware“, „Kalter Schweiß“. `src/story/zeilen.json`: neue Zeilen und die Figur „bote“.
- Bezahlung: bestes Straßenrennen der eigenen Klasse × 1,25 + 1 € je Meter, Autos × 1,3. Zeit: Weg / 13 m/s + 40 s, steht während einer Jagd.
- Zum Testen: Pause-Menü „Test: Lieferung“ / „Test: Müde“ (nur bei unendlich Geld).
- Beim Neuladen mitten in einer Lieferung ruft Voss einfach noch einmal an.

## Offen
- Die neuen Zeilen haben noch keine Stimmen, nur Untertitel. Die Session „Authentische Stimmen“ baut gerade alle Stimmen neu; danach dort `bote` in die Regie aufnehmen und die neuen Zeilen sprechen.

## Bilder
![Szenen](bilder/2026-12-23-lieferungen.jpg)

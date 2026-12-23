# Neuer Tag beim Verlassen der Garage (2026-12-23)

## Gewünscht
- Kein Schlafknopf. Der neue Tag beginnt einfach, wenn man die Garage wieder verlässt.
- Hat man an dem Tag noch nichts gemacht, erst fragen, ob man wirklich direkt in den nächsten Tag starten will.

## Umgesetzt
- `src/schlaf.js`: `raus()` läuft bei jedem Rausfahren. Neuer Tag = nächster Morgen 8 Uhr (kurze Schwarzblende). Knopf und Symbol „Schlafen“ sind weg, beim Reinfahren schläft man nicht mehr von selbst.
- „Etwas gemacht“ = Rennen, Drift-Strecke, Auftrag, Lieferung oder Fahndung gehabt, etwas gekauft oder umgebaut, oder 4 Spielstunden (gut 3 Minuten) seit Tagesbeginn vergangen.
- Sonst Rückfrage: „Ja, nächster Tag“, „Nein, heute weiterfahren“ (gleicher Tag geht weiter), „In der Garage bleiben“.
- Ohne Frage und ohne neuen Tag: das allererste Rausfahren und das Rausfahren, nachdem man am Steuer eingeschlafen ist (der Tag hat da gerade erst begonnen).
- Müdigkeit bleibt: nach 24 Stunden müde, nach 28 Stunden schläft man am Steuer ein.
- Spielstand: `state.tag` = { neu, getan, besitz }.

## Geprüft
Im laufenden Spiel: erstes Rausfahren, Rückfrage mit allen drei Antworten, Umlackieren, 20 Stunden unterwegs, am Steuer eingeschlafen.

## Offen
- Nichts.

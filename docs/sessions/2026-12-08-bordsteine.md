# 2026-12-08 – Bordsteine mit klarer Kante

## Gewünscht
„Mach die Bordsteine eine klare Kante, nicht Zacken, parallel zur Straße.“ (Screenshot: schräge Straße, Gehwegrand als Treppe)

## Ursache
Der Gehweg liegt auf gleicher Höhe wie die Fahrbahn. Die Zacken sind die Grenze zwischen 1-m-Blöcken: Eine Zelle ist entweder ganz Asphalt oder ganz Gehweg, an schrägen Straßen entsteht eine Treppe. Der gemalte Bordstein (`roadmarks.js`) lief schon gerade, ging darin aber unter.

## Umgesetzt (`src/world.js`, `buildCurbMesh`)
- Für jede Straßenkante (nicht Landstraße) werden alle 0,25 m Kantenpunkte erzeugt:
  - Fahrbahnkante bei ±half,
  - äußere Gehwegkante: Breite je Stelle gemessen, Median über ±3 m, damit die Linie mitten durch die alte Treppe läuft,
  - Kante des Boulevard-Mittelstreifens.
- Jede Randzelle bekommt die nächstgelegene Kante. Dort, wo die Blockgrenze von der Kante abweicht, wird die Zelle 6 mm über dem Boden als Fläche gezeichnet, die an der Kante geteilt ist (Sutherland-Hodgman). Innen kommt das Innen-Material hin (Asphalt bzw. Gehweg), außen das Außen-Material (Gehweg, Mittelstreifen, Rasen, Platz, Parkplatz).
- Die Texturen werden im Shader nach Weltposition abgetastet (16 px/m). Die Teilflächen setzen das Pixelmuster deshalb nahtlos fort.
- Ausgelassen werden: Kreuzungszellen, fremde Straßen, Brücken, Schrägen, Rampen nah am Boden, Wasser und Zellen mit etwas darauf (Laterne, Baum …). Unter dem Stelzen-Highway wird gezeichnet.
- Etwa 32 000 zusätzliche Dreiecke in einem Mesh.

## Geprüft
- Sechs schräge und gebogene Straßen aus der Spielkamera-Sicht.
- Eine Straße aus sechs Winkeln (vorn, schräg links/rechts, Seite, oben, Fahrerhöhe): Fahrbahn-, Gehweg- und Rasenkante sind gerade, ohne Lücken und ohne doppelte Flächen.
- Ein erster Versuch mit festen 3,4 m Gehwegbreite traf schmale Gehwege an Plätzen nicht. Ein zweiter Fehler: Zellen unter dem Highway wurden ausgelassen, weil dort `deckF` gesetzt ist. Beides behoben.
- Keine Konsolenfehler.

## Offen
- Die Leitplanken und Kanten des Stelzen-Highways sind an schrägen Stellen noch treppig (Fahrbahnplatte je 1-m-Zelle).
- Die Kai-Promenade am Hafenbecken hat noch Stufen (keine Straßenkante).

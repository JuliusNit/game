# 2026-12-08 – Highway-Leitwände als gerade Linien

## Wunsch
„Die Autobahn-Begrenzungen, die schöne gerade Linien machen, wo die Glieder zusammenhängen.“ Die Betonwände am Stelzen-Highway und an den Rampen waren an schrägen/gebogenen Stellen treppig (je 1-m-Zelle eine Wand), mit Lücken an den Stößen; der Plattenrand war gezackt.

## Umsetzung (src/world.js, src/barriers.js)
- Jede Deck-Strecke (Highway, Rampen) wird alle 0,25 m abgetastet; jede Zelle merkt sich die Kantenlinie des nächsten Abtastpunkts (`deckEdge`: Punkt auf der Fahrbahnkante + Außennormale, `deckEdgeOn`). Zellen, die zwei Strecken überdecken (Gabelungen), bleiben beim alten Raster.
- Fehlende Randzellen (Wandfuß reicht in die Nachbarzelle) werden ergänzt.
- Wände: pro Strecke meterweise Glied von A nach B auf der Linie Kante + 0,375 m, Länge = echter Abstand, Winkel aus den gemittelten Normalen → Glieder stoßen lückenlos aneinander. Alte Zellwände nur noch, wo keine Kantenlinie bekannt ist.
- Platte: `deckCellClipped` schneidet die Zelle an Abstand ≤ 0,75 m ab (Asphalt bis zur Kante, Beton dahinter), mit Unterseite und Seitenfläche entlang der Schnittlinie.
- Kollision: `deckEdgeDist` – innen Fahrbahn, 0…0,75 m Wand (+1,3 m), dahinter Boden; `isRoad` nur bis zur Kante.

## Geprüft
- Schräges Stück bei (447,148): sechs Winkel (oben, schräg, Seite, unten) – gerade, durchgehend, Reflektoren gleichmäßig.
- Kurven und sechs Rampen-Anschlüsse, Gabelungen von oben und flach – keine Lücken.
- Höhenprofil quer zur Kante: 0 / +1,30 / Boden ab 0,75 m. Keine Konsolenfehler.

## Offen
- Gabelungs-Zellen (zwei Strecken in einer Zelle) nutzen noch das alte Zellraster; fiel in den Renderings nicht auf.
- Kai-Promenade-Treppen am Hafenbecken (nicht angefragt).

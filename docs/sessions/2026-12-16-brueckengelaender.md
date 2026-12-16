# 2026-12-16 – Brückengeländer

## Gewünscht
- Julius (mit Foto): manche Brücken mit rotem Stahl-Fachwerkgeländer (X-Felder), für Abwechslung.
- Danach: Geländer auf den Bogenbrücken aus dem Material, wie sie in echt aussehen – „Mischung aus Gusseisen dunkel und Steinbrüstung echter“.

## Umgesetzt (`src/neuwelt/welt.js`, `src/neuwelt/layout.js`)
- Rotes Fachwerkgeländer `latticeVox()`: Untergurt, Handlauf, Pfosten alle 1,8 m, Felder 0,9 m mit gekreuzten Diagonalen, 1,0 m hoch auf 0,25 m Betonkappe am Außenrand. Farbe 121. Layout-Option `lattice: true`, gesetzt bei Straße 21 und Landstraße 33 (Balkenbrücken; bei Bogen- und Bahnbrücken wirkungslos).
- Bogenbrücken (nicht Bahn): Sandstein-Sockelmauer 0,45 m mit Abdeckplatte, Pfeiler 0,6 m alle 6 m bis 1,15 m plus Deckstein, dazwischen Gusseisen-Stabgeländer (Farbe 122, schwarzgrün) bis 1,12 m. Gesims und Bogenring wie vorher. Unter 1,4 m, also passt die Treppenöffnung der Flusspromenade weiter.
- Geprüft in der Flug-Ansicht: Straße 21 (Deck, Seite, oben, fern), Straße 13 (Deck, Seite, nah, schräg oben).

## Offen
- Brückenenden und Treppenöffnungen (Br. 5/11) nicht mehr als Bild geprüft (Vorschau-Browser war ausgeblendet), nur rechnerisch.
- Pfeilerabstand richtet sich nach der Straßenlänge, nicht nach den Brückenpfeilern.

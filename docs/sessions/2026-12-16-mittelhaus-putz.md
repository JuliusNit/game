# 2026-12-16 – Mittelhäuser im Altbau-Putz-Stil

**Gewünscht:** Julius zeigte ein Altbau-Haus aus der alten Welt (Pastellputz, Balkone, Markisen): „mach manche mittelgroßen Häuser auch so“ – zwischen Brooklyn und Loft, nicht bei Tokio.

**Umgesetzt (`src/neuwelt/mittelhaus.js`):**
- Vierter Stil `Altbau Putz` (dom 3) mit Mittelpunkten bei 180° und 0° im Stadtring (zwischen NY 205°/25° und Loft 155°/335°).
- Pastellputz in 6 Farben (hell = Wand, 84 % dunkler = Bänder/Ladenblende), feste Palette-IDs 100–111 (in der neuen Welt frei).
- Schmale hohe Fenster mit weißen Faschen (Sturz, Sohlbank, Seiten), Fensterkreuz (`mull 3`), weißer Rahmen.
- Gurtgesims über dem Erdgeschoss, schmale Stockwerksbänder, NY-Kranzgesims.
- Eisenbalkone (`r.bal`) vor 1–2 Achsen ab dem 2. OG: Bodenplatte, Geländer mit Stäben, Konsolen; Fenster dahinter reicht als Balkontür bis zum Boden (`rowY0`).
- Markisen gestreift (rot, grün, blau mit Creme), keine Klimageräte/Schilder.
- Gezählt: 27 Putz-, 93 NY-, 48 Loft-, 110 Tokio-Häuser. Geprüft in der Flug-Ansicht aus vorne, schräg links/rechts, Seite, oben, nah.

**Offen:** Balkon-Dichte und Farbauswahl ggf. mit Julius abstimmen; kein Satteldach wie beim Vorbild links.

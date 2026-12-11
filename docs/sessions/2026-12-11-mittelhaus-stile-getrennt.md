# 2026-12-11 – Neon nur Tokio, Feuertreppen nur Backstein

**Gewünscht:** Neon nur auf Tokio-Häusern und Feuerleitern nur auf den Backsteinhäusern.

**Umgesetzt (`src/neuwelt/mittelhaus.js`, planMid):**
- Leitstil `dom` entscheidet jetzt hart: Tokio (dom 1) immer Fliesenfassade, NY und Loft immer Backstein.
- Leuchtschilder, Werbetafeln, Dach-Reklame und Laden-Leuchtschrift nur bei Tokio (`sigP`), Feuertreppen nur bei NY Backstein (`feP`).
- Nachgezählt: NY 107 Häuser (86 mit Feuertreppe, 0 mit Schildern), Tokio 115 (0 Feuertreppen, 110 mit Schildern), Loft 67 (keine).

**Offen:** Die Mischformen aus den verschwimmenden Vierteln (z. B. Backstein mit Leuchtschildern) gibt es nicht mehr. Maße, Fenster usw. werden weiter gemischt. Kein abschließendes Prüfbild, weil Julius den Browser gerade selbst benutzte.

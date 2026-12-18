# 2026-12-18 – Mehr neue Gewerbebauten

**Gewünscht:** Das Verhältnis neuer Gewerbegebäude (Backstein-Werke/Werkhallen, `fabrik.js`) zu alten (Stahl-Lagerhallen, `lagerhalle.js`) soll steigen, also mehr alte durch neue ersetzen.

**Umgesetzt** (`src/neuwelt/haeuser.js`, Gewerbehöfe):
- Großer Durchgang: Lagerhallen zuerst nur noch bei 8 % statt 20 % der Plätze; als Lückenfüller kommt erst ein Werk, dann die Lagerhalle.
- Zweiter Durchgang (Lücken): Werke zuerst bei 88 % statt 60 %, mit zusätzlicher Werkgröße 18 × 11.
- Hof bis an die Straße (Reste): Werke zuerst bei 80 % statt 50 %, zusätzliche Werkgröße 15 × 10.
- Zählung in `tools/neuwelt.html` (`haeuser.stats`): Lagerhallen 14 → 5, Werke+Werkhallen 30 → 40; Gewerbe an der Autobahn (42) unverändert. Keine Konsolenfehler.
- Nur die Auswahl wurde geändert, die Bauten selbst sind die bekannten.

**Offen:** Die großen Garagen an der Autobahn hängen an der Lagerhallen-Wahl; es kann jetzt seltener eine entstehen (Zählung der Garagen nicht extra geprüft).

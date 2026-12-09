# 2026-12-09 – Regel: Cache-Lesen minimieren

**Gewünscht:** Eine Regel, die das Cache-Lesen (Cache-Read-Token) so weit wie möglich senkt.

**Umgesetzt:** Regel 9 in `CLAUDE.md` (Runden bündeln, gezielt lesen, kurze Ausgaben, Renders als ein Rasterbild, Subagent für breite Suche, neue Session für neue Aufgaben, kurze Antworten). README-Eintrag.

**Offen:** Die globale `~/.claude/CLAUDE.md` enthält die Recherche-Regel doppelt – das wird bei jeder Anfrage mitgelesen. Entfernen der Dopplung steht noch aus (Julius' Entscheidung).

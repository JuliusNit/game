# 2026-12-17 – Weniger Backstein

**Gewünscht:** Julius: Verhältnis Backstein zu Nicht-Backstein ändern, mehr Nicht-Backstein (Screenshot NY-Viertel, Flug-Ansicht).

**Umgesetzt:** In `planMid` (`src/neuwelt/mittelhaus.js`) wird ein Haus mit Leitstil NY oder Loft mit 55 % Wahrscheinlichkeit (Hash `h(40)`) zum Putz-Altbau; dabei Balkone, Markisen, Gesims und Faschen angehoben und Fenster schmaler, damit es wie der echte Altbau aussieht. Messung in der Flug-Ansicht: Mittelhäuser Altbau Putz 163, Tokio 155, NY 54, Loft 66 → Backstein ~27 %.

**Offen:** Kleinhäuser (UK-Klinker) und Fabriken unverändert; Hochhäuser nicht betroffen. Falls immer noch zu viel: Schwelle 0.55 in Zeile mit „Weniger Backstein“ erhöhen.

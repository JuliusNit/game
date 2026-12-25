# 2026-12-25 – Rundenrennen, lange Rennen vierspurig

## Gewünscht (Julius)
Neue Rennart mit Zielflagge: Rundenrennen um ein paar Blocks oder als Schleife, 2 bis 4 Runden je nach Länge, 4 bis 8 Autos. Vor allem vierspurige Straßen, auch bei den langen Rennen; zweispurig nur zwischendurch.

## Umgesetzt
- **12 Rundkurse**, zwei je Klasse (`k-dr1` … `k-pr2` in `src/neuwelt/klassenrennen.js`): 360 bis 1590 m je Runde, 1,5 bis 3,2 km gesamt, 58 bis 99 % vierspurig. Die vier alten Zwei-Runden-Rennen (d1, b3, a5, p5) zählen auch als Rundenrennen und haben höchstens 8 Autos.
- **Teilnehmer** nach Rundenlänge: unter 400 m 4, unter 800 m 6, sonst 8 (`scripts/strecken/messen-feld.mjs`).
- **Ablauf** (`src/streetrace.js`): gleich viele Tore je Runde, das letzte jeder Runde ist die Linie unter dem Zielbogen. Anzeige „Runde 2/3“, Rundenzeit, „Letzte Runde!“, beste Runde auf der Ergebnistafel. Zeitlimit wächst mit der Strecke.
- **14 lange Rennen verlegt** (a1, a2, a6, s1–s6, p1–p4, p6): jetzt 57 bis 91 % vierspurig, vorher 0 bis 62 %. Ihre alten Bestzeiten werden einmalig gelöscht (`raceStand`).
- **Startaufstellung** (`startplatz` in `src/gegner.js`): auf Boulevards links und rechts vom Mittelstreifen, auf Alleen in der Spurmitte.
- `scripts/strecken/klassen.mjs` zeigt den vierspurigen Anteil (`breit.mjs`) und nimmt mehrere Ids oder Klassen; `rennsim.mjs` nimmt Listen.

## Geprüft
- Alle 48 Strecken: nichts neben der Fahrbahn, keine Wand, keine Stufe.
- Alle neuen und verlegten Rennen mit Bot simuliert, alle kommen ins Ziel. Im Browser k-dr1, k-ar1, k-pr1 und k-a6 bis zur Ergebnistafel, keine Konsolenfehler.

![Start, Zielbogen, Runde 2, Karte](bilder/2026-12-25-rundenrennen.jpg)

## Offen
- Schwierigkeit nur mit Bot gemessen (je Strecke ein bis zwei Läufe), nicht mit Julius' Fahrweise.
- Die Autos geraten auf den offenen Geraden breiter Straßen öfter kurz auf den Gehweg als vorher.

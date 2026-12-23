# 2026-12-23 – Bodykit-Teile überall bündig

**Gewünscht:** Alle Bodykit-Teile sollen mit allen Teilen anderer Kits und mit Serienteilen perfekt ineinander übergehen, ohne Lücken und Löcher (Beispiel Supra: Lücke zwischen Schweller und vorderem Kotflügel).

**Ursache:** Stoßstange, Schweller und Kotflügel hatten je eigene feste Breiten und endeten 7 bis 20 cm vor dem Radlauf; die Verbreiterung hörte über dem Boden auf. Dazwischen kam die eingezogene, schwarze Serien-Unterkante zum Vorschein.

**Umgesetzt (`src/carModel.js`):**
- Gemeinsame Kotflügelkante `lipW` und Übergang `lipK(z, y)`: Jedes Teil reicht bis an den Radlauf und läuft dort in dieselbe Kante. Kein Teil muss vom anderen wissen, neue Kits passen automatisch.
- Stoßstangen reichen bis in den Radlauf und schließen oben bündig an die Karosserie an; Schweller gehen von Radlauf zu Radlauf (auch die alten Einzelteile).
- Lippen/Splitter folgen der Form der Stoßstange und reichen seitlich bis zum Rad.
- Verbreiterungen gehen bis zum Boden und laufen weich aus, kantige Overfender mit Fase. Overfender innen schwarz.
- Einlässe: Innenflächen durchgehend dunkel, keine Farbreste an schrägen Ecken. Silhouette- und Aero-Front haben außen etwas schmalere Einlässe.
- Radhäuser innen dunkel, schwarzes Schwellerband nur noch an Serien-Abschnitten.

**Geprüft:** `tools/kitcheck.mjs` (neu) misst die Außenkante bei allen 11 Autos. Vorher 1146 von 1210 Kombinationen mit Stufen oder ungleicher Kante, jetzt 0 von 770 (doppelte Kotflügelformen weggelassen; gemeldet werden nur die gewollten Winglets am Carbon-Schweller). Sichtbarer Lenkeinschlag unverändert, kein Reifen schaut durch. Polizei und Verkehr unverändert.

Vergleich (oben vorher, unten nachher): `bilder/2026-12-23-bodykit-buendig.jpg`

**Offen:** nichts.

## Nachtrag: Rinne zwischen Stoßstange und Rad

**Gewünscht:** Die markierte Lücke zwischen Frontstoßstange und Vorderrad (Silhouette-Front, Supra) darf bei keinem Teil an keinem Auto entstehen, alles testen.

**Ergebnis:** Der Ausschnitt zeigte die obere Reihe des Vergleichsbilds (alter Stand); im neuen Stand ist die Rinne zu (`bilder/2026-12-23-bodykit-rinne.jpg`: links oben alt, daneben neu). `tools/kitcheck.mjs` sucht jetzt gezielt nach solchen Rinnen. Gegenprobe am alten Stand: findet sie in jeder getesteten Supra-Kombination. Neuer Stand: 1815 Kombinationen (11 Autos, jeder Kotflügel mit jeder Front, jedem Schweller, jedem Heck, dazu Zufallsmischungen mit Fahrwerk, Fahrhöhe, Spurplatten, Radstand): 0 Lücken, 0 Stufen.

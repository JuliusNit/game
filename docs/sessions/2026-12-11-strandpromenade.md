# 2026-12-11 – Strandpromenade an der Westküste, Ecke Küstenstraße/Straße 20 (neue Welt)

## Gewünscht
- Ecke am Ende der Küstenstraße fixen: Dort stieß sie spitz an Straße 20, außen fehlte der Gehweg, und Gras ragte hinein.
- An der Westküste (nördlich vom Hafen) eine Promenadenstraße: Palmen auf der Meerseite, breiter Gehweg. Die Häuserzeile am Strand und Straße 18 („die Gasse“) fallen weg, die Häuser stehen jetzt dort, wo Straße 18 lag. Zwischen Promenade und Häusern bleibt Platz für Café-Tische und -Stühle.

## Umgesetzt
- `layout.js`: Neue Straßenklasse `promenade` (Fahrbahn 9 m, Gehweg 8 m beidseitig). `PR` Strandpromenade von (164, 0) bis (161, 268) direkt an der Strandkante, ersetzt Straße 18. Ab Straße 14 läuft eine normale Straße 18 bei x 161 zum Kai Nord weiter. N75, D2, N220 und 14 beginnen an der Promenade.
- Küstenstraße läuft mit Radius 20 in Straße 20 über (ein gemeinsamer Bogen, Gehweg durchgehend). Straße 20 beginnt jetzt bei x 95.
- `props.js`: Palmen-Modell `palmGeos(0|1)` in 16 Voxel/m mit geneigtem Stamm mit Ringen, 9 hängenden Wedeln mit Fiedern und Kokosnüssen, in zwei Höhen. Die Farben haben eigene IDs 42–46, weil 21–25 schon für Stuck und Eisen vergeben sind.
- `welt.js`: Palmen alle 11 m auf dem Gehweg der Meerseite, 2 m vor der Außenkante, gezeichnet wie die Laternen (`lamps` mit `k` = 1/2). Laternen an der Promenade alle 24 m.
- `haeuser.js`: Blöcke an der Promenade sind mindestens Zone „mittel“. Dadurch steht eine geschlossene Häuserzeile direkt an der Café-Fläche, ohne Vorgärten.
- Geprüft in der Flug-Ansicht: Promenade von oben, von schräg und aus Fußgängerhöhe, die Ecke aus zwei Richtungen, die Einmündung von Straße 14. 0 Warnungen.

## Offen
- Café-Tische, Stühle und Sonnenschirme sind noch nicht aufgestellt (die Fläche ist frei).
- Am Ende der Promenade (Straße 14) springt der breite Gehweg ohne Übergang auf 3 m.

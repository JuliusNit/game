# 2026-12-23 – Abgesperrte Rennstrecken: Banden, Leuchtpfeile, Reifen

## Gewünscht (Julius)
Die Rennstrecke soll nur während des Rennens von einer Barriere eingegrenzt sein. Am äußeren Rand der Kurven mehrere leuchtende Pfeile ohne Körper (nur die zwei vorderen Striche), die in die Abbiegerichtung zeigen. Dahinter ist die Straße durch Reifen blockiert.

## Umgesetzt
- **`src/rennbarriere.js` (neu):** Banden, Pfeile und Reifen aus der Rennlinie, für alle 36 Straßenrennen automatisch. Alles 16 Voxel/m, als InstancedMesh je 40 m Strecke; sichtbar nur 70 m hinter bis 260 m vor dem Spieler (rund 200.000 Dreiecke auf k-d2).
  - *Bande:* rot-weiß, am Bordstein, gerade weiter vor Seitenstraßen, in engen Kurven außen bis 3,5 m Auslauf in die Kreuzung, innen 1,5 m auf den Gehweg zurückgesetzt. Laternen und Ampeln bleiben dahinter. Hinter dem Start geschlossen, hinter dem Ziel offen.
  - *Pfeile:* 2,2 m hoch, orange leuchtend, auf Stützen über der Bande, ab 30° Richtungsänderung.
  - *Reifen:* zwei Reihen (5 und 7 Reifen hoch) hinter der Bande, wo die Straße weiterginge.
- **Kollision:** rechnet mit derselben Grenze wie die Anzeige, gilt für Spieler und Gegner, kein Durchtunneln. Weich: Man rutscht daran entlang, der Stoß verdreht das Auto nur wenig (`WEICH`). Kreuzt sich die Strecke selbst, gilt nur der Abschnitt um die eigene Position.
- **Verkehr (`traffic.setClear(route, 'sperre')`):** kein Verkehr auf der Strecke, Autos in Seitenstraßen halten vor den Reifen. Fußgänger meiden die Strecke (`world.gesperrt`), Ampelmasten mitten auf der Strecke sind solange ausgeblendet.
- **Gegner (`gegner.js`):** mehr Abstand zur Innenecke, Drift geht vor der Bande auf. Ideallinie bleibt innerhalb der Bande.
- `spiel.js`: `deckGehweg` unterscheidet auf Brücken Gehweg und Fahrbahn.

## Gemessen
- `scripts/strecken/barriere.mjs [id|ci]`: Umriss, Masten, Pfeile je Kurve für alle 36 Strecken. `barriere-bild.mjs` zeichnet Draufsichten als SVG.
- `scripts/strecken/rennsim.mjs` fährt jetzt mit Bande (`OHNE=1` ohne).
- Nach dem Zusammenführen mit „jede Klasse schwerer“, Bot-Grip 0,64, je Strecke 1 Rennen: 0 Bilder außerhalb der Bande. Siege mit Bande 11/36 (D 5, C 1, B 1, A 2, S 2, S+ 0), ohne Bande 12/36 (3, 3, 1, 1, 1, 3). Resets 13 statt 17. Harte Stöße aller vier Autos je Rennen: D/C 8, B 14, A 15, S 20, S+ 34. Je Klasse ist die Stichprobe klein.
- Im Spiel k-d6 mit Bot bis ins Ziel: kein Bild außerhalb, kein Verkehr auf der Strecke, danach Absperrung weg und Verkehr frei, rund 36 ms je Bild im Vorschaufenster.

![Im Rennen bei Nacht](bilder/2026-12-23-rennbarrieren.jpg)
![Reifen hinter der Bande](bilder/2026-12-23-rennbarrieren-reifen.jpg)

## Offen
- Kleine Restlücken laut Messskript: hinter dem Start von k-d1 und k-a3, kurz vor dem Ziel von k-p3.
- In S+ stoßen die Autos noch oft an die Bande.
- Schwierigkeit mit Bot gemessen, nicht mit Julius' Fahrweise. Stellschrauben: `WEICH`, `INNEN` in `rennbarriere.js`.
- Drift-Strecken, Drag-Rennen und das Intro haben keine Absperrung.

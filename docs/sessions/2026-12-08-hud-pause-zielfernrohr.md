# 2026-12-08 – Schlankes HUD, Pause-Menü, Zielfernrohr

## Gewünscht
- Schuss in Laufrichtung der Figur, nicht in Blickrichtung.
- Zielfernrohr bei passenden Waffen: Knopf über der Schusstaste, vergrößerte Sicht mit Fadenkreuz; außerhalb des Fadenkreuzes klicken schließt es.
- Munition als ein Balken unter der Schusstaste. Schussknopf rund, nur 1 Pixel breiter als das Fadenkreuz. Nachladen kleiner.
- „Niemand“ nur bei Rufänderung, Geld nur in Läden und kurz beim Verdienen (hochzählen). Keine Uhrzeit/Jahreszeit. Ein Tag etwa 20 Minuten.
- Statt der 8 Knöpfe ein kleiner Pause-Knopf oben mittig mit Pixel-Menü (an/aus, lauter/leiser je Sache).
- Alle Hilfetexte weg, Zoom-Knöpfe der Karte weg, Karte größer und mittig.
- Kein Tag/Nacht-Umschalten, kein Garagen-Knopf (man muss hinfahren).
- Leben zu Fuß als Balken unten mittig.

## Nachtrag
- „Tausche Schießen und Laufen von den Seiten her“: Lauf-Kreis jetzt links, Schussknopf mit Zielfernrohr, Nachladen und Munitionsbalken rechts (nur CSS). Im Browser geprüft.

## Umgesetzt
- `index.html` / `src/style.css`: Knopfleiste, Uhr, Waffentext, Hinweise und Kartenknöpfe entfernt; neu: `#b-pause`, `#pause` (Menü), `#btn-scope`, runder `#btn-fire`, kleiner `#btn-reload`, `#ammo` (Balken mit Strichen je Schuss), `#hpbar`, `#scope` (Overlay).
- `src/controls.js`: Pixel-Grafiken `drawFireButton` (34×34: Fadenkreuz-Ring, darum genau 1 Pixel schwarzer Rand), `drawReloadIcon`, `drawScopeButton`, `drawScopeView` (96×96 Fadenkreuz mit Strichen, rotem Punkt), `drawPauseIcon`.
- `src/weapons.js`: `scope: 3` (Sturmgewehr), `scope: 7` (Scharfschützengewehr).
- `src/audio.js`: eigene Gain-Knoten `eng` (Motor, Reifen, Turbo) und `fx` (alles andere), `setVolume`, `setPaused`. `src/music.js`: `setVolume` (0 = aus).
- `src/main.js`:
  - Schießen: Richtung = `f.h` (Laufrichtung) mit Zielhilfe; im Zielfernrohr genau die Blickrichtung, ohne Zielhilfe, mit kleinem Rückstoß. Figur dreht beim Laufen immer in Laufrichtung, Feuern bremst nicht mehr.
  - Zielfernrohr: `openScope`/`closeScope`, Kamera auf Kopfhöhe, FOV 60/Zoom, Ziehen auf dem Overlay zielt (Empfindlichkeit / Zoom), kurzes Tippen außerhalb des Kreises schließt; Q und Esc.
  - `updateFlashHud`: Geld zählt bei Änderung 3,5 s lang sichtbar hoch (+/−), Ruf 4 s bei Änderung.
  - Pause-Menü (`setPaused`, `renderPause`, `applyVolumes`), Lautstärken in `state.vol`. Pause hält `updateCity` und Uhr an.
  - Aussteigen über `b-enter` (Typ `exit`), sobald das Auto 1 s steht; E steigt aus/ein.
  - Tasten N/J (Tag/Jahreszeit vorspulen) entfernt; über `__game` für Tests weiter da.
- Tageslänge: war bereits 20 Minuten (`speed: 1.2` Spielminuten je Sekunde), unverändert.

## Geprüft (Browser)
- HUD im Auto: nur Pause-Knopf, Minikarte, Tacho, Pedale, Lenkrad.
- Laufen nach links, Kamera nach vorn: Schuss bei 3,04 rad (Figur 3,02, Kamera 1,48).
- Zielfernrohr (7×, FOV 8,6°): Schuss zieht 1 Patrone ab (Balken 60 % → 40 %), Tippen innen bleibt offen, außen schließt.
- Pause: Uhr steht, Musik-Lautstärke auf 3 gesetzt und gespeichert.
- Geld +500 und Ruf −6 werden kurz eingeblendet. Große Karte ohne Knöpfe. Keine Konsolenfehler.

## Offen
- Bordsteine an schrägen Straßen glätten (Treppenstufen der 1-m-Gehwegblöcke); ein Arbeitsordner `game-bord` liegt bereit.
- An Laden-Markern führt der Aussteigen-Knopf in den Laden; einfach so aussteigen geht dort nur mit E.

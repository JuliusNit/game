# 2026-12-20 – Kameraansichten

## Gewünscht
Neue Autokameras, umschaltbar über einen Knopf links oben (jeder Druck = nächste Ansicht):
1. von hinten nah, 2. von hinten hoch, 3. Innenraum/vorn im Auto ohne sichtbares Auto,
4. Schaukamera links hinten neben dem Auto: Auto im rechten Drittel, Rest Blick nach vorn, Abstand je nach Bodykit; ohne Fischauge.

## Umgesetzt
- `CAR_VIEWS` in `src/main.js` ersetzt die alten Stufen Nah/Hoch/Sehr hoch; gespeichert in `state.carView`.
- Knopf `#b-cam` (Pixel-Kamerasymbol, `drawCamIcon` in `controls.js`) ganz oben in `#hud-left`, zu Fuß ausgeblendet; Taste V; Pausenmenü „Kamera“ schaltet dieselben Ansichten. Toast zeigt den Namen.
- Innen und Seite: `fixedCarCamera()`, fest am Auto (Heading). Maße aus der Bounding-Box des Karosserie-Modells (`carBox()`, inkl. Bodykit).
- Innen: Auto-Meshes auf Layer 1 (`setCarHidden`), die Kamera sieht nur Layer 0; Lichter bleiben an. Zu Fuß wieder sichtbar.
- Seite: Kamera 45 cm neben der breitesten Stelle, 35 cm hinter dem Heck, 90 cm hoch (auf Wunsch näher als zuerst 1 m / 0,8 m); Blickrichtung so gedreht, dass die vordere linke Ecke bei NDC x = 0,33 liegt (gemessen).
- Zu-Fuß-Kamera nutzt weiter `state.cam` (Standard-Abstand) und das Mausrad.

## Offen
- Seite und Innen haben keine Wand-Kollision (Kamera kann in engen Gassen in Wände ragen).
- Bei Drag-Rennen gelten Innen/Seite statt der tiefen Startkamera.

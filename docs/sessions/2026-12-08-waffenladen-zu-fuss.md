# Session 2026-12-08: Waffenladen und zu Fuß laufen

## Wunsch
Julius: Ein Waffenladen, zu dem man fahren kann. Drinnen steht der Verkäufer hinter dem Tresen, an der Wand hängen die Waffen, man kann sie anklicken und genau ansehen. Den Schuss-Knopf nicht im Auto, sondern aussteigen und zu Fuß laufen können, rechts mit einem Knopf, der sich in einem großen Kreis bewegt.

## Umgesetzt
- **Waffenladen** (`src/buildings.js`, `src/blocks.js`): neuer Spielort `waffen` (Schild `SIGN_GUN`, gelbgrün), Marker und Kartensymbol (Pistole).
- **Innenraum** (`src/interior.js`, Art `waffen`): Lochwand mit Waffen, Tresen mit Filz und Stahlrahmen, Pistole und Revolver auf Ständern im Tresen, Kasse, Schießscheibe, Munitionsregal, Neonstriche. Verkäufer (`buildPerson`, olivgrün) dreht sich zur gewählten Waffe und zeigt darauf.
- **Waffe ansehen:** Antippen im Raum (Raycast auf unsichtbare Klickflächen) oder in der Liste. Die Kamera fährt vor die Waffe, sie löst sich von der Wand und dreht sich langsam, ein Spot leuchtet sie an. Daneben tippen = zurück zur Totalen. Die Liste zeigt Werte-Balken, Kaufen / Nehmen.
- **Waffen** (`src/weapons.js`): 7 Stück, Modelle als ASCII-Seitenansicht in 16 Voxel/m. Werte: Schaden am Tanklaster (3 = sofort), Feuerrate, Reichweite, Streuung, Schrote, Explosion (Raketenwerfer). Spielstand: `state.weapons`, `state.weapon` (Start: Pistole).
- **Zu Fuß** (`src/main.js`): 🚶-Knopf in der Knopfleiste oder Taste E. Figur mit Waffe in der Hand (Zielhaltung, Langwaffen beidhändig), Laufen relativ zur Kamera (Knopf im Kreis: Abstand = Tempo; PC: WASD, Shift = gehen). Kollision mit Wänden und Wasser, Stufen bis 0,6 m. Fahrzeuge schieben die Figur weg, schnelle werfen sie um; Explosionen werfen sie auch um. Eigene Kamera zu Fuß (3 Höhen wie beim Auto). Verkehr, Bäume, Wetter und Minikarte laufen um die Figur. Die Polizei jagt die Figur, Festnahme wie im Auto.
- **Laden zu Fuß betreten:** vor der Tür erscheint „🚪 Betreten: …“, beim Verlassen steht man wieder vor der Tür. Am Auto: „🚗 Einsteigen“. Die Garage geht weiter nur mit dem Auto.
- **Schießen nur zu Fuß** mit den Werten der Waffe, Zielhilfe (Kegel ±16°, Tanklaster bevorzugt), Rückstoß am Arm. Raketenwerfer: Einschlag-Explosion, Druckwelle (`traffic.shockwave`, aus `explode` herausgelöst), zündet Tanklaster bis 6 m.
- **Steuerung** (`src/controls.js`, `index.html`, `src/style.css`): `#stick-zone` mit Knopf im Kreis, SCHUSS-Knopf groß links mit Pixel-Fadenkreuz. Mit `body.onfoot` werden Pedale, Lenkrad und Tacho ausgeblendet.
- Fehler behoben: Bei einer Tanklaster-Explosion zählte der Abstand zum geparkten Auto statt zur Figur, daher stieg die Fahndung nicht.

## Getestet (Browser, Spiel per `__game.step()` Bild für Bild vorgespult, weil der Tab im Hintergrund nur 2 Bilder/s bekam)
- Laden steht in der Stadt (bei ca. 329/273), innen Verkäufer, Wand und Tresen sichtbar; Klick auf den Raketenwerfer zeigt ihn in Nahansicht und die Werte.
- Aussteigen: Figur neben dem Auto, Joystick rechts, SCHUSS links. Laufen: 11 m in 2 s vorwärts, seitlich richtig; 10 s gegen Wände gelaufen, nie in einer Wand.
- Pistole: Tanklaster nach 3 Treffern (hp 2, 1, 0) explodiert, Figur umgeworfen. Raketenwerfer: 1 Schuss, Tanklaster explodiert, Fahndung +1.
- Laden zu Fuß betreten und verlassen: man steht 1,3 m vor der Tür auf freiem Boden. Keine Konsolenfehler außer von den simulierten Test-Touches (Pointer-Capture jetzt abgesichert).

## Offen
- Auf dem Handy testen (Größe des Kreis-Knopfs und des SCHUSS-Knopfs, Tempo).
- Kamera zu Fuß lässt sich nicht frei drehen (dreht beim Vorwärtslaufen mit).
- Kein Leben/Schaden für die Figur, keine Munition, Fußgänger reagieren nicht auf Schüsse.
- Innenraum und Figur noch nicht in 0,0625 m (siehe `docs/objekte-aufloesung.md`).

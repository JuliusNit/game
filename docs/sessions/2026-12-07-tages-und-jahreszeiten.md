# Session 2026-12-07 (5) – Tageszeiten und Jahreszeiten

## Wunsch
„Mache Tageszeiten und Jahreszeiten.“

## Umgesetzt
- **Spieluhr** (`src/time.js`): 1 Spieltag = 20 echte Minuten, 3 Spieltage je Jahreszeit (ein Jahr ≈ 4 Stunden Spielzeit). Uhrzeit wird im Spielstand gespeichert (`state.time`) und läuft auch in Garage und Läden weiter. Läuft nach echter Zeit, also auch bei Rucklern richtig.
- **Tageszeiten:** Sonne geht im Osten auf und im Westen unter, nachts wandert der Mond. Himmel, Nebel, Sonnenlicht, Schattenrichtung und Wolkenfarbe ändern sich stufenlos (Morgenrot, Mittag, Abendrot, Nacht mit Sternen). Phasen: Nacht, Morgendämmerung, Morgen, Mittag, Nachmittag, Abend, Abenddämmerung.
- **Tageslänge je Jahreszeit:** 16 h Licht im Hochsommer, 8 h im Winter; die Wintersonne steht flacher.
- Laternen, Scheinwerfer, Neon und Fenster gehen in der Dämmerung von selbst an (Fenster leuchten stufenlos auf).
- **Jahreszeiten** (`src/seasons.js` + Shader in `src/textures.js`), alles in 0,125-m-Pixeln:
  - Frühling: frisches Gras, Bäume treiben aus, rosa/weiße Baumblüte, Blumen in Parks.
  - Sommer: sattes Grün, lange Tage.
  - Herbst: Laub färbt sich gelb/orange/rot, fällt ab (fallende Blätter als Partikel), Gras wird bräunlich, Blumen verschwinden.
  - Winter: kahle Bäume mit Zweigen, Schnee auf Gras, Dächern, Bäumen und Tannen; Straßen sind fast geräumt, Wüstensand bleibt frei.
- **Wetter pro Tag** (fest je Spieltag): klar, bewölkt, Regen bzw. im Winter Schneefall. Bei Niederschlag grauer Himmel, dichterer Nebel, schwächere Sonne.
- HUD: Uhr-Anzeige links (Wetter-Symbol, Uhrzeit, Jahreszeit, Tag).
- Garage und Läden bleiben von Schnee/Laub unberührt (gleiche Materialien, Effekt nur draußen an).

## Steuerung zum Testen
- **N** oder 🌙-Knopf: zum Abend bzw. Morgen vorspulen.
- **J** oder Uhr-Anzeige antippen: nächste Jahreszeit.

## Getestet
Im Browser (Vite-Dev-Server): Frühling mit Blüte, Herbst mit Regen und Herbstlaub, Winter mit Schneefall, Sommernacht mit Regen, Sommerabend. Keine Konsolenfehler. Uhrtempo nachgemessen (≈ 1,2 Spielminuten pro Sekunde).

## Offen
- Kahle Bäume werfen im Winter noch den Schatten der vollen Krone (Schatten-Material kennt den Laubfall nicht).
- Fahrphysik ändert sich bei Schnee/Regen noch nicht (z. B. weniger Grip).
- Mondphasen, Gewitter, Pfützen/nasse Straße.
- Tempo der Uhr evtl. am Handy feinjustieren.

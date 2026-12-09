# 2026-12-09 – Autohaus zum Wischen, Hologramme starten in bester Ansicht

## Gewünscht (Julius)
- Autohaus: Liste rechts komplett weg. Nur das Auto auf dem Drehteller, unten eine Leiste mit allen Werten, oben links der Knopf zum Rausgehen.
- Auto wischen: nach links/rechts wischen = nächstes/voriges Auto. Das Auto dreht sich von allein langsam.
- Hologramme bei Teilen: bei jedem neuen Teil neu anfangen zu drehen und in der Ansicht starten, in der man das Teil am besten sieht (Felgen/Reifen frontal auf die Felgenseite, Auspuff von hinten auf die Endrohre).

## Umgesetzt
- `index.html`/`src/style.css`: neue Elemente `#ah-swipe` (Wischfläche), `#ah-prev`/`#ah-next` (Pfeile), `#ah-bar` (Datenblatt unten). Klasse `ah` an `#garage-ui` blendet im Autohaus das Panel aus, setzt „Zurück“ oben links, Geld/Titel oben rechts.
- `src/main.js`: `ahList` (schwach → stark), `ahIdx`, `ahGo(d)` (läuft im Kreis), `renderAh()` (Name, Jahr, Nr. x/y, Wertung, Beschreibung, Serienmotor, Kaufen-Knopf, Balken gegen dein Auto). Wischen per Pointer (Auto folgt dem Finger, Schwelle 70 px bzw. 8 % der Breite), Pfeiltasten am PC. Kamera-Bild im Autohaus ohne Seitenversatz, dafür nach oben geschoben (über dem Datenblatt).
- `src/interior.js`: Autohaus-Kamera mittig auf den Drehteller, Verkäufer ausgeblendet; `setCar(model, dir)` lässt das alte Auto seitlich rausgleiten und das neue reingleiten; Eigendrehung 0,3 rad/s, jedes neue Auto startet schräg von vorne.
- `src/holo.js`: `Holo.set(obj, k)` setzt Drehung und Zeit zurück; Startwinkel `HOLO_START` (Felgen/Reifen/Auspuff π, sonst 0,5). Geprüft per Render: Felgenseite bzw. Endrohre zeigen frontal zur Kamera, auch wenn das vorige Teil weit gedreht war (MX-5, S14, F-150; Sport-Doppelrohr, Titan-Kanone).

## Offen
- Ein anderer Thread baute parallel im Haupt-Ordner (Turbo/Kompressor zusammenlegen, `steerVis`); getestet und committet wurde deshalb im eigenen Worktree `game-ah`.
- Startansicht für Bodykit-Set (ganzes Auto) und andere Teile ist der allgemeine Winkel 0,5 – bei Bedarf je Teil feiner einstellen.

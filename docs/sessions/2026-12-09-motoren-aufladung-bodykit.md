# Session 2026-12-09: Motoren fein, Aufladung, Bodykit-Teile, Hologramme

## Gewünscht (Julius)
- Hologramme/Ausstellungsteile in derselben Auflösung wie am Auto (Auspuff war im Hologramm feiner als am Auto).
- Motoren und Turbos mit den 32 Voxel/m echt nachbauen (Motoren waren nur Quader), alle Teile so genau wie möglich.
- Turbo und Kompressor zu einer Kategorie zusammenlegen (nur eins von beiden), Turbo-Schnecke als Menü-Symbol.
- Erklären, was das „schwebende Viereck im Hintergrund“ ist (Turbo, Luftfilter, Auspuff).
- Bodykit: Set kaufen → erscheint beim Konfigurieren nicht als Set, sondern als Front, Schweller, Heck, Kotflügel (ohne Flügel), einzeln wählbar und zwischen Sets mischbar.

## Umgesetzt
- `src/partsModel.js`: neue feine Helfer (fb, fcyl, ftube, beltDrive, alternator). Reihen-, V-, Boxer-, Wankelmotor komplett in 32 Voxel/m neu (Maße wie vorher, damit der Einbau passt). Turbo mit Druckdose, Ölleitungen, Schelle. Ladeluftkühler am Turbo-Ausstellungsstück mit Schlauch angeschlossen und auf echte Größe (60–100 cm). Auspuff-Flansch rund. Luftfilter-Ausstellung an einer Drosselklappe statt Sammler-Klotz. Pilzfilter fein. Kompressoren unter `turbo` (item.comp).
- Die „Vierecke“ waren: Turbo = freischwebender Ladeluftkühler, Auspuff = viereckige Flanschplatte, Luftfilter = Sammler-Klotz als Anschluss.
- `src/tuning.js`: `PARTS.turbo` = „Aufladung“ (Turbos 1–5, Kompressoren 6–10), `PARTS.compressor` entfällt. Bodykit-Teile werden aus `PARTS.kit` erzeugt (`fromKit`, `kitPart`) und hinten an front/side/rear/fender angehängt; `grantKit`, `withPart`. Spielstand v4 rechnet Kompressor und eingebaute Sets um.
- `src/carModel.js`: Set-Teile je Bereich (`kitFront/kitSide/kitRear/kitFender`), Set-Flügel entfällt. Feine Ebene (32 Voxel/m) für Endrohre, Seitenrohr, Stacks, Zoomies, Nitro-Flaschen (gewölbte Böden, Handrad, Manometer) und Federbeine. `buildCarPartModel` schneidet ein Karosserie-Teil als Differenz zum Auto ohne Teil aus.
- `src/main.js`/`src/holo.js`: Aufladung mit Symbol `boost` (`src/icons.js`), Bodykit-Set nur im Laden, Kauf schaltet Teile frei, Hologramm der Karosserie-Teile aus dem Auto.
- Gearbeitet im eigenen Worktree `../game-teile` (Branch `claude/teile-detail`), weil parallel eine Autohaus-Session im Haupt-Ordner lief.

## Geprüft
- Alle 11 Autos × 3 Ausstattungen (gemischte Sets, Kanone, Doppelflasche, tiefstes Fahrwerk, Kompressor, Haube ab) bauen fehlerfrei; tiefster Karosseriepunkt 3,0 cm (MIN_CLEAR).
- Renders: Motoren 2JZ, LS3, M64, 13B; Aufladung (T25, T42, Biturbo, Zentrifugal, Schraube, Roots 8-71); Luftfilter; Auspuff; S14 mit gemischten Set-Teilen; Kanone am Heck; Teil-Hologramme.
- Spielstand-Umrechnung v3 → v4 per Skript.

## Nachtrag: Kofferraum bei Nitro
- Wunsch: Beim Nitro-Einbau soll der Kofferraum aufgehen.
- Umgesetzt: `buildCarModel` liefert mit `hinge` + Flaschen ein `trunk`-Teil (Deckel-Außenhaut aus dem geschlossenen Auto + alles darauf, also auch der Flügel) mit Scharnier an der Kabinenseite; `garage.trunkT/trunkE` animiert es wie die Haube, `main.js` setzt `trunkT = 1` im Nitro-Menü. Die Garagen-Vorschau baut jetzt immer mit `showcase`. Geprüft mit S14 (Flügel), MX-5, Supra geschlossen.

## Offen
- Licht-Hologramm und Unterboden noch 16/24 Voxel/m (siehe `docs/objekte-aufloesung.md`).
- Motoren könnten pro Modell noch mehr Eigenheiten bekommen (Schriftzüge, Ansaugbrücken-Formen je Hersteller).
- Garagen-Klickweg (Laden → Set kaufen → Teile einbauen) im Spiel nur per Code geprüft, nicht durchgeklickt.

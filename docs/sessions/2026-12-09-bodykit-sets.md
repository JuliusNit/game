# 2026-12-09 – Bodykit-Sets

## Gewünscht (Julius)
- Bodykits anhand von Fotos (S13/S14 Drift-Kits, VeilSide R33, R34 URAS/GT, Rocket Bunny, Liberty Walk Super Silhouette, Kuhl R35, Star Road S30, Pixel-Car-Racer-Kits): Heck, Flügel, Kotflügel, Seitenleisten, Front samt Lippe.
- Beim Heck nicht nur Diffusor, sondern die Form des Hecks selbst ändern. Jedes Kit soll die Form ändern, nicht nur breiter machen: dünner, dicker, massiver, mehr Details, 3D.
- Komplette Sets, die auf alle Autos passen. Am gleichen Auto vergleichen, die Sets sollen unterschiedlich aussehen (rund, eckig, mit seitlichen Lufteinlässen …).
- Löcher sind echte Löcher, Schattenstellen dürfen schwarz sein.

## Umgesetzt
- `src/carModel.js`: `KIT_SETS` (6 Sets: street, origin, veil, rocket, silhouette, kuhl). Je Set:
  - `front`/`rear`: Profil `prof` (Vorstand über die Höhe), Ecken `corner` (round/chamfer/square), Unterkante `rb`, Lippe `lip` (Carbon/Schwarz, Endplatten), Öffnungen `holes` (u/t-Bereich, Tiefe, Hintergrund mesh/ic/dark/fog, Rundheit, senkrechte/waagrechte Lamellen).
  - `side`: Schweller-Querschnitt (round/box/step/plate), `vent` (Lufteinlass vor dem Hinterrad); `gills` (Kiemen hinter dem Vorderrad); `diff` (Diffusor mit Finnen); `tipCut` (Ausschnitt um Endrohre, Endrohre wandern mit nach hinten).
  - `flare`/`box`/`bolt`: Kotflügel (kantige Backen über `st.flareBox`, genietet über `boltOn`), `wing`: Flügel, wenn keiner einzeln gewählt ist.
  - Stoßstange wird neu geformt (`rebuild`): nur alte Stoßstangen-Zellen und Luft davor werden gefüllt, Scheinwerfer bleiben unberührt (vorn endet die Stoßstange unter den Scheinwerfern, bei Klappscheinwerfern bei Haube − 14 cm). Öffnungen über `bore()` echt ausgehöhlt, Innenwände dunkel.
  - Mit Set entfallen die aufgemalten Serien-Gitter unten und das vordere Kennzeichen.
- `src/tuning.js`: Kategorie `kit` (Bodykit-Set) mit Preis, Werkzeugstufe, Grip/Luftwiderstand/Gewicht; Kotflügel kommen vom Set, wenn breiter als das einzelne Kotflügel-Teil.
- `src/main.js`: Kachel „Bodykit-Set“ unter Optik (und damit im Tuning-Shop), Hologramm zeigt das Auto mit Set (`src/holo.js`).
- `src/dragrace.js`, `src/streetrace.js`: Gegner bekommen auch Sets. `src/audio.js`: Einbau-Geräusch.
- Geprüft: alle 6 Sets am S14 von vorn, hinten, Seite; Stichproben an MX-5, R34, Supra, F-150, 964, Mustang; Regel 7 für 11 Autos × 6 Sets (mind. 3,2 cm Luft); Garage → Optik → Bodykit-Set ohne Konsolenfehler.

## Offen
- Hologramm des Sets im Laden ist ein kleines ganzes Auto (könnte größer/näher sein).
- Kantige Overfender reichen hoch bis zur Kotflügelkante; ggf. feiner abstufen.
- Weitere Sets möglich (z. B. Kaido/Bosozoku mit langer Kinnlippe).

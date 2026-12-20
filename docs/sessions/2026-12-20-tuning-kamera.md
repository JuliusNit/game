# 2026-12-20 – Tuning-Kamera zielt aufs Teil

## Gewünscht (Julius)
- Tuning-Ansichten in der Garage verbessern: Felge mittig und genau auf der Felge, Blickwinkel „noch weiter links“.
- Nitro von oben statt von unten.
- Bei verschiedenen Optionen (z. B. Auspuff aus der Haube) soll die Kamera dorthin, wo das Teil ist.
- Kamerafahrten weicher, mehr Spaß.

## Umgesetzt
- `src/garage.js`: `setView(name, focus)` + `focusPose()`: Kamera wird jedes Bild aus dem gebauten Modell gerechnet.
  - `wheel`/`fender`: rechtes Vorderrad, Kamera auf der Felgenachse, um `WHEEL_YAW` (0,55 rad) nach vorn gedreht (weiter links im Bild). In dieser Ansicht schlägt das Vorderrad zur Kamera hin ein (`stSign`), dadurch frontal auf die Felge.
  - `nitro`: Mitte der Flaschen (`model.nitroAt`, neu in `src/carModel.js`), schräg von oben ins offene Fach. Ohne Flaschen neue Ansicht `trunk` (Kofferraum von oben).
  - `exhaust`: Mittelpunkt und Richtung aller Rohrenden (`model.exOut`), Kamera von außen in Austrittsrichtung, zum Fahrzeugende hin; hohe Rohre (Haube, Hochrohre) etwas von oben. Wechselt man die Option, fährt die Kamera mit.
  - `glide()`: gedämpfte Feder statt Lerp, Position auf einem Bogen um das Auto (Winkel/Abstand/Höhe), nie quer durchs Auto.
- `src/main.js`: `CAM_FOCUS` ordnet Teile zu (Felgen, Felgenfarbe, Reifen, Bremsen, Sattelfarbe, Achse → wheel; Kotflügel → fender; Nitro; Auspuff). Nitro nutzt `trunk` statt `rear`.
- Geprüft im Spiel (MX-5, 1280×720): Felgen, Reifen, Kotflügel, Nitro leer/Doppelflasche, Auspuff Serie/Vierrohr/Titan/Mittel/Straight Pipe/Zoomies/Hochrohre kurz+extralang.

## Offen
- Andere Ansichten (Motor, Front, Heck, Schweller) sind weiter feste Posen; bei Bedarf ebenso aufs Teil zielen lassen.
- Mit F-150 (Nitro auf der Ladefläche) und Heckmotor-Autos nicht einzeln angesehen; Logik ist allgemein (Seite des Kofferraums wird erkannt).

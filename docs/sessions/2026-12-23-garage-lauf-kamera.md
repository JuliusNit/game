# Garage: Kamera frei bewegen (2026-12-23)

**Gewünscht (Julius):** Auch in der Garage die Kamera bewegen: WASD am PC, links wischen = bewegen, rechts wischen = umschauen.

**Umgesetzt**
- Garagen-Ansicht (`gv.state === 'idle'`): WASD/Pfeiltasten laufen, Maus ziehen schaut um, Mausrad zoomt. Am Handy ist die linke Bildhälfte ein unsichtbarer Stick (entsteht, wo man aufsetzt), die rechte schaut um; beides gleichzeitig geht.
- Beim Loslaufen sinkt die Kamera von der Übersicht auf Augenhöhe (1,65 m).
- Kollision mit Auto, geparkten Autos, Bühnensäulen (`fest` in `src/lift.js`), Möbeln, Pfeilern und Wänden, man gleitet daran entlang (`src/garagenLauf.js`, `Garage.updateFrei`).
- Jeder Wechsel (Tuning, Einrichten, Werte, Losfahren) beendet das Laufen (`setView` → `freiEnde`); zurück kommt man wieder in die Übersicht.

**Geprüft:** Im Browser mit Tasten, Maus und nachgestellten Fingern; in Startgarage und beiden Haus-Garagen ist jede freie Stelle erreichbar.

**Offen**
- Nicht auf einem echten Handy getestet.
- Im Tuning dreht Wischen weiter um das Auto, beim Einrichten bleibt die feste Kamera.

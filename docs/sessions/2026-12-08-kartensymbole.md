# 2026-12-08 – Kartensymbole

## Gewünscht
„Die Symbole bitte mit besserer Auflösung und nur auf der Minikarte anzeigen, wenn sie auf der Map sind, nicht alle mit der Richtung.“

## Umgesetzt (`src/main.js`)
- `ICON_ART`: alle zehn Symbole neu in 16×16 statt 12×12 (Pistole, Garage, Auto, Bank, Schraubenschlüssel mit Gabel und Ring, Sofa, Koffer, Maske, Fahne, Stecknadel). `iconSprite` nimmt die Größe aus der Kunst statt fest 12.
- Minikarte: `sizeMinimap()` setzt die Canvas-Größe bei jedem Zeichnen auf CSS-Breite × devicePixelRatio. Vorher wurde ein 220-px-Canvas auf etwa 142 px verkleinert, was unscharf und ungleichmäßig aussah. Symbole werden mit ganzen Pixeln gezeichnet (Faktor `round(S/150)`).
- Die Klammer an den Rand (`d > R*0.88`) ist entfernt. Ein Symbol erscheint nur, wenn seine echte Position im Kartenausschnitt liegt; am Rand wird es angeschnitten.
- Der Spielerpfeil skaliert mit und hat eine schwarze Kontur.

## Geprüft
- Im Browser an vier Orten: Symbole nur, wo der Ort im Ausschnitt liegt, leere Ausschnitte ganz ohne Symbole. Canvas 142 px = 142 CSS-px.
- Die große Karte zeigt die neuen Symbole scharf. Keine Konsolenfehler.

## Offen
- Der Spielerpfeil liegt über dem Symbol, wenn man direkt am Ort steht (z. B. an der Garage).

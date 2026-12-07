# Kernidee – Voxel Drift City (Arbeitstitel)

_Stand: 2026-12-07 · wird nach jeder Session aktualisiert_

## In einem Satz
Ein Handyspiel in einer Welt aus Voxeln (3D-Pixeln), in dem man in einer Stadt lebt, Autos tunt und driftet, mit Jobs Geld verdient und damit Auto und Garage hochrüstet – legal oder kriminell.

## Säulen
1. **Autos & Tuning:** Motor, Getriebe, Turbo, Federung, Reifen, Beleuchtung, Bodykits, Lack. Jedes Teil ändert Optik **und** Fahrverhalten.
2. **Fahren & Driften:** Third-Person-Kamera. Handbremse leitet Drifts ein, Driften bringt Punkte und etwas Geld.
3. **Garage als Zuhause:** feste Kameraansicht. Startet billig (Backstein, eine Glühbirne). Kosmetische Upgrades (Poster, Licht, Boden, Wände, Sofa, Gym-Ecke) und Werkstatt-Werkzeug. Werkzeug-Stufe schaltet bessere Tuningteile frei.
4. **Stadt & Gesellschaft:** Voxel-Stadt mit Gelände, Hügeln, Fluss und Brücken. Läden, Banken. Legale Jobs (Lieferungen) oder Mafia-Aufträge (mehr Geld, Polizei jagt einen). Ruf steigt oder sinkt (vom „Niemand“ zur „Stadtlegende“ oder zum „Paten der Unterwelt“).
5. **Polizei:** verfolgt einen nach Straftaten. Abhängen oder festgenommen werden (Bargeld weg, Bankgeld sicher).

## Steuerung (Handy, quer)
- Links: Gas, Handbremse, Bremse/Rückwärts.
- Rechts: Lenkrad, das man mit dem Daumen im Kreis „kurbelt“. Loslassen = Rückstellung, im Drift automatisch Richtung Gegenlenken.

## Technik (aktuell)
- Web-Prototyp mit Three.js + Vite, läuft im Handy-Browser. Alles prozedural per Code (keine externen Modelle), Sounds per WebAudio synthetisch.
- Spielstand im Browser (localStorage), noch keine Datenbank.
- Später möglich: als App verpacken (z. B. Capacitor) oder auf eine Engine (Godot/Unity) umsteigen, wenn das Konzept steht.

## Offene Fragen / Ideen
- Läden in der Stadt vs. Kaufen in der Garage: im Prototyp geht beides. Später nur in Läden kaufen, in der Garage einbauen?
- Mehrere Autos besitzen und wechseln.
- Fahrverhalten am echten Handy feinjustieren (Lenkrad-Empfindlichkeit, Drift-Assistent).
- Größere Welt, Verkehr, Fußgänger, Tag-Nacht-Zyklus.

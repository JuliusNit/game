# Session 2026-12-08 – Kollisionsphysik

## Gewünscht
„Mach alle Physik richtig, bei Zusammenstößen zum Beispiel.“

## Ursachen (vorher)
- Autos stießen als **Kreise** (Radius 1,4 m) zusammen, obwohl sie 4,5 m lang sind → Seiten-/Eckentreffer falsch.
- **Massen ignoriert**, feste Faktoren statt Stoßgesetz; **kein Drehimpuls** → ein Treffer ins Heck drehte nie.
- Verkehrsautos waren **unendlich schwer**, blieben einfach stehen; Spieler prallte mit Faktor 1,5 ab.
- Der **Zug** setzte das Auto hart auf 9 m/s seitlich, egal wie es traf.
- **Wände**: nur x/z-Komponente gespiegelt, Drehung wurde einfach umgekehrt (×−0,3).

## Umgesetzt
- Neues Modul `src/physics.js`: Starrkörper-Stoß in der Ebene.
  - Fahrzeuge sind gedrehte Kästen (OBB), Kontakt per Trennende-Achsen-Test, Kontaktpunkt = eingedrungene Ecken.
  - Impuls am Kontaktpunkt mit Masse, Trägheitsmoment, Stoßzahl e und Coulomb-Reibung μ. Impuls und Drehimpuls bleiben erhalten (per Test nachgerechnet: frontal e=1 tauscht die Geschwindigkeiten, 2× Masse mit e=0,3 ergibt exakt 2,0/6,5 m/s aus 15 m/s).
- Spieler ↔ Polizei: diese Physik (e=0,3, μ=0,5).
- Spieler/Polizei ↔ Verkehr: Verkehrsautos haben 1300 kg, werden weggeschoben und drehen sich aus (rutschen mit ≈0,75 g aus), danach fahren sie zurück auf ihre Spur bzw. den Highway-Ring. Im Spiel gemessen: Impuls vorher = nachher.
- Zug: Masse ∞, bewegt sich mit seiner echten Geschwindigkeit; das Auto wird am Kontaktpunkt mitgerissen und gedreht.
- Wände: Stoß gegen Masse ∞ am echten Kontaktpunkt (12 Prüfpunkte am Umriss, Normale aus dem Blockraster), e=0,25, μ=0,45. Eckentreffer drehen das Auto weg, schräge Treffer rutschen an der Wand entlang. Getestet: 20 m/s frontal → −5 m/s Abprall, kein Feststecken.
- Harter Stoß (Δv > 3 m/s) beendet den Drift-Modus, damit der Drift-Regler die Drehung nicht wegregelt.
- `window.__game.traffic` als Test-Zugriff.

## Offen
- Verkehrsautos untereinander stoßen nicht zusammen (sie weichen sich nur aus); ein ausgerutschtes Verkehrsauto prallt an Wänden nur grob ab.
- Kein Schadensmodell (Beulen, Teile ab).
- Spielerumriss ist für alle Modelle 1,9 × 4,6 m (nicht je Karosserie).
- Am Handy fühlen, ob e/μ passen (Abprall vielleicht zu weich/hart).

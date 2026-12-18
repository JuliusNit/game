# 2026-12-18 – Ansaugtrompeten und Luftfilter prüfen

## Gewünscht
Julius: Ansaugtrompeten bei allen Motoren checken und alle Luftfilter, ob sie sichtbar sind.

## Befund
- Reihenmotoren (b6, ford300, m102, m30, sr20, rb26, jz2): Luftkasten, Tauschfilter, Pilzfilter, Kaltluft lagen bei x < 0 im Motor-Raster und wurden nie gebaut. Wankel teilweise.
- Boxer (m64, 964): gar keine Ansaugteile, auch keine Trompeten.
- Im Auto: Kasten/Filter oft halb im Vorderrad abgeschnitten (MX-5 ~50 %), Kaltluft-Filter vor dem Kühler (Supra, R34, F-150), Trompeten von der Haube gekappt (964, NSX, Mustang).

## Umgesetzt
- partsModel: inline cx 6→10, rotary 6→8, FG 24→28 breit. intakeParts: Boxer-Zweig (Trompeten je Bank über den Ansaugrohren, Serie bleibt Sammler + Gebläse). prepareEngine: intakeShift [dx,dy,dz] und itbTrim.
- carModel: nach der Motorlage Suche nach dem besten Versatz für Kasten/Filter (Cache INTAKE_SHIFT), Trompeten kürzer statt gekappt. cut.byId zählt abgeschnittene Voxel je Farbe.
- Kaltluft-Rohr blau (P.ANOD), passend zur Beschreibung.
- tools/carview.js: bay(i, kind) zeigt den Motorraum aller Autos ohne Haube.

## Prüfung
- Messung: Kasten, Tauschfilter, Pilzfilter, Trompeten in allen 11 Autos ohne Abschneiden; Kaltluft: Supra 32 Voxel der Filterspitze vorn weg (sitzt hinterm Scheinwerfer, wie beschrieben).
- Renders bay(2) Pilzfilter und bay(4) Trompeten für alle Autos.

## Offen
- Erster Aufbau eines Autos mit neuem Filter dauert durch die Suche ~0,3–0,5 s länger (danach Cache).
- Kaltluft-Filter sitzt bauartbedingt tief vorn und ist von oben meist nur teilweise zu sehen; das blaue Rohr ist sichtbar.

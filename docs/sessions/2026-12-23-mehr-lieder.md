# 2026-12-23 – Mehr Lieder, schneller und melodischer

## Gewünscht
- Mehr Lieder in den gleichen Stilrichtungen, aber interessanter, keine „Basic“-Lieder.
- Schneller, energetischer und melodischer.

## Umgesetzt (`src/music.js`)
- 12 neue Stücke (jetzt 24): 4 Liquid Rollers, 2 Liquid DnB, 2 harte DnB, 3 Nu-Metal (eins im 7/8-Takt), 1 Big Beat. Alles ohne Gesang.
- Neue Felder je Stück: `mel` (8 Takte Melodie als „Stufe/Länge“), `scale`, `arp`, `dr`, `bass`, `riffs`, `voice`, `steps` (Taktlänge), `oct`, `lift` (Tonartwechsel ab dem dritten Durchgang). Ohne `mel` läuft ein Stück wie bisher.
- Neue Instrumente: gezupfter Synth (`pluck`), breite Synth-Lead, Glocke und Leadgitarre (`voice`).
- Neue Stücke: Intro halb so lang, Intensität beim Fahren +0,3, 1,6-fache Auswahl-Wahrscheinlichkeit. Kein Stück wiederholt sich innerhalb der letzten sechs, solange genug andere passen.

## Geprüft
- Taktlängen und lange Melodietöne gegen die Akkorde per Skript geprüft.
- Offline gerendert: Spitze höchstens 0,72, keine Aussetzer im Signal. Melodie etwa 10–12 dB unter dem Gesamtpegel.
- Ablauf simuliert (Garage, Fahren, Jagd): alle neuen Stücke kommen dran, Tonartwechsel greift.

## Offen
- Ob die Lieder gefallen, muss Julius hören. Rechenlast am echten Handy nicht gemessen.

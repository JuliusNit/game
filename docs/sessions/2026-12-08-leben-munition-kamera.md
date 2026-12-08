# Session 2026-12-08: Leben, Munition, freie Kamera, feine Auflösung

## Wunsch
Julius: Auflösung wie das Auto (Laden + Figur), Kamera beim Laufen in alle Richtungen schwenkbar, Munition begrenzt mit Nachladen, 100 Leben (unendlich viele Versuche), Angefahren werden macht Schaden „und so“.

## Umgesetzt
- **Feine Auflösung:** `buildPerson` neu in 0,0625 m (Gesicht mit Augen, Nase, Mund, Ohren, Haare, Kragen, Knopfleiste, Gürtel mit Schnalle, Schuhe mit Sohle; Optionen Bart und Mütze). Alle Innenräume nutzen ein feines Gitter (4 × feiner); die bestehende Einrichtung wird in 0,25-m-Zellen geschrieben, dazu ein Oberflächen-Durchgang: Marmor- und Fliesenfugen, Parkettdielen, Holzfugen, Löcher der Lochwand. Waffenladen zusätzlich fein: Vitrinenrahmen, Stahlkante, Leuchtschrift „WAFFEN“ in Pixelschrift, runde Zielscheibe. Aufbau eines Raums ≈ 0,34 s.
- **Freie Kamera zu Fuß:** Ziehen auf dem Spielbild (Finger oder Maus) dreht waagrecht und neigt senkrecht (−0,25 … 1,35 rad), Mausrad = Abstand. Mitdrehen beim Vorwärtslaufen nur, wenn man 4 s nicht selbst gedreht hat. Beim Schießen dreht sich die Figur in Blickrichtung, die Zielhilfe sucht dort.
- **Munition:** je Waffe Magazin + Vorrat (`state.mag`, `state.ammo`), Nachladezeit je Waffe, leer = automatisch nachladen, Knopf NACHLADEN bzw. R (zu Fuß; im Auto bleibt R = zurücksetzen). Neue Waffe kommt mit 4 Magazinen. Im Laden „+N Schuss“ je Waffe. Anzeige unten links: „Pistole 12 / 36“.
- **Leben:** `game.hp` 100, Anzeige ❤ oben links (zu Fuß immer, im Auto bei Schaden), roter Rand bei Treffern. Schaden: angefahren (Tempo − 3) × 7, Explosion 15–100 je Abstand, Sturz (Aufprall − 9 m/s) × 10, im Auto Explosion 20–80 und harte Unfälle. Nach 7 s ohne Schaden +4/s. Bei 0: bewusstlos, wach neben dem Auto (bzw. Auto an sicherer Stelle), Polizei und Auftrag weg.

## Getestet (Browser, Bild für Bild vorgespult)
- Waffenladen fein gerendert (Lochwand, Schrift, Verkäufer mit Mütze/Bart), Munitionszeile im Laden.
- Dauerfeuer Pistole: 12 → 0, dann automatisch nachladen; R lädt nach (12 / 24).
- Kamera: nach unten ziehen hebt die Kamera, nach oben ziehen bringt sie unter Kopfhöhe (Blick nach oben).
- Sturz 5 m: −47. Auto mit 9 m/s: −49 („Autsch! Angefahren (−49)“). Tanklaster 7 m entfernt: −70. Bei 30 Leben und Explosion 3 m daneben: bewusstlos, wieder 100, 1,5 m neben dem Auto. Erholung von 50 auf 71 in 12 s.

## Nachtrag
- Lauf-Kreis und Knopf als Pixel-Art (`drawPixelStick`, `drawPixelKnob` in `src/controls.js`, 64 × 64 bzw. 22 × 22 Pixel, per CSS hochskaliert). Im Browser angesehen: Ring pixelig, Knopf bleibt ganz ausgelenkt im Ring.

## Offen
- Handy-Test (Wischen für die Kamera neben Kreis-Knopf und SCHUSS).
- Zielen nach oben/unten (Schüsse fliegen waagrecht), Polizei schießt nicht zurück.
- Fußgänger (`worldfx.js`) noch 0,125 m.

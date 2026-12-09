# 2026-12-09 – Polizei-Lebenspunkte, Sterne-Regeln, Rampenwagen

## Gewünscht (Julius)
- Keine Sterne mehr fürs Reinfahren in Polizeiautos, nur fürs Zerschießen von Polizeiautos und Erschießen von Polizisten.
- Polizeiautos haben HP und explodieren, Polizisten haben HP und sterben.
- Zivilisten und ihre Autos sind nicht tötbar/zerstörbar.
- Jedes Bodykit soll über den Rampenwagen fahren können: Hitbox niedriger, Optik bleibt.

## Umgesetzt
- `src/main.js`: `UNITS[*].hp` (Streife 12, Heavy 16, SWAT 22, Army 30, Panzer 48), `damageUnit(p, n, byPlayer)` mit Explosion (fx.blast, Druckwelle auf Verkehr/Spieler/andere Polizei, Crew im 6-m-Umkreis stirbt), +1 Stern bei Zerstörung durch den Spieler. Schuss trifft Polizeiauto → Schaden; Rakete = 12 Schaden; Tanklaster-Explosion beschädigt Polizei. Sterne fürs Polizei-Rammen und für „Unfall mit Polizei im Nacken“ entfernt. `__game.damageUnit`/`__game.fireRay` für Tests.
- Zivilisten: Fußgänger hatten schon keinen Schadenscode, zivile Autos `hp = Infinity` – unverändert, nachgeprüft.
- `src/traffic.js` `collide()`: Kollisionskasten des Autotransporters nur ab der Stelle, wo das Deck mehr als `CARRIER_STEP` (0,3 m) über dem Wagenboden liegt.

## Gemessen (Preview, `window.__game`)
- Streife: 12 Pistolentreffer bis zur Explosion, Sterne 1 → 3 (Beschuss + Zerstörung). Rakete: Streife mit einem Treffer weg.
- Polizist: 2 Treffer, tot. Zivilauto: 60 Treffer mit Schaden 3, nicht zerstört.
- 5 Rammstöße mit 20 m/s gegen die Streife: Sterne bleiben 1.
- Rampenwagen, 15 Anfahrten (Versatz −1,6…1,6 m, Winkel ±0,2 rad), andere Autos ausgeblendet: vorher 6 hängen geblieben, jetzt 0; gerade Anfahrten fahren wie vorher hoch (4,0 m) und springen ab.

## Offen
- Optik: Bei tiefstem Fahrwerk + Time-Attack-Bodykit taucht die Frontlippe am Rampenfuß bis 17 cm in die Rampe ein (Serie 4 cm), an der Schanzenkante bis 25 cm. Die Physik tastet den Boden nur bei ±1,4 m ab; Abhilfe wäre ein Nasen-Abtastpunkt in `src/car.js` (dort lagen fremde, ungespeicherte Änderungen, deshalb nicht angefasst).
- Überfahrene Polizisten zählen als getötet und geben weiter Sterne.

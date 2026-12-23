# 2026-12-23 – Tunnel-Hall

## Gewünscht
Julius: Wenn man durch einen Tunnel fährt, soll der Sound auch danach klingen, also krasser.

## Umgesetzt
- `src/audio.js`: Motor und Effekte laufen über `carBus`; von dort geht `hallSend` in einen Faltungshall (`tunnelIR`: harte Wand-Echos, dann ~3 s Nachhall, fester Zufallswert). Stärke: `HALL_WET` (Hall) und `HALL_DRY` (Direktschall lauter). Pieptöne (`beep`) laufen über `ui` ohne Hall, Musik ebenso.
- `src/neuwelt/spiel.js`: `tunnelAt(x, z, y, heading)` liefert 0 bis 1 (Tunnel 1, Galerie 31 0,6), tastet 14 m vor und hinter dem Auto ab, damit es am Portal weich übergeht.
- Gemessen (Drehzahl steigend, Vollgas): Tunnel +6 dB gegenüber draußen, Galerie +3,5 dB; 1 s nach Tonende noch hörbar. Auf der Straße über dem Tunnel kein Hall.

## Offen
- Nach Gehör noch nicht abgestimmt (nur gemessen): Stärke über `HALL_WET`/`HALL_DRY`.
- Unter Brücken und Highway kein Hall; alte Welt (`?altwelt`) ohne Hall.

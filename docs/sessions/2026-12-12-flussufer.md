# 2026-12-12 – Flussufer: Häuserstreifen weg, breite Uferstraße, graues Ufer

## Gewünscht (Julius, mit Screenshot der Nacht-Flugansicht)
- Häuserreihe direkt am Fluss entfernen, dafür die Straße breiter machen.
- Flussuntergrund nicht grün/braun, sondern grau; außerhalb der Stadt wieder grün/braun.

## Umgesetzt
- `src/neuwelt/layout.js`: Uferstraße Süd (SB) von `street` (Abstand 28) auf `avenue` (Abstand 25). Die Stadtseite der Straße bleibt bei 35,5 m vom Wasser, der Streifen zwischen Böschung und Straße (dort standen kleine Häuser) ist jetzt Straße; zum Wasser hin bleibt wie im Norden ein 4,5 m Uferstreifen. Häuser: 1196 → 1169.
- `src/neuwelt/welt.js` (Gelände-Raster): in der Stadt (`!inFarm`) Böschung und Uferstreifen bis 15 m vom Wasser `B.QUAY`, Flussgrund `B.STONE`; im Feldgebiet wie bisher Gras/Erde und Kies. Gilt auch für den Seitenarm.
- Geprüft in der Flug-Ansicht (oben, schräg, nah, Nacht, Stadtrand Ost), keine Warnungen.
- Gearbeitet im eigenen Worktree `../game-fluss` (Branch `claude/fluss-ufer`), weil im Hauptordner ungespeicherte Arbeit einer anderen Session lag (Tunnellampen, Treppen); die wurde nicht angefasst. Launch-Eintrag `fluss` (Port 5191) in `.claude/launch.json` des Hauptordners ergänzt.

## Offen
- Uferstraße Nord ist unverändert (normale Straße, dort standen keine Häuser zwischen Straße und Fluss). Falls auch die erste Häuserzeile an der Nordseite weg soll: Rückfrage.
- Stadtgrenze ist grob `inFarm` (x > 1185 bzw. Südosten); ggf. weicher Übergang.

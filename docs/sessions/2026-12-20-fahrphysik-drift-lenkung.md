# 2026-12-20 – Fahrphysik: Drift aussteuern, Lenkung bei Tempo, Abtrieb

## Gewünscht (Julius)
- Wenn man nach dem Drift wieder gerade lenkt, soll der Drift aufhören (bisher erst, wenn man vom Gas geht).
- Lenkung bei hohem Tempo leichter, ohne direkt ins Schleudern zu kommen.
- Unterschiede durch Spoiler, Reifen und Leistung.

## Ursachen (im Code gefunden, `src/car.js`)
- Drift-Regler hielt den Winkel bei Lenkung 0 und Vollgas auf ≈0,5 rad (Grundwinkel 0,32 + Gas). Ende nur bei Winkel < 0,1, Gas weg oder Bremse → mit Gas nie.
- Bei Tempo schlug die Lenkung weit über das Haftmaximum der Vorderreifen hinaus (Schräglauf > 0,1 rad) → Reifen rutschen, Auto schiebt, verliert Tempo (0,79–0,84 g).

## Umgesetzt
- Drift: Reinlenken hält den Drift (Winkel 0,2…0,75 je nach Lenkung + Gas). Lenkung gerade/gegen (relativ < 0,15) → Zielwinkel ≈0, Drift endet nach 0,2 s bei Winkel < 0,22 bzw. spätestens nach 0,7 s.
- Lenkhilfe ab 10 m/s: Einschlag wird auf Fahrtrichtung der Vorderachse ± (Haftmaximum × 1,25) begrenzt; unter 20 m/s mehr Spielraum (Stadt). Nimmt nur Einschlag weg, lenkt nie selbst gegen. Drift-Reifen (Heck rutschiger) = etwas weniger Einschlag.
- Abtrieb `dfF`/`dfR` in `computeStats` (N pro (m/s)²): Grund 4 % vorn / 5 % hinten des Gewichts bei 40 m/s, Aero-Teile (Grip−1)×3 dazu. Aero-Teile geben keinen festen Grip mehr (nur noch Verbreiterung).
- ESP fängt stärker ein, je weiter das Heck ausbricht (Faktor 5 + 30 × (β − 0,15)).
- Grip-Balken im Teile-Shop rechnet den Abtrieb bei 144 km/h mit ein.

## Gemessen (`node tools/_simdrift.mjs '<installed-JSON>'`, volle Lenkung 4 s)
| Fall | vorher | nachher |
|---|---|---|
| Serie, 45 m/s | 0,84 g, Tempo fällt auf 33 m/s | 1,08 g, hält 39 m/s |
| Drift-Reifen | Dreher (β bis 0,58) | kein Dreher (β max 0,38) |
| Drift, dann Lenkung 0 + Vollgas | driftet weiter | Ende nach 0,42 s |
| Drift, Lenkung 0,6 halten | hält | hält |

## Offen
- Nicht am Handy gefahren; Gefühl (Schwelle 0,15, Lenkhilfe-Faktor 1,25, Abtriebsmenge) ggf. nachjustieren.
- Autobewertung/Klassen (`measure`) berücksichtigen den Abtrieb nicht; Aero-Teile heben die Bewertung daher nicht mehr.

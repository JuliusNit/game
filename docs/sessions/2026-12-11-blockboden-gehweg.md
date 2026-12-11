# 2026-12-11 – Boden der Häuserblöcke wird Gehweg

**Gewünscht:** Alle Böden auf Blöcken, auf denen aktuell Häuser stehen (außer der Bank), zu Gehsteig machen.

**Umgesetzt:**
- `src/neuwelt/haeuser.js`: merkt sich Blöcke mit mindestens einem Haus (Bankhaus-Block und Bauernhöfe ausgenommen) und liefert `walk` (Zellenfeld); 3 Zellen nach außen erweitert (unter den glatten Straßen-Gehweg), sonst blieb ein Rasenstreifen mit 1-m-Stufen am Rand.
- `src/neuwelt/welt.js`: `setTowers(list, walk)` setzt dort Oberfläche SIDEWALK und hebt das Gelände um 12 cm (3 cm unter der Gehwegfläche); geht auch an die Worker.
- `src/neuwelt/vox.js`: SIDEWALK-Säule wie Beton (Stein darunter, keine Erdschicht).
- Prüfbild: `docs/sessions/bilder/2026-12-11-blockboden-gehweg.jpg` (Blockränder an vier Stellen, Viadukt, Draufsicht).

**Offen:** Rasen unter Viadukten/Bahnbögen zwischen Blöcken bleibt Rasen (gehört zu keinem Häuserblock). An der Außenkante des Straßen-Gehwegs ist eine feine dunkle Fuge sichtbar (3 cm Kante).

# Kompressor-Einlass bei Quermotor nach vorne (2026-12-25)

**Gewünscht:** Sitzt der Motor quer, soll der Lufteinlass des Kompressors nach vorne zeigen.

**Umgesetzt** (Lancia Delta quer vorn, Honda NSX quer in der Mitte):
- Roots 4-71 und 6-71: Hutze um 90° gedreht, Öffnung in Fahrtrichtung. Lader und Riemen bleiben auf der Kurbelwellenachse.
- Schraubenlader: Drosselklappe sitzt seitlich am Gehäuse und zeigt nach vorne. Beim NSX ragt sie nicht durch die Heckscheibe.
- Zentrifugal-Lader: Rohrbogen auf dem Ansaugmund, Öffnung nach vorne.
- Roots 8-71: zwei Vergaser, saugen von oben an, unverändert.
- Technik: `prepareEngine({ vorn })` in `src/partsModel.js` (0 = längs, ±1 = Fahrtrichtung auf der x-Achse des Motors), gesetzt in `src/carModel.js`. Neue Autos mit `quer: true` oder `bay: 'mid'` bekommen es automatisch.

**Geprüft:** Delta und NSX aus vier Winkeln, S14 (Längsmotor) unverändert. Bild: `bilder/2026-12-25-kompressor-quer.jpg`.

**Hinweis zum Prüfen:** Der Vorschau-Server der App kann den Hauptordner statt des Worktrees ausliefern. Dann Vite selbst im Worktree starten.

**Nachtrag Porsche 964 (Heckmotor, längs):** `vorn: 2` dreht die Hutzen um 180° und baut den Zentrifugal-Lader umgedreht ein (höher, mit Halter am Zylinderkopf). Der Schraubenlader saugte schon von vorne an. Bild: `bilder/2026-12-25-kompressor-964.jpg`.

**Offen:** nichts.

# 2026-12-12 – Gewerbehöfe in Asphalt

**Gewünscht (Julius):** Die Gewerbehöfe sollen Asphalt statt Gehwegplatten haben (offener Punkt aus 2026-12-11-lagerhallen-gewerbe.md).

**Ursache:** Seit „Boden der Häuserblöcke ist Gehweg“ wird der Boden der Blöcke um 12 cm angehoben und als Gehweg gefärbt (`welt.js` terrainVox, `walk`). Die Asphaltfläche der Höfe war nur eine glatte Fläche knapp über dem Gelände und lag damit darunter.

**Umgesetzt:**
- `haeuser.js` `pave`: keine extra Fläche mehr, sondern eine Liste der Asphalt-Vielecke mit Höhe; je 1-m-Zelle „ganz drin“ (Höhe) oder „Rand“ (Liste der Vielecke). Geht als `hs.pave` über `setTowers` an die Worker.
- `welt.js` `paveAt`: In Asphaltzellen ist die Geländesäule eben auf Hofhöhe und Belag `B.ASPHALT`; an Randzellen entscheidet Punkt-im-Vieleck je Säule (glatte Kanten, keine 1-m-Treppen).
- Gilt für Gewerbehöfe, Zufahrten und Wohngassen.
- Geprüft: vorne, schräg links/rechts, oben, Hofkante mit Zaun, Wohngasse.

**Offen:** Die kleinen Häuser an der Straße sind weiter hellgrüne Platzhalter.

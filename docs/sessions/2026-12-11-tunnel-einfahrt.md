# 2026-12-11 – Tunnel-Einfahrten sauber

## Gewünscht (Julius)
Tunneleinfahrt (Bild: Galerie 31 Ost) clean machen: keine Wand, durch die man fährt, keine Lücke oben, keine Beule in der Straße. Dazu: die Straße in jedem Tunnel bündig machen wie die Brücken.

## Umgesetzt (`src/neuwelt/welt.js`)
- **Tunnelstraßen im Bodenraster:** `R.flat` gilt jetzt auch für alle Tunnel-/Einschnitt-Stücke (`type -1`); Fahrbahn und Gehweg macht `surface()`, keine Bänder mehr aus `ribbons()`. Gehweg im Tunnel 1,5 m bis zur Wand (`fw` je Rasterpunkt).
- **Zwei Raster-Ebenen:** `R.cov` = überdeckte Stücke (≥ 6 m Überdeckung). `fields(ci, cj, layer)`: Ebene 0 Boden/Brücken/offene Einschnitte, Ebene 1 überdeckte Tunnel. Jeder Rasterpunkt gehört zur Ebene seines nächsten Straßenstücks, eine Rasterzelle Überlappung an der Naht (`Own` markiert eigene Punkte).
- **Zellen mit zwei Höhen** (Tunnel unter einer Straße): `surface()` zeichnet je Höhengruppe getrennt; fehlende Ecken aus der zweiten Höhe (`F2/W2/H2`) oder aus den Nachbarecken fortgesetzt. Vorher entstanden schräge Flächen = Wände quer im Tunnel.
- **Gelände über Tunneln bleibt** (`keep` bis 3 m neben die Wand): das Straßenraster senkt es nur, wenn die Straße nicht > 1 m tiefer liegt. Randschürzen (`edgeDown`) hängen nicht mehr in Tunnel/Galerie hinein (das war die Wand in der Einfahrt 31 Ost).
- **Bauwerke:** Säulen nehmen das nach echtem Abstand nächste Straßenstück (in Kurven lag sonst Galeriewand auf der Fahrbahn). Fahrraum überdeckter Stücke wird zum Schluss noch einmal freigeräumt (`lateTun`; vorher ragte der Bogen von Boulevard 5 bis 1,5 m über die Fahrbahn der Galerie 31). Portal-Stirnwand: Unterkante folgt der höchsten Fahrbahn darunter.
- Geprüft (Strahltests in der Flug-Ansicht): von oben, seitlich, nach vorn und nach oben – 0 Hindernisse/Stufen im Fahrraum von Tunnel 16 und Galerie 31, keine Lücke über den Portalen von Tunnel 16. Bilder aller vier Einfahrten.

## Offen
- Galerie 31 Ost: Portal-Stirnwand ragt auf der offenen Galerieseite seitlich über das tiefe Gelände hinaus (gewollt als Blende, ggf. kürzen).
- Ende der Galerie 31 (x ≈ 505): Straße mündet breiter, dort Asphalt statt Gehweg (Kreuzungsbereich, kein Tunnelthema).
- Arbeit lief im Worktree `../game-tunnel` (Branch `claude/tunnel-einfahrt`), weil parallel eine andere Session in `game` an `welt.js` arbeitete.

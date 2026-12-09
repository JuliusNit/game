# 2026-12-09 – Radlauf in Serienform, Motoren gleich hoch, Fahrwerk bewegt nur Räder

## Gewünscht (Julius, mit Screenshot S14 + Kits)
- Rundung der Serienkarosserie über dem Radkasten behalten; beim Tieferlegen soll ein Teil des Rades einfach darunter verschwinden.
- Motoren alle gleich hoch, manche wurden niedriger eingesetzt.
- Beim Verstellen des Fahrwerks sollen sich nur die Räder bewegen, nicht Motorteile.

## Ursachen
- Radlauf wurde für das tiefste Fahrwerk (`rideBase`) ausgeschnitten: das Loch reichte fast bis zur Kotflügel-Oberkante.
- Motor: Einbauhöhe = Haubenpassung, aber nach unten begrenzt durch `MIN_CLEAR - rideH` (aktuelle Fahrwerkshöhe) → Motor wanderte mit dem Fahrwerk und wurde beim Tieferlegen oben abgeschnitten; jeder Motor saß anders hoch. Unterboden-Teile (`ugY`) hingen ebenfalls an `rideH`.
- Federbeine (Abschnitt G) wurden bis über die Haubenlinie gezeichnet und überschrieben die Haut → graue Klötze auf der Haube, beim Tieferlegen schwarze Löcher.

## Umgesetzt
- `src/tuning.js`: neue Werte `rideStock` (Serienhöhe), `stockEngine`, `swapIds`.
- `src/carModel.js`:
  - `ycS`/`archDS`/`inArch`: Außenhaut (äußerste 2 Voxel) nur im Serien-Radlauf ausgeschnitten, dahinter Platz für den ganzen Federweg. Radlauf-Zierring, Kotflügel-Verbreiterungen und Overfender nutzen die Serienlage.
  - Motor: feste Einbauhöhe je Auto (`ENG_MOUNT`-Cache) = Platz unter der Haube für den höchsten einbaubaren Motor (Serie + Swaps), max. 0,2. Unterkante wird bei `MIN_CLEAR - rideBase` abgeschnitten (Ölwanne, von oben unsichtbar). Radweg-Abstand über den ganzen Federweg.
  - `ugY` an `rideRef` statt `rideH`.
  - Federbeine nur in leere Zellen unter `topAt - 3r`.

## Geprüft
- Motorhöhe: 11 Autos × Motoren × Serien-/tiefstes Fahrwerk → gleiche `ey`, kein Abschneiden oben.
- Reifen ganz tief: Karosserie-Oberfläche über jedem Rad ≥ 5,3 cm über Reifenoberkante (Raycast), kein Durchstechen.
- Regel 7: ≥ 3,2 cm, auch mit offener Haube (Motor).
- Keine schwebenden Voxel. Bilder: `bilder/2026-12-09-radlauf-tief.jpg`, `bilder/2026-12-09-motor-gleich-hoch.jpg`.

## Offen
- Bei flachen Autos (MX-5, RX-7) sitzen die Serienmotoren tiefer als vorher, weil die Höhe zum größten Swap passen muss.

## Nachtrag: Kotflügel rund (Julius: „nicht eckig, sondern rund, wie ein normales Auto“)
- Ursache: Die Mindestbreite über dem Rad (`tOut`, Reifen seitlich abdecken) wurde nach der Schulter-Rundung gesetzt und hob sie über dem Rad wieder auf → Ecke.
- Fix: Mindestbreite vor der Rundung; Autos ohne `round` bekommen statt der 45°-Fase eine runde Schulter mit 14 cm Radius, bezogen auf die echte Oberkante `topX`.
- Geprüft: Reifen ganz tief überall abgedeckt (Raycast ≥ 1,3 cm Karosserie über Reifenoberkante), Regel 7 ≥ 3,2 cm, keine schwebenden Voxel. Bild: `bilder/2026-12-09-kotfluegel-rund.jpg`.

## Nachtrag 2: Reifen glitcht durch, Radlauf bei Serie zu eng
- Ursache: Reifen tauchte beim Tieferlegen unter die Außenhaut. Beim Fahren addierten sich Wanken (2,5 cm) und Nicken (2,5 cm), dazu Lenkeinschlag und die halbe Voxel-Zelle: Reifen stieß durch Kotflügel/Haube.
- Fix: `src/car.js` begrenzt Wanken + Nicken zusammen auf 2,5 cm. `src/carModel.js`: Eintauchen zurückgenommen; Radlauf = Vereinigung aus tiefstem Fahrwerk (`AIR` 6 cm, vorn 3,5 cm mehr fürs Lenken) und Serienhöhe mit 6 cm Luft (`archEdge`); Kotflügel-Mindesthöhe `need` eine Lage höher; Kit-Schweller enden weiter vom Rad.
- Prüfskript (Browser, carview): Reifen-Eckpunkte (äußere Hälfte) gegen das Voxelgitter, für Wanken/Nicken-Kombinationen bis 2,5 cm und Lenkeinschlag ±0,7 – 0 Treffer bei 11 Autos × Kits 0–6 × Serie/ganz tief. Regel 7 ≥ 3,2 cm, keine schwebenden Voxel. Bild: `bilder/2026-12-09-radlauf-luft.jpg`.

## Nachtrag 3: Radlauf bei Serie wieder eng, Reifen darf unter den Kotflügel
- Julius: Seitenabstand bei Serie zu groß, oben zu viel weggenommen; Reifen darf unter der Karosserie verschwinden, nur nicht durchschauen.
- Radlauf-Öffnung = Serienhöhe + 3 cm (`AIRS`); innen von der Reifen-Außenkante (`faceX`) ist das Radhaus bis zum tiefsten Fahrwerk + Wanken frei (`AIR` 4 cm). Kotflügel-Mindesthöhe `need` berücksichtigt die runde Schulter (`b.round`).
- `steerVis` (Rückgabe von `buildCarModel`): größter Lenkeinschlag, bei dem die echten Reifen-Voxel bei allen Neigungen (Wanken+Nicken ≤ 2,5 cm) nicht nach außen/oben durch die Haut stoßen. `car.js` und die Garage-Ansichten in `main.js` begrenzen den sichtbaren Einschlag darauf. Kostet beim tiefsten Fahrwerk ca. 45 ms Bauzeit.
- Prüfung (Browser, Messskript): 0 sichtbare Durchstöße bei 11 Autos × Kits 0–6 × Serie/ganz tief; Regel 7 ≥ 3,2 cm; keine schwebenden Voxel. Bild: `bilder/2026-12-09-radlauf-serie-eng.jpg`.
- Offen: Ganz tiefe Supra/Mustang/E24 lenken sichtbar nur wenig ein (0,05–0,25 rad); mehr ginge nur mit breiteren Kotflügeln.

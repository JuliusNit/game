# 2026-12-17 – Fabrikblock an Allee 16 aufgeräumt

## Gewünscht
Julius (Screenshot vom Fabrikgelände, wo Allee 16 schräg aus dem Tunnel kommt und in Allee 10 abknickt): „das aufräumen, die Straßen keine Knicke mehr, wo keine Straße ist, sondern clean, der Zaun direkt an der Straße, möglichst viel Platz nutzen“. Zweites Bild mit grüner Linie: „links mittlere Wohngebäude, rechts bitte das Gewerbegebiet bis zur Straße“. Die gelbe Linie war nur eine Markierung, die Straße bleibt (Rückfrage).

## Umgesetzt
- `src/neuwelt/layout.js`: `ZONEN` (Rechtecke mit fester Zone) und `zoneAt(x, z)`. Grenze bei x 802 (grüne Linie): `mid` x 720–802, `gewStr` x 802–893, beide z 330–455 (Ränder liegen auf den Straßenmitten).
- `src/neuwelt/haeuser.js`:
  - Baublöcke wachsen nicht über eine Zonengrenze hinweg, sodass der Block dort geteilt wird.
  - `gewStr`: Hof reicht bis 0,3 m an den Gehweg, es gibt keinen Häuserstreifen und immer einen Zaun. Die Hofkontur ist stärker vereinfacht (gerade Kanten, keine Treppen am Tunnelportal). Bauten stehen bis 2 m an den Zaun. Ein dritter Durchgang füllt Reste mit kleinen Hallen und Werken (6 m Gassen). Auch schmale Höfe ab 150 m² werden asphaltiert und eingezäunt, statt Rasen zu bleiben. Der Rand zwischen Zaun und Gehweg ist befestigt.
  - `mid`: An der Zonengrenze zählt die Blockkante wie eine Straße, deshalb schließt eine Häuserzeile den Block. Die Fronten dort stehen 0,7 m weiter innen, weil die Kontur sonst im Nachbarblock liegt.
- Geprüft in `tools/neuwelt.html` mit `shots()`: von oben, aus Julius' Blickwinkel, schräg von SW, NW und NO. 0 Warnungen.

## Offen
- Der 11 m schmale Streifen westlich von Allee 10 ist nur eingezäunter Asphalt, weil keine Halle hineinpasst.
- Am Tunnelportal steht im Mittelhaus-Block weiter ein dreieckiges Keilhaus (Flatiron).
- Weitere Blöcke lassen sich mit `ZONEN` genauso festlegen.

## Nachtrag: Straßen-Knicke
- Julius: Rasenkeil an der Einmündung von Allee 16 in Allee 10, „bei anderen Stellen auch so“, aber ohne Beulen an Straßenmündungen.
- Ursache: `fields()` schneidet jedes offene Straßenende flach ab, deshalb bleibt außen im Knick ein Keil frei.
- Fix: Knick-Stöße erkennen (`R.jA`/`R.jB` in `buildRoads`: genau zwei Straßenenden, keine dritte Straße in der Nähe, kein Kreisel). Dort runde Kappe und harte Vereinigung (`Cap`), sonst beult die Rundung RF aus. Einmündungen bleiben unverändert.
- Geprüft: Renders 16/10, HO/HN, N64/N640, 21/22, 6s/S1045, KS/20. Die Naht KS/20 wurde nachgemessen (U am Stoßpunkt wie daneben). 0 Warnungen.
- Offen: Testlink noch nicht neu veröffentlicht (Nutzungslimit); kein Endbild nach dem letzten Fix.

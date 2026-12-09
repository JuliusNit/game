# 2026-12-09 – Drag-Rennen

## Gewünscht (Julius, 2026-12-08)
Am Drag Course chillen Tuner mit getunten Autos, hören Musik aus Musikboxen. Man fragt nach einem Rennen, es lädt, dann gibt es die Ampel in der Mitte und man fährt gegen NPCs um einen Wettbetrag.

## Umgesetzt
- `src/dragrace.js` (neu): Tuner-Treff (5 zufällig getunte Autos mit Besitzern, 4 Zuschauer, Bass-Beat 124 BPM aus der Halle), Angebot im lila Kreis (3 Gegner-Stufen mit Wette 500/2.500/8.000 €, Bestzeit per Physik vorausberechnet, eigene Zeit daneben, Knöpfe gesperrt ohne genug Bargeld), Ladebildschirm, Start an der Linie, Startampel mit echten Lichtern auf dem Modell (Vorstufe, Stufe, 3× Gelb im 0,5-s-Takt nach zufälliger Wartezeit, Grün; Rot bei Frühstart), Gegner-KI (Reaktion je Stufe, Vollgas, Spur halten), Zeitmessung bis zur Ziellinie, Auswertung (Zeit, Reaktion, Endtempo), Geld und Ruf.
- `main.js`: Marker „drag“ mit Zielflaggen-Symbol, Eingabe-Hook (Auto steht bis Grün), Spiel hält bei Dialogen an, „Aussteigen“ im Rennen ausgeblendet.
- `style.css`: Pixel-Dialoge für Angebot, Ladebildschirm, Rennanzeige.
- Fehler beim Testen gefunden und behoben: Halten mit Handbremse löste den Drift aus (jetzt Geschwindigkeit auf 0), „LOS!“ war sofort überschrieben.
- Geprüft: Sieg (MX-5 gegen MX-5 „Locker“ 10,72 s zu 10,87 s), Niederlage gegen „Ernst“, Frühstart; Tuner-Treff und Ampel im Bild; keine Konsolenfehler.

## Offen
- Nitro-Knopf im Rennen, Rückfahrt ins Fahrerlager per Knopf, mehr Tuner-Abwechslung (wechseln nach Siegen).
- Die Musik am Treff ist nur ein synthetischer Beat; echte Stücke (Liquid-DnB/Nu-Metal) siehe Musik-Wunsch.
- Weitere Gameplay-Teile: Baustellen-Aufträge mit Baumarkt, Menschen in Verkehrsautos, Drift-Flaggen (lila), Straßenrennen (grün).

## Nachtrag: Strecke wie im Vorbild (Julius' Bild)
- Startampel neu in 16 Voxel/m (src/dragprops.js, TREE_LAMPS): Linsen rund mit Blende, Schilder PRE STAGE/STAGE lesbar von vorn, Lampen zu den Fahrern. Leuchtende Linsen in dragrace.js liegen exakt auf den Modell-Linsen.
- Seiten: Reifenwände (3 Stapel à 5 Reifen pro 2 m) mit unsichtbarer Kollision, rot-weiße Randstreifen.
- Mitte: ab 8 m hinter der Startlinie Leitplanke, ab 20 m Betonschutzwand bis vor die Reifen am Ende (unsichtbare Kollision darunter).
- Tribünen ohne Dach.
- Streckenlänge: 201 m vom Start bis zum Ziel (1/8 Meile), danach 63 m Auslauf bis zu den Reifen; die ganze Bahn ist 306 m lang.
- Geprüft: vorne, schräg, Seite, hinten, oben; Ampel bei Gelb und Grün; keine Konsolenfehler.

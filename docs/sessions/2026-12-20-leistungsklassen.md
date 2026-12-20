# 2026-12-20 – Leistungsklassen D bis S+

**Wunsch (Julius):** Autos je nach Leistung in Klassen D, C, B, A, S, S+ einstufen; Rennen nur gegen andere aus derselben Klasse.

**Umgesetzt**
- `src/klassen.js`: `perfIndex` (offener Index aus perf.js `measure`: PS, Spitze, 0–100, Gewicht), `classOf`, `CLASSES` (Grenzen D <50, C 50, B 65, A 80, S 95, S+ ab 115; Geldfaktor k je Klasse), `classBadge`, `buildInClass(ci, stufe)`: wählt ein Auto, das die Klasse erreichen kann, sucht per Halbierung den Teile-Anteil für einen Zielwert in der Klasse (Locker eher unten, Profi eher oben), misst nach. ~45 ms je Gegner.
- Serie: F-150, MX-5, 190E = D; 635, Mustang, Silvia = C; RX-7, 911, NSX, R34, Supra = B. Voll getunt: S bis S+.
- Straßenrennen (`streetrace.js`): alle Gegner-Gruppen in der Klasse des Spielers, neu gewürfelt, wenn sich die Klasse ändert; Szene-Autos nur als Profis, wenn alle in derselben Klasse; Einsatz/Preisgeld × Klassenfaktor; Klasse im Dialog.
- Drag (`dragrace.js`): Straßen-Drag-Gegner in Spielerklasse; Fahrerlager am alten Drag Club baut seine Autos um, wenn die Klasse nicht passt; Wette × Klassenfaktor.
- Anzeige der Klasse im Autohaus, beim Autokauf und im Tuning-Bildschirm (`main.js`).
- Geprüft im Browser: MX-5 Serie → nur D-Gegner; S+-NSX → nur S+-Gegner; B → Drag-Gegner alle B.

**Offen**
- Klasse D hat wenig Auswahl (F-150, MX-5, 190E in Serie).
- Gegner-Bau beim ersten Öffnen ~0,6 s (Messung aller Autos), danach ~0,4 s je Rennen-Dialog.
- Klasse noch nicht im HUD/auf dem Kartenschild.

## Nachtrag: Abzeichen (Julius)
- Wunsch: Klasse wie im Vorbild (Buchstabe + Zahl), im Garagen-Info-Fenster rechts oben neben dem Namen, mehr Abstand oben, auch bei der Autoauswahl in der Garage; Farben, S schwarz, S+ orange mit schwarz.
- Umgesetzt: `classBadge(ci, zahl)`/`perfBadge(stats)` in klassen.js, Kopfzeile `.k-hd` (Name links, Abzeichen rechts), Liste „Deine Autos“ mit Abzeichen je Auto (`ownStats`: Werte mit den Teilen dieses Autos). Zahlenfeld hellgrau, damit S-Schwarz absticht.
- Geprüft im Browser: V12-Swap im MX-5 zeigt S+ 1428 rechts oben, Autoliste zeigt je Auto Klasse und Zahl.

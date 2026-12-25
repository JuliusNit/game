// Tuning-Teile, Garagen-Einrichtung, Spielstand (localStorage)

import { ENGINES, CARS, CAL, carById, redline, peakPS } from './cars.js';
import { altZuNeu, fehltIn, itemById } from './garagenKatalog.js';
import { IMMO } from './immobilien.js';
export { CARS, carById, ENGINES };

// Teile. Leistungsteile wirken je nach Auto unterschiedlich, der Preis ist fest (PREISE, unten). group = Reiter im Tuning-Shop. Maße der Optikteile nach echten
// Vorbildern (Nitro-Flaschen 5/10/15 lb, Roots-Lader 4-71/6-71/8-71, Overfender 3–11 cm).
export const GROUPS = [['motor', 'Motor'], ['fahrwerk', 'Fahrwerk'], ['karosserie', 'Karosserie'], ['licht', 'Licht']];
export const PARTS = {
  engine: {
    name: 'Motorteile & Chip', group: 'motor', items: [
      { name: 'Serienteile', price: 0, tool: 1, stage: 0, desc: 'Motor ohne Tuning.' },
      { name: 'Stage 1: Chip-Tuning', price: 0, tool: 1, stage: 1, tq: 1.06, rpm: 150, desc: 'Steuergerät neu abgestimmt: mehr Zündung, mehr Drehzahl.' },
      { name: 'Stage 2: Nockenwellen + Fächerkrümmer', price: 0, tool: 2, stage: 2, tq: 1.13, rpm: 450, desc: 'Scharfe Nockenwellen, Edelstahl-Fächerkrümmer, polierte Ventildeckel.' },
      { name: 'Stage 3: Kopf bearbeitet + große Ventile', price: 0, tool: 2, stage: 3, tq: 1.2, rpm: 750, desc: 'Kanäle poliert, größere Ventile, verstärkte Ventilfedern.' },
      { name: 'Stage 4: Schmiedekolben + H-Schaft-Pleuel', price: 0, tool: 3, stage: 4, tq: 1.3, rpm: 1100, desc: 'Komplett geschmiedeter Rennmotor. Dreht sehr hoch, verträgt viel Ladedruck.' },
    ],
  },
  // Neuer Motor (eigener Platz, Julius 2026-12-24): fester Preis ab 30.000 €, Motorteile und Chip (engine) kommen obendrauf
  swap: {
    name: 'Neuer Motor', group: 'motor', items: [
      { name: 'Serienmotor', price: 0, tool: 1, desc: 'Der Originalmotor des Autos.' },
      { name: 'Toyota 2JZ-GTE', price: 45000, tool: 3, swap: 'jz2', desc: '3.0 R6 Biturbo aus der Supra. Hält fast alles aus.' },
      { name: 'Nissan RB26DETT', price: 35000, ord: 0.7, tool: 3, swap: 'rb26', desc: '2.6 R6 Biturbo aus dem GT-R, rote Ventildeckel.' },
      { name: 'GM LS3 V8', price: 30000, ord: 0.5, tool: 3, swap: 'ls3', desc: '6.2 V8 aus der Corvette. Drehmoment-Hammer.' },
      { name: 'Audi 5.2 V10', price: 80000, tool: 3, swap: 'v10', desc: '5.2 V10-Sauger aus R8 und Gallardo. Kreischt bis 8000.' },
      { name: 'BMW S70/2 V12', price: 150000, tool: 3, swap: 'v12', desc: '6.1 V12 aus dem McLaren F1, Goldfolie im Motorraum.' },
    ],
  },
  intake: {
    name: 'Luftfilter', group: 'motor', items: [
      { name: 'Serien-Luftkasten', price: 0, tool: 1, intake: 'box', tq: 1.0, desc: 'Geschlossener Kasten mit Papierfilter.' },
      { name: 'Sport-Tauschfilter', price: 0, tool: 1, intake: 'panel', tq: 1.01, desc: 'Baumwollfilter im Serienkasten. Roter Rand, etwas mehr Luft.' },
      { name: 'Offener Pilzfilter', price: 0, tool: 1, intake: 'cone', tq: 1.025, rpm: 100, desc: 'Roter Konusfilter direkt am Ansaugrohr. Faucht beim Gasgeben.' },
      { name: 'Kaltluft-Ansaugung', price: 0, tool: 2, intake: 'cold', tq: 1.04, rpm: 150, desc: 'Blaues Rohr bis in die Stoßstange: kalte Luft von vorn, Filter sitzt hinterm Scheinwerfer.' },
      { name: 'Ansaugtrompeten (Einzeldrosseln)', price: 0, tool: 3, intake: 'itb', tq: 1.06, rpm: 400, desc: 'Eine Chrom-Trompete pro Zylinder, keine Box. Klingt wie ein Rennwagen.' },
    ],
  },
  // Aufladung: Turbo ODER Kompressor (beides zusammen geht nicht, beide drücken Luft in denselben Ansaugtrakt)
  turbo: {
    name: 'Aufladung', group: 'motor', items: [
      { name: 'Serie', price: 0, tool: 1, boost: 0, lag: 0, desc: 'Wie ab Werk (Saugmotor oder Serien-Turbo).' },
      { name: 'Kleiner Turbo (T25)', price: 0, tool: 2, boost: 0.2, lag: 0.35, turbo: 't25', desc: 'Spricht sofort an. Mit Ladeluftkühler hinter der Stoßstange.' },
      { name: 'Mittlerer Turbo (T28, Kugellager)', price: 0, tool: 2, boost: 0.34, lag: 0.6, turbo: 't28', desc: 'Kugelgelagert, Blow-off-Ventil, großer Ladeluftkühler.' },
      { name: 'Großer Turbo (T35)', price: 0, tool: 3, boost: 0.52, lag: 1.05, turbo: 't35', desc: 'Turboloch, dann Tritt ins Kreuz. Externes Wastegate.' },
      { name: 'Riesen-Turbo (T42) durch die Haube', price: 0, tool: 3, boost: 0.78, lag: 1.6, turbo: 't42', desc: 'So groß, dass er durch ein Loch in der Haube schaut. Langes Loch, dann brutal.' },
      { name: 'Biturbo-Kit (2× T28)', price: 0, tool: 3, boost: 0.5, lag: 0.7, turbo: 'twin', desc: 'Zwei mittlere Lader nebeneinander: viel Druck, wenig Loch.' },
      { name: 'Kompressor: Zentrifugal-Lader', price: 0, tool: 2, boost: 0, lag: 0, cboost: 0.24, ckind: 'centri', comp: 'centri', desc: 'Riemengetrieben, sieht aus wie ein Turbo. Druck steigt mit der Drehzahl, pfeift hell.' },
      { name: 'Kompressor: Schraubenlader (Twin-Screw)', price: 0, tool: 2, boost: 0, lag: 0, cboost: 0.3, ckind: 'pd', comp: 'screw', desc: 'Sitzt flach auf dem Motor. Sofort Druck ab Standgas.' },
      { name: 'Kompressor: Roots 4-71 mit Hutze', price: 0, tool: 3, boost: 0, lag: 0, cboost: 0.34, ckind: 'pd', comp: 'r471', desc: 'Kleiner Roots-Lader (Rotoren 30 cm), schaut mit Hutze aus der Haube.' },
      { name: 'Kompressor: Roots 6-71 mit Hutze', price: 0, tool: 3, boost: 0, lag: 0, cboost: 0.46, ckind: 'pd', comp: 'r671', desc: 'Klassischer Blower (Rotoren 38 cm), große Ansaughutze über der Haube.' },
      { name: 'Kompressor: Roots 8-71 mit Doppelvergaser', price: 0, tool: 3, boost: 0, lag: 0, cboost: 0.6, ckind: 'pd', comp: 'r871', desc: 'Rotoren 41 cm, zwei Vergaser und Bugcatcher-Hutze. Der Motor wackelt im Stand.' },
    ],
  },
  nitro: {
    name: 'Nitro', group: 'motor', items: [
      { name: 'Kein Nitro', price: 0, tool: 1, shot: 0, cap: 0, desc: 'Keine Lachgasanlage.' },
      { name: '5-lb-Flasche (Kofferraum)', price: 1800, tool: 1, shot: 0.25, cap: 6, bottles: [[5, 1]], desc: 'Kleine Flasche (13 × 42 cm). 6 s Nitro, füllt sich langsam wieder auf. Taste N.' },
      { name: '10-lb-Flasche', price: 3200, tool: 2, shot: 0.35, cap: 9, bottles: [[10, 1]], desc: 'Standardflasche (18 × 53 cm) mit Halteschellen. 9 s Nitro.' },
      { name: '15-lb-Flasche + Heizmanschette', price: 5200, tool: 2, shot: 0.45, cap: 12, bottles: [[15, 1]], heater: true, desc: 'Große Flasche (18 × 68 cm), Heizmanschette hält den Druck. 12 s Nitro.' },
      { name: 'Doppelflasche 2 × 10 lb', price: 7500, tool: 3, shot: 0.5, cap: 16, bottles: [[10, 2]], desc: 'Zwei Flaschen nebeneinander, Verteilerblock. 16 s Nitro.' },
      { name: 'Rennanlage 2 × 15 lb + Spülventil', price: 11000, tool: 3, shot: 0.62, cap: 20, bottles: [[15, 2]], heater: true, purge: true, desc: 'Zwei große Flaschen, Spülventil bläst eine weiße Wolke vorn raus. 20 s Nitro.' },
    ],
  },
  exhaust: {
    name: 'Auspuff', group: 'motor', items: [
      { name: 'Serienauspuff', price: 0, tool: 1, tq: 1.0, loud: 1.0, kg: 0, desc: 'Leise und brav.' },
      { name: 'Sport-Doppelrohr', price: 0, tool: 1, tq: 1.02, loud: 1.25, kg: -4, pipe: 'dual', desc: 'Links und rechts je ein Chrom-Endrohr.' },
      { name: 'Vierrohr-Anlage', price: 0, tool: 1, tq: 1.03, loud: 1.35, kg: -6, pipe: 'quad', desc: 'Vier Endrohre, je zwei pro Seite.' },
      { name: 'Titan-Kanone', price: 0, tool: 2, tq: 1.05, loud: 1.5, kg: -12, pipe: 'cannon', desc: 'Ein dickes Endrohr (15 cm), ragt 15 cm raus, blau-gold angelaufen.' },
      { name: 'Mittelauspuff', price: 0, tool: 2, tq: 1.04, loud: 1.45, kg: -9, pipe: 'center', desc: 'Zwei Rohre mittig unter dem Nummernschild, wie bei Rennwagen.' },
      { name: 'Straight Pipe (Seitenausgang)', price: 0, tool: 3, tq: 1.06, loud: 1.8, kg: -15, pipe: 'side', desc: 'Kein Topf, Rohr kommt vor dem Hinterrad raus. Extrem laut.' },
      { name: 'Hochrohre mittel', price: 0, tool: 3, tq: 1.05, loud: 1.7, kg: -8, pipe: 'stack', ord: 6.4, stackH: 0.12, desc: 'Zwei dünne Rohre (Ø 6 cm) steigen hinter der Stoßstange schräg hoch, 12 cm übers Heck.' },
      { name: 'Zoomies aus der Haube', price: 0, tool: 3, tq: 1.07, loud: 2.0, kg: -16, pipe: 'zoomies', ord: 6.1, desc: 'Kurze Rohre direkt vom Krümmer schräg nach oben durch die Haube. Flammen inklusive.' },
      { name: 'Hochrohre kurz', price: 0, tool: 2, tq: 1.04, loud: 1.6, kg: -6, pipe: 'stack', ord: 6.3, stackH: -0.13, desc: 'Zwei dünne Rohre (Ø 6 cm), schräg hinter der Stoßstange, enden kurz unter der Kofferraumkante.' },
      { name: 'Hochrohre lang', price: 0, tool: 3, tq: 1.05, loud: 1.75, kg: -9, pipe: 'stack', ord: 6.5, stackH: 0.3, desc: 'Zwei dünne Rohre (Ø 6 cm), schräg, ragen 30 cm übers Heck.' },
      { name: 'Hochrohre extralang', price: 0, tool: 3, tq: 1.05, loud: 1.8, kg: -10, pipe: 'stack', ord: 6.6, stackH: 0.5, desc: 'Zwei dünne Rohre (Ø 6 cm), schräg, ragen 50 cm übers Heck wie bei Rat-Rods.' },
      { name: 'Heckrohre waagerecht', price: 0, tool: 2, tq: 1.04, loud: 1.55, kg: -5, pipe: 'stack', ord: 6.2, stackFlat: true, desc: 'Zwei dünne Rohre (Ø 6 cm) schauen unter der Stoßstange gerade 14 cm nach hinten raus.' },
    ],
  },
  gearbox: {
    name: 'Getriebe', group: 'motor', items: [
      { name: 'Seriengetriebe', price: 0, tool: 1, final: 1.0, shift: 0.32, desc: 'Wie ab Werk.' },
      { name: 'Sportkupplung + kürzere Achse', price: 900, tool: 1, final: 1.06, shift: 0.26, desc: 'Greift härter, zieht etwas besser.' },
      { name: 'Kurze Übersetzung + Sperre', price: 1500, tool: 1, final: 1.12, shift: 0.22, lsd: 1, desc: 'Zieht besser durch, Sperrdifferenzial hilft beim Driften.' },
      { name: 'Close-Ratio 6-Gang', price: 3200, tool: 2, n: 6, final: 1.08, shift: 0.16, lsd: 1, desc: 'Eng gestufte Gänge, Drehzahl fällt beim Schalten kaum.' },
      { name: '6-Gang Sequenziell', price: 5000, tool: 2, n: 6, final: 1.05, shift: 0.07, lsd: 1, desc: 'Blitzschnelle Gangwechsel.' },
      { name: 'Dog-Box + Renn-Sperre', price: 8500, tool: 3, n: 6, final: 1.1, shift: 0.04, lsd: 2, desc: 'Klauengetriebe ohne Synchronringe, 2-Wege-Sperre. Für Profis.' },
    ],
  },
  suspension: {
    name: 'Federung', group: 'fahrwerk', items: [
      { name: 'Serienfahrwerk', price: 0, tool: 1, height: 0, roll: 1.0, grip: 1.0, spring: 0x6e7378, desc: 'Weich, viel Wanken. Graue Federn.' },
      { name: 'Tieferlegungsfedern −30 mm', price: 450, tool: 1, height: -0.03, roll: 0.85, grip: 1.0, spring: 0xf1c40f, desc: 'Gelbe Federn, Seriendämpfer. Etwas tiefer.' },
      { name: 'Sportfedern −50 mm', price: 650, tool: 1, height: -0.05, roll: 0.72, grip: 1.02, spring: 0xd32f2f, desc: 'Rote Federn, deutlich tiefer und straffer.' },
      { name: 'Sportfahrwerk (Federn + Dämpfer)', price: 1200, tool: 1, height: -0.045, roll: 0.55, grip: 1.05, spring: 0x1e6bff, desc: 'Blaue Federn mit passenden Dämpfern.' },
      { name: 'Gewindefahrwerk Street', price: 2400, tool: 2, height: -0.05, adj: [-0.02, -0.07], stiff: true, roll: 0.4, grip: 1.08, spring: 0x8e44ad, desc: 'Lila Federn. Höhe und Härte per Regler in der Garage.' },
      { name: 'Gewindefahrwerk Pro', price: 4200, tool: 3, height: -0.07, adj: [0, -0.09], stiff: true, roll: 0.28, grip: 1.1, spring: 0xd4af37, desc: 'Goldene Federn, Dämpfer 32-fach verstellbar. Größter Regelbereich.' },
      { name: 'Luftfahrwerk', price: 5000, tool: 3, height: -0.06, adj: [0.03, -0.09], roll: 0.7, grip: 1.03, air: true, desc: 'Schwarze Luftbälge statt Federn. Höhe per Regler – bis ganz auf den Boden.' },
    ],
  },
  arms: {
    name: 'Achse & Lenkung', group: 'fahrwerk', items: [
      { name: 'Serienachse', price: 0, tool: 1, lock: 1.0, desc: 'Nichts verstellbar.' },
      { name: 'Einstellbare Sturzstreben', price: 700, tool: 1, lock: 1.0, camber: true, desc: 'Radsturz vorn und hinten per Regler (0° bis −6°).' },
      { name: 'Spurplatten + Sturzstreben', price: 1100, tool: 1, lock: 1.0, camber: true, track: true, desc: 'Räder bis 100 mm weiter raus, Sturz verstellbar.' },
      { name: 'Drift-Lenkwinkel-Kit', price: 2600, tool: 2, lock: 1.35, camber: true, track: true, desc: 'Viel mehr Lenkeinschlag für große Driftwinkel. Sturz + Spur verstellbar.' },
      { name: 'Pro-Drift-Achse', price: 5200, tool: 3, lock: 1.55, camber: true, track: true, wb: true, desc: 'Maximaler Einschlag, alles verstellbar – auch der Radstand (±6 cm).' },
      { name: 'Rennachse (Doppelquerlenker)', price: 10000, tool: 3, lock: 1.0, camber: true, track: true, race: 1, desc: 'Für schnelle Kurven: Je schneller du fährst, desto mehr Seitenhalt, das Heck bleibt ruhig statt auszubrechen. Sturz + Spur verstellbar. Nichts zum Driften.' },
    ],
  },
  tires: {
    name: 'Reifen', group: 'fahrwerk', items: [
      { name: 'Serienreifen', price: 0, tool: 1, front: 0.95, rear: 0.95, look: 'serie', desc: 'Ausgewogen. Grobes Profil, grauer Ring an der Flanke.' },
      { name: 'Sportreifen', price: 800, tool: 1, front: 1.12, rear: 1.12, look: 'sport', desc: 'Mehr Grip überall. Feines Pfeilprofil, weiße Flankenschrift.' },
      { name: 'Drift-Reifen', price: 900, tool: 1, front: 1.12, rear: 0.86, look: 'drift', desc: 'Vorne Grip, hinten rutschig. Komplett schwarz, glatt, abgerundete Schultern.' },
      { name: 'Semislicks', price: 4000, tool: 3, front: 1.3, rear: 1.28, look: 'semi', desc: 'Kleben am Asphalt. Fast glatt, zwei Rillen, farbige Flankenschrift. Farbe wählbar unter „Reifenfarbe“.' },
    ],
  },
  brakes: {
    // Sattel steht still (hängt am Achsschenkel), die Scheibe dreht mit. Größere Anlage = mehr Bremskraft.
    name: 'Bremsen', group: 'fahrwerk', items: [
      { name: 'Serienbremse', price: 0, tool: 1, kind: 0, brake: 1.0, color: 0x5e6266, desc: 'Kleiner 1-Kolben-Schwimmsattel, unlackiert.' },
      { name: 'Sportbremse (4 Kolben)', price: 900, tool: 1, kind: 1, brake: 1.08, color: 0xd32f2f, desc: 'Festsattel mit vier Kolben, größere Scheibe. Ab Werk rot.' },
      { name: 'Rennbremse (6 Kolben)', price: 2400, tool: 2, kind: 2, brake: 1.16, color: 0xf2c014, desc: 'Großer 6-Kolben-Sattel, geschlitzte Scheibe. Ab Werk gelb.' },
      { name: 'Big Brake Kit (8 Kolben)', price: 5200, tool: 3, kind: 3, brake: 1.25, color: 0xff6a13, desc: 'Riesiger 8-Kolben-Sattel, gelochte Scheibe bis an die Felge. Ab Werk orange.' },
    ],
  },
  rims: {
    name: 'Felgen', group: 'fahrwerk', items: [
      { name: 'Serienfelgen', price: 0, tool: 1, rim: null, desc: 'Wie ab Werk.' },
      { name: 'Stahlfelgen', price: 300, tool: 1, rim: 'steel', desc: 'Mit Radkappe. Erfüllt ihren Zweck.' },
      { name: '5-Speichen Sport', price: 700, tool: 1, rim: 'five', desc: 'Klassisch, zeigt die Bremse.' },
      { name: 'Kreuzspeichen (Mesh)', price: 1600, tool: 2, rim: 'mesh', desc: 'Filigranes Netz-Design.' },
      { name: 'Deep Dish', price: 2200, tool: 2, rim: 'deep', color: 0x1e1f22, desc: 'Breites Chrom-Horn, die Speichen liegen tief innen.' },
      { name: '6-Speichen Rennfelge', price: 1400, tool: 1, rim: 'six', color: 0xa8743a, desc: 'Sechs kräftige Speichen, leicht und steif. Ab Werk bronze.' },
      { name: 'Y-Speichen (10 fein)', price: 1300, tool: 1, rim: 'y10', desc: 'Fünf Speichen, die sich außen zu zehn feinen teilen.' },
      { name: 'Vielspeichen (12 fein)', price: 1800, tool: 2, rim: 'multi', color: 0x4a4f57, desc: 'Zwölf dünne Speichen, große Chrom-Nabe. Ab Werk gunmetal.' },
      { name: 'Turbofan-Scheibe', price: 1500, tool: 2, rim: 'dish', color: 0xeeeeee, desc: 'Geschlossene Scheibe mit zwölf Lüftungsschlitzen, wie im Rennsport der 80er.' },
      { name: 'Moon-Disc (Chrom-Vollscheibe)', price: 900, tool: 1, rim: 'aero', desc: 'Glatte, spiegelnde Radscheibe ohne Speichen. Old-School.' },
      { name: 'Dreiteilig mit Nieten', price: 3200, tool: 3, rim: 'split', color: 0xd4af37, desc: 'Polierter Außenring, Nietenkranz, tief liegender 8-Speichen-Stern. Ab Werk gold.' },
    ],
  },
  kit: {
    // Nur zum Kaufen: ein Set schaltet seine Front, Schweller, Heck und Kotflügel als Einzelteile frei (Flügel ist nie dabei).
    // Eingebaut wird jedes Teil einzeln unter Front/Schweller/Heck/Kotflügel, Teile verschiedener Sets lassen sich mischen.
    name: 'Bodykit-Set', group: 'karosserie', buyOnly: true, items: [
      { name: 'Serie', price: 0, tool: 1, desc: 'Original-Karosserie.' },
      { name: 'Street (rund)', short: 'Street', price: 2400, tool: 1, kit: 'street', flare: 0.03, drag: 0.99, kg: 6, desc: 'Weich gerundete Stoßstangen, ovaler Einlass, runde Nebelscheinwerfer, runde Schweller. Kotflügel leicht gebördelt.',
        dF: 'Weich gerundet, ovaler Einlass mit Gitter, runde Nebelscheinwerfer.', dS: 'Runde Schweller, 4,5 cm breiter.', dR: 'Rundes Heck mit dunklem Einlass, Ausschnitt um die Endrohre.', dK: 'Leicht gebördelt (+3 cm), lackiert.' },
      { name: 'Drift eckig (90er)', short: 'Drift', price: 3600, tool: 2, kit: 'origin', flare: 0.05, grip: 1.02, kg: 9, desc: 'Kantig mit Fasen und Lippenstufe, großer Ladeluftkühler-Mund, eckige Seiteneinlässe, kastige Schweller, Lamellen hinten.',
        dF: 'Kantig mit Fasen und Lippenstufe, großer Ladeluftkühler-Mund, eckige Seiteneinlässe.', dS: 'Kastige Schweller, 6,5 cm breiter.', dR: 'Fasen, senkrechte Lamellen an den Ecken, eckige Endrohr-Ausschnitte.', dK: 'Verbreiterung +5 cm in Wagenfarbe.' },
      { name: 'Aero-Skulptur', short: 'Aero', price: 7800, tool: 3, kit: 'veil', flare: 0.08, grip: 1.04, drag: 0.98, kg: 14, desc: 'Massiv und rund, riesige Seiteneinlässe mit Lamellen, Kiemen hinter dem Vorderrad, Lufteinlass im Schweller, Widebody.',
        dF: 'Massiv und rund, riesige Seiteneinlässe mit Lamellen.', dS: 'Dicker runder Schweller mit Lufteinlass vor dem Hinterrad.', dR: 'Breites rundes Heck, Lamellen-Einlässe, Carbon-Diffusor.', dK: 'Widebody (+8 cm) mit Kiemen hinter dem Vorderrad.' },
      { name: 'Overfender-Kit', short: 'Overfender', price: 6900, tool: 3, kit: 'rocket', flare: 0.11, bolt: true, box: true, grip: 1.07, kg: 12, desc: 'Genietete, kantige Overfender, schwarze Frontlippe wie ein Brett, flache Seitenplanken, großer Diffusor.',
        dF: 'Schwarze Frontlippe wie ein Brett, eckige Einlässe.', dS: 'Flache schwarze Seitenplanken.', dR: 'Großer schwarzer Diffusor mit vier Finnen.', dK: 'Genietete kantige Overfender (+11 cm).' },
      { name: 'Super Silhouette', short: 'Silhouette', price: 9800, tool: 3, kit: 'silhouette', flare: 0.11, box: true, grip: 1.09, drag: 1.03, kg: 22, desc: 'Rennwagen der 80er: Keil-Splitter 34 cm, kastige Backen, offene Front, riesiger Seiteneinlass, Diffusor mit hohen Finnen.',
        dF: 'Keil-Splitter 34 cm, offene Front, Carbon-Endplatten.', dS: 'Hoher kastiger Schweller mit riesigem Seiteneinlass.', dR: 'Offenes Heck mit Gitter, Diffusor mit hohen Finnen.', dK: 'Kastige Backen (+11 cm).' },
      { name: 'Time-Attack GT', short: 'Time-Attack', price: 8400, tool: 3, kit: 'kuhl', flare: 0.08, grip: 1.06, drag: 1.01, kg: 15, desc: 'Gestuft in Lagen, Carbon-Kanten, waagrechte Lamellen, schmale senkrechte Schächte, Stufenschweller, Kiemen.',
        dF: 'Gestuft in Lagen, Carbon-Lippe, waagrechte Lamellen, schmale Schächte.', dS: 'Stufenschweller mit Carbon-Unterkante.', dR: 'Gestuft mit Carbon-Lippe und Lamellen.', dK: 'Verbreiterung +8 cm mit Kiemen hinter dem Vorderrad.' },
    ],
  },
  front: {
    name: 'Frontschürze', group: 'karosserie', items: [
      { name: 'Serie', price: 0, tool: 1, desc: 'Original-Stoßstange.' },
      { name: 'Gummi-Frontlippe', price: 250, tool: 1, front: 'rubber', drag: 0.99, desc: 'Schwarze Lippe unter der Stoßstange.' },
      { name: 'Carbon-Splitter', price: 900, tool: 1, front: 'splitter', grip: 1.01, drag: 0.98, desc: 'Flache Carbon-Platte, steht 7 cm vor.' },
      { name: 'Drift-Frontschürze', price: 1600, tool: 2, front: 'drift', grip: 1.01, desc: 'Große offene Lufteinlässe, roter Abschlepphaken.' },
      { name: 'Time-Attack-Splitter + Canards', price: 2800, tool: 3, front: 'attack', grip: 1.04, drag: 1.02, desc: 'Splitter steht 15 cm vor, je zwei Flügelchen an den Ecken.' },
    ],
  },
  side: {
    name: 'Seitenschweller', group: 'karosserie', items: [
      { name: 'Serie', price: 0, tool: 1, desc: 'Original-Schweller.' },
      { name: 'Schweller lackiert', price: 600, tool: 1, side: 'paint', drag: 0.99, desc: 'Tiefer Schweller in Wagenfarbe.' },
      { name: 'Carbon-Schweller mit Winglets', price: 1400, tool: 2, side: 'carbon', grip: 1.01, desc: 'Carbon, hinten kleine Leitbleche vor dem Rad.' },
    ],
  },
  rear: {
    name: 'Heckschürze', group: 'karosserie', items: [
      { name: 'Serie', price: 0, tool: 1, desc: 'Original-Stoßstange.' },
      { name: 'Heckdiffusor', price: 700, tool: 1, rear: 'diff', drag: 0.99, desc: 'Carbon-Diffusor mit vier Finnen.' },
      { name: 'Renn-Diffusor', price: 1500, tool: 2, rear: 'race', grip: 1.02, desc: 'Großer Diffusor, Finnen stehen 20 cm raus.' },
    ],
  },
  fender: {
    name: 'Kotflügel', group: 'karosserie', items: [
      { name: 'Serie', price: 0, tool: 1, flare: 0, desc: 'Original-Radläufe.' },
      { name: 'Gebördelt (+3 cm)', price: 800, tool: 1, flare: 0.03, tire: 0.25, grip: 1.01, desc: 'Radläufe aufgebogen und lackiert. Etwas breitere Reifen passen.' },
      { name: 'Verschraubte Overfender (+5 cm)', price: 1800, tool: 2, flare: 0.05, tire: 0.26, grip: 1.03, bolt: true, desc: 'Schwarze Kunststoff-Verbreiterung mit Nieten.' },
      { name: 'Widebody-Kit (+8 cm)', price: 4200, tool: 2, flare: 0.08, tire: 0.28, grip: 1.06, desc: 'Breite Backen in Wagenfarbe, dicke Reifen.' },
      { name: 'Extrem-Overfender (+11 cm)', price: 6500, tool: 3, flare: 0.11, tire: 0.3, grip: 1.08, bolt: true, desc: 'Riesige genietete Backen, Reifen wie ein Rennwagen.' },
    ],
  },
  wing: {
    name: 'Heckflügel', group: 'karosserie', items: [
      { name: 'Serie', price: 0, tool: 1, desc: 'Was das Auto ab Werk hat.' },
      { name: 'Ducktail', price: 500, tool: 1, wing: 'duck', drag: 0.99, desc: 'Entenbürzel in Wagenfarbe: wächst aus dem Kofferraumdeckel und schwingt hinten zur scharfen Kante hoch.' },
      { name: 'GT-Flügel', price: 1500, tool: 1, wing: 'gt', grip: 1.02, drag: 1.02, desc: 'Carbon-Blatt auf zwei Stützen.' },
      { name: 'Schwanenhals-Flügel', price: 3000, tool: 2, wing: 'swan', grip: 1.04, drag: 1.03, desc: 'Blatt hängt von oben an gebogenen Stützen – wie im Motorsport.' },
      { name: 'Hoher Doppeldecker-Flügel', price: 3600, tool: 3, wing: 'drift', grip: 1.05, drag: 1.05, desc: 'Zwei Blätter übereinander auf hohen Stützen. Nicht zu übersehen.' },
      { name: 'Geschwungener Carbon-Flügel', price: 2400, tool: 2, ord: 2.3, wing: 'bogen', grip: 1.03, drag: 1.02, desc: 'Gebogenes Carbon-Blatt, außen tiefer gezogen, mit großen schrägen Endplatten.' },
      { name: 'Alu-Doppeldecker', price: 2700, tool: 2, ord: 2.6, wing: 'alu', grip: 1.04, drag: 1.04, desc: 'Zwei schwarze Alu-Blätter mit Spalt, verschraubte Endplatten, Dreieck-Stützen.' },
      { name: 'Clubsport-Flügel', price: 3300, tool: 2, ord: 3.5, wing: 'clubsport', grip: 1.04, drag: 1.03, desc: 'Breites, gerades Carbon-Blatt auf schwarzen Schwertstützen, gelochte Endplatten.' },
      { name: 'Rahmen-Flügel (Time Attack)', price: 5400, tool: 3, wing: 'rahmen', grip: 1.06, drag: 1.06, desc: 'Riesiges hohes Blatt, mit Lochplatten und verstrebten Stangen direkt am Rahmen verschraubt.' },
      { name: 'Bogenspoiler', price: 800, tool: 1, ord: 1.3, wing: 'heck', grip: 1.01, desc: 'Flacher Bügel in Wagenfarbe wie bei den Sportcoupés der 90er, mit dritter Bremsleuchte. Die Enden laufen in den Deckel.' },
      { name: 'Tourenwagen-Flügel', price: 2000, tool: 1, ord: 2.1, wing: 'touring', grip: 1.03, drag: 1.02, desc: 'Hoher Flügel in Wagenfarbe mit Grundplatte und breiten, geschwungenen Seitenteilen wie bei den Tourenwagen der 90er.' },
    ],
  },
  hood: {
    name: 'Motorhaube', group: 'karosserie', items: [
      { name: 'Serienhaube', price: 0, tool: 1, desc: 'Die Originalhaube, geschlossen.' },
      { name: 'Ohne Motorhaube', price: 350, tool: 1, off: true, kg: -14, drag: 1.03, desc: 'Haube komplett ab: Motor offen sichtbar, 14 kg leichter, etwas mehr Luftwiderstand.' },
      { name: 'Carbon-Haube', price: 1400, tool: 2, hood: 'carbon', kg: -9, desc: 'Sichtcarbon, 9 kg leichter.' },
      { name: 'Haube mit Kiemen', price: 1100, tool: 2, hood: 'vents', kg: -3, desc: 'Zwei Reihen Lüftungsschlitze, die Hitze kann raus.' },
      { name: 'Haube mit Ram-Air-Hutze', price: 1300, tool: 2, hood: 'scoop', tq: 1.01, drag: 1.01, desc: 'Offene Hutze in der Mitte drückt Luft in die Ansaugung.' },
      { name: 'Cowl-Induction-Haube', price: 1500, tool: 2, hood: 'cowl', tq: 1.01, desc: 'Buckel zur Scheibe hin, hinten offen: saugt die kühle Stauluft vor der Frontscheibe an.' },
      { name: 'Haube mit NACA-Einlässen', price: 1200, tool: 2, hood: 'naca', tq: 1.005, desc: 'Zwei flache NACA-Einlässe: holen Luft, ohne Luftwiderstand zu machen.' },
      { name: 'GT-Haube mit Entlüfter', price: 1700, tool: 2, hood: 'gt', kg: -4, desc: 'Großes Lamellenfeld in der Mitte und Kiemen über den Rädern: heiße Luft aus dem Motorraum raus, mehr Abtrieb vorn.' },
      { name: 'Haube mit Doppelhutze', price: 1400, tool: 2, hood: 'dual', tq: 1.01, drag: 1.01, desc: 'Zwei kleine, vorn offene Hutzen links und rechts.' },
    ],
  },
  lights: {
    name: 'Beleuchtung', group: 'licht', items: [
      { name: 'Halogen', price: 0, tool: 1, color: 0xffd08a, pix: 0xffcc66, intensity: 40, range: 45, underglow: false, desc: 'Gelbliches Funzellicht.' },
      { name: 'Xenon', price: 600, tool: 1, color: 0xdfeaff, pix: 0xe2ecff, intensity: 90, range: 80, underglow: false, desc: 'Hell und kalt.' },
      { name: 'LED + Unterboden-Neon', price: 1500, tool: 2, color: 0xf4f8ff, pix: 0xf6faff, intensity: 120, range: 95, underglow: true, desc: 'Neon unterm Auto (Farbe unter Lack wählbar).' },
    ],
  },
};
// Bodykit-Teile: jedes Set liefert eine Front, Schweller, ein Heck und Kotflügel. Sie hängen hinten an die
// jeweilige Liste an (Indizes der alten Teile bleiben gleich) und sind nur über das Set zu bekommen (fromKit).
// Werte des Sets werden auf die Teile verteilt (Grip/Luftwiderstand als Wurzel, Gewicht anteilig).
const KIT_PART_KEYS = [['front', 'dF', 'Front', 0.3, 0.35, 0.5], ['side', 'dS', 'Schweller', 0.15, 0.15, 0.2], ['rear', 'dR', 'Heck', 0.25, 0.25, 0.3], ['fender', 'dK', 'Kotflügel', 0.3, 0.4, 0]];
PARTS.kit.items.forEach((kt, ki) => {
  if (!ki) return;
  for (const [k, dk, label, kgF, gripE, dragE] of KIT_PART_KEYS) {
    const it = { name: `${kt.short}-${label}`, price: 0, tool: kt.tool, fromKit: ki, kitPart: kt.kit, desc: kt[dk] + ` (aus dem Set „${kt.name}“)`, kg: Math.round(kt.kg * kgF) };
    if (kt.grip && gripE) it.grip = kt.grip ** gripE;
    if (kt.drag && dragE) it.drag = kt.drag ** dragE;
    if (k === 'fender') Object.assign(it, { flare: kt.flare, tire: 0.24 + kt.flare * 0.55, bolt: !!kt.bolt, box: !!kt.box });
    PARTS[k].items.push(it);
  }
});
// Set gekauft: alle seine Teile gehören dir
export function grantKit(s, ki) {
  for (const [k] of KIT_PART_KEYS) PARTS[k].items.forEach((it, i) => { if (it.fromKit === ki && !s.owned[k].includes(i)) s.owned[k].push(i); });
}
// Einbau-Stand mit einem Teil (für Vorschau/Hologramm). Ein Set zeigt alle seine Teile zusammen.
export function withPart(s, k, i) {
  const s2 = JSON.parse(JSON.stringify(s));
  if (k === 'kit') { for (const [kk] of KIT_PART_KEYS) { const j = PARTS[kk].items.findIndex((it) => it.fromKit === i); s2.installed[kk] = i ? j : 0; } }
  else s2.installed[k] = i;
  return s2;
}
// Alte Spielstände (v2): Index der Teile von früher → neu
const MIGRATE = {
  engine: [0, 1, 2, 5, 6, 7, 8, 9], turbo: [0, 2, 3, 0], exhaust: [0, 1, 3, 5], gearbox: [0, 2, 4], suspension: [0, 3, 5],
};
// Lackarten (Material) und Folien/Designs (zweite Farbe = Akzentfarbe)
export const FINISHES = [
  { name: 'Uni', price: 0, mat: 'solid', desc: 'Normaler Decklack.' },
  { name: 'Metallic', price: 800, mat: 'shiny', desc: 'Glänzt in der Sonne, feiner Glimmer.' },
  { name: 'Perleffekt', price: 1500, mat: 'pearl', desc: 'Schimmert je nach Winkel leicht bläulich.' },
  { name: 'Candy', price: 2000, mat: 'candy', desc: 'Tiefer, satter Glanz wie Bonbonpapier.' },
  { name: 'Matt', price: 1200, mat: 'matte', desc: 'Stumpf, ohne Glanz. Wirkt dunkler.' },
  { name: 'Chrom-Folie', price: 4000, mat: 'chrome', desc: 'Spiegelnde Folie in der Lackfarbe.' },
];
export const LIVERIES = [
  { name: 'Keine Folie', price: 0, id: null },
  { name: 'Rennstreifen', price: 600, id: 'stripes', desc: 'Zwei Streifen über Haube, Dach und Heck.' },
  { name: 'Seitenstreifen', price: 500, id: 'side', desc: 'Breiter Streifen an beiden Seiten.' },
  { name: 'Flammen', price: 1500, id: 'flames', desc: 'Flammen von der Front über Haube und Kotflügel.' },
  { name: 'Startnummer', price: 700, id: 'number', desc: 'Weißer Kreis mit Nummer auf beiden Türen.' },
  { name: 'Zweifarbig', price: 900, id: 'twotone', desc: 'Untere Hälfte in der Akzentfarbe.' },
  { name: 'Tarnfolie', price: 1200, id: 'camo', desc: 'Blockiges Tarnmuster aus Lack- und Akzentfarbe.' },
  { name: 'Karo-Haube', price: 1000, id: 'checker', desc: 'Zielflaggen-Muster auf der Haube.' },
  { name: 'Carbon-Dach', price: 800, id: 'carbonroof', desc: 'Dach in Sichtcarbon-Folie.' },
];
// Regler (Garage). Werte je Auto; nur verfügbar, wenn das passende Teil eingebaut ist
// Felgenfarbe (0 = Farbe, die die Felge ab Werk hat)
export const RIM_COLORS = [
  { name: 'Wie ab Werk', color: null }, { name: 'Silber', color: 0xc2c7cf }, { name: 'Gunmetal', color: 0x4a4f57 }, { name: 'Mattschwarz', color: 0x1e1f22 },
  { name: 'Weiß', color: 0xeeeeee }, { name: 'Gold', color: 0xd4af37 }, { name: 'Bronze', color: 0xa8743a }, { name: 'Chrom', color: 0xe1e5ea, chrome: true },
  { name: 'Rot', color: 0xc0392b }, { name: 'Blau', color: 0x2e6fd8 }, { name: 'Neongrün', color: 0x7cff3a }, { name: 'Orange', color: 0xff8a1f }, { name: 'Pink', color: 0xff4fb0 },
];
// Bremssattel-Farbe (0 = Farbe, die der Sattel ab Werk hat)
export const CALIPER_COLORS = [
  { name: 'Wie ab Werk', color: null }, { name: 'Rot', color: 0xd32f2f }, { name: 'Gelb', color: 0xf2c014 }, { name: 'Orange', color: 0xff6a13 },
  { name: 'Blau', color: 0x2e6fd8 }, { name: 'Grün', color: 0x2fae4a }, { name: 'Neongrün', color: 0x7cff3a }, { name: 'Pink', color: 0xff4fb0 },
  { name: 'Lila', color: 0x8e44ad }, { name: 'Gold', color: 0xd4af37 }, { name: 'Silber', color: 0xc2c7cf }, { name: 'Weiß', color: 0xeeeeee }, { name: 'Schwarz', color: 0x1e1f22 },
];
// Farbe der Flankenschrift auf Semislicks (0 = gelb ab Werk)
export const TIRE_COLORS = [
  { name: 'Gelb (ab Werk)', color: 0xf2c014 }, { name: 'Weiß', color: 0xeeeeee }, { name: 'Rot', color: 0xe0281f }, { name: 'Orange', color: 0xff6a13 },
  { name: 'Blau', color: 0x2e7bff }, { name: 'Türkis', color: 0x19d3d0 }, { name: 'Grün', color: 0x2fae4a }, { name: 'Neongrün', color: 0x7cff3a },
  { name: 'Pink', color: 0xff4fb0 }, { name: 'Lila', color: 0x9b4fd0 }, { name: 'Bronze', color: 0xa8743a }, { name: 'Silber', color: 0xa9b0ba },
];
// Tönung für Scheiben, Scheinwerfer und Rückleuchten (Index = Stufe) und farbige Scheinwerfer-Folien (Julius, 2026-12-25)
export const TINTS = [{ name: 'Ohne', color: 0xcfd8e0 }, { name: '25 %', color: 0x8d959c }, { name: '50 %', color: 0x5a6066 }, { name: '75 %', color: 0x2c3034 }, { name: '100 %', color: 0x08090b }];
export const FILMS = [
  { name: 'Ohne', color: null }, { name: 'Gelb', color: 0xffd400 }, { name: 'Orange', color: 0xff7a00 }, { name: 'Rot', color: 0xe0201a }, { name: 'Pink', color: 0xff3fa8 },
  { name: 'Lila', color: 0x8a3ff0 }, { name: 'Blau', color: 0x1f6bff }, { name: 'Türkis', color: 0x12cfd0 }, { name: 'Grün', color: 0x25c04a },
];
export const TINT_KEYS = ['tint', 'headTint', 'headFilm', 'tailTint'];
export const TUNE_DEFAULT = { height: null, stiff: 0.5, camberF: 0, camberR: 0, track: 0, wb: 0 };

export const PAINTS = [
  { name: 'Rot', color: 0xc0392b, price: 0 },
  { name: 'Weiß', color: 0xecf0f1, price: 300 },
  { name: 'Schwarz', color: 0x22262b, price: 300 },
  { name: 'Gelb', color: 0xf1c40f, price: 400 },
  { name: 'Orange', color: 0xe67e22, price: 400 },
  { name: 'Grün', color: 0x27ae60, price: 400 },
  { name: 'Blau', color: 0x2e6fd8, price: 400 },
  { name: 'Lila', color: 0x8e44ad, price: 500 },
  { name: 'Mintgrün', color: 0x7fe0c2, price: 600 },
  { name: 'Silber', color: 0xaeb4bb, price: 400 },
  { name: 'Dunkelgrün', color: 0x1f4a33, price: 500 },
  { name: 'Bayside Blau', color: 0x1d4fb8, price: 600 },
  { name: 'Super White (Creme)', color: 0xf2e7d8, price: 400 },
  // Töne nach echten Werkslacken (Porsche, BMW, Mercedes, Audi, Nissan, Mazda, Dodge). Nur anhängen: der Spielstand merkt sich den Index.
  { name: 'Irischgrün', color: 0x0f6b3a, price: 700 },
  { name: 'Sepiabraun', color: 0x5f3a26, price: 700 },
  { name: 'Sublime Green', color: 0x8fce00, price: 800 },
  { name: 'Miamiblau', color: 0x1fa3c8, price: 800 },
  { name: 'Gulfblau', color: 0x8fc3e6, price: 700 },
  { name: 'Montego Blue', color: 0x145a6e, price: 700 },
  { name: 'Nauticblau', color: 0x1b2a4a, price: 500 },
  { name: 'Midnight Purple', color: 0x35204f, price: 900 },
  { name: 'Rubinsteinrot', color: 0xc2185f, price: 900 },
  { name: 'Imolarot', color: 0x8e1420, price: 700 },
  { name: 'Nardograu', color: 0x7c8084, price: 600 },
  { name: 'Kreide', color: 0xbdbcb2, price: 600 },
  { name: 'Rauchsilber', color: 0xa8977a, price: 500 },
  { name: 'Tornadorot', color: 0xd3161c, price: 400 },
  { name: 'Sonic Blue', color: 0x1262c4, price: 700 },
];
// Unterboden-Neon: auch hier nur anhängen (Index im Spielstand)
export const NEONS = [0x00e5ff, 0xff2bd6, 0x39ff14, 0xff3b1f, 0x8a5cff, 0xf4f8ff, 0xffd9a0, 0x8fdcff, 0x1f5bff, 0x00ffb3, 0xb6ff00, 0xffe600, 0xff9a00, 0xff6a00, 0xff5fb0, 0xff1466];
export const NEON_NAMES = ['Cyan', 'Pink', 'Giftgrün', 'Rot', 'Violett', 'Weiß', 'Warmweiß', 'Eisblau', 'Blau', 'Türkis', 'Limette', 'Gelb', 'Bernstein', 'Orange', 'Rosa', 'Himbeer'];

// Beläge für den ganzen Raum: Stufe 0 = Start. Alles andere (Möbel, Werkzeug, Bühnen) sind Objekte aus garagenKatalog.js
export const DECOR = {
  walls: { name: 'Wände', items: [
    { name: 'Wie das Gebäude', price: 0 }, { name: 'Verputzt', price: 600 }, { name: 'Weiß + Rennstreifen', price: 1500, chip: 0xc0392b },
    { name: 'Streifen blau', price: 1500, chip: 0x2f6fb5, art: 'streifen', a: 200 }, { name: 'Streifen gelb', price: 1500, chip: 0xf1c40f, art: 'streifen', a: 11 }, { name: 'Streifen grün', price: 1500, chip: 0x2f8f4d, art: 'streifen', a: 201 },
    { name: 'Anthrazit', price: 1200, chip: 0x4a4e55, art: 'glatt', a: 202 }, { name: 'Backstein weiß', price: 1800, chip: 0xd9d6cf, art: 'stein', a: 203, b: 204 }, { name: 'Holzpaneele', price: 2200, chip: 0x9a6a3a, art: 'holz', a: 205, b: 206 },
    { name: 'Wellblech', price: 1400, chip: 0x9da3a8, art: 'blech', a: 17, b: 207 }, { name: 'Halbhoch blau', price: 1300, chip: 0x35608f, art: 'halb', a: 200 }, { name: 'Halbhoch grün', price: 1300, chip: 0x3f7a55, art: 'halb', a: 201 },
  ] },
  floor: { name: 'Boden', items: [
    { name: 'Boden des Gebäudes', price: 0 }, { name: 'Fliesen', price: 800 }, { name: 'Epoxid', price: 1800 }, { name: 'Schachbrett', price: 2500 },
    { name: 'Epoxid rot', price: 1800, chip: 0x8f3030, art: 'glatt', a: 208 }, { name: 'Epoxid blau', price: 1800, chip: 0x35608f, art: 'glatt', a: 209 }, { name: 'Epoxid hellgrau', price: 1800, chip: 0xb4b8bc, art: 'glatt', a: 210 },
    { name: 'Schachbrett rot', price: 2600, chip: 0xb22222, art: 'schach', a: 18, b: 13 }, { name: 'Schachbrett blau', price: 2600, chip: 0x2f6fb5, art: 'schach', a: 200, b: 13 }, { name: 'Fliesen schwarz', price: 1100, chip: 0x35383d, art: 'fliesen', a: 211, b: 39 },
    { name: 'Holzdielen', price: 2400, chip: 0x9a6a3a, art: 'dielen', a: 205, b: 206 }, { name: 'Riffelblech', price: 2800, chip: 0x9da3a8, art: 'riffel', a: 212, b: 213 },
  ] },
  light: { name: 'Beleuchtung', items: [
    { name: 'Eine Glühbirne', price: 0 }, { name: 'Neonröhren', price: 700 }, { name: 'LED + RGB-Streifen', price: 2200 },
  ] },
};

const SAVE_KEY = 'voxeldrift-save-v1';
const OLD_CARS = { kompakt: 0, pickup: 14000, coupe: 18000, muscle: 32000, super: 85000 };

// Neues Spiel: noch kein Auto – in der Garage wählt man F-150 oder MX-5 (starterPending)
export function defaultState() {
  const owned = {}, installed = {};
  for (const k of Object.keys(PARTS)) { owned[k] = [0]; installed[k] = 0; }
  const start = newGarage();
  const decor = start.decor, decorOwned = start.decorOwned;
  return { autosSelbst: true, garages: { start }, curGar: 'start', carGar: {}, lager: {}, money: 2000, bank: 0, rep: 0, owned, installed, paint: 0, paintsOwned: [0], neon: 0, decor, decorOwned, night: false, quality: 'auto', car: 'mx5', cars: [], setups: {}, starterPending: true, v: 4, char: null, kleidung: {}, weapons: ['pistole'], weapon: 'pistole', mag: {}, ammo: {},
    tune: { ...TUNE_DEFAULT }, finish: 0, finishesOwned: [0], livery: 0, liveriesOwned: [0], accent: 1, rimColor: 0, caliperColor: 0, tireColor: 0, tint: 0, headTint: 0, headFilm: 0, tailTint: 0 };
}

// Teile-Stand v2 → v3: Indizes umrechnen, altes Bodykit auf die neuen Einzelteile verteilen
function migrateParts(installed, owned) {
  const mapI = (k, i) => (MIGRATE[k] ? MIGRATE[k][i] ?? 0 : i);
  const ni = {}, no = {};
  for (const k of Object.keys(PARTS)) { ni[k] = 0; no[k] = [0]; }
  ni.compressor = 0; no.compressor = [0];   // v3 hatte noch eine eigene Kompressor-Liste (wird in v4 umgezogen)
  for (const [k, i] of Object.entries(installed || {})) if (PARTS[k]) ni[k] = mapI(k, i);
  for (const [k, list] of Object.entries(owned || {})) if (PARTS[k]) no[k] = [...new Set([0, ...list.map((i) => mapI(k, i))])];
  if (installed?.turbo === 3) ni.compressor = 4; // alter Roots-Kompressor
  if (owned?.turbo?.includes(3)) no.compressor.push(4);
  const kit = (i, own) => { const set = (k, v) => (own ? no[k].includes(v) || no[k].push(v) : (ni[k] = v));
    if (i >= 1) { set('front', 2); set('side', 1); }
    if (i >= 2) { set('side', 2); set('fender', 3); set('wing', 2); } };
  if (installed?.bodykit) kit(installed.bodykit, false);
  for (const i of owned?.bodykit || []) kit(i, true);
  if (installed?.engine >= 1 && installed.engine <= 2) { ni.intake = 2; if (!no.intake.includes(2)) no.intake.push(2); } // alter Stage 1 hatte den Pilzfilter
  return [ni, no];
}

let memoryStore = null;
export function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { s = memoryStore; }
  const d = defaultState();
  if (!s) return d;
  // Spielstand vor den echten Autos: alte Autos und Teile werden erstattet, neues Startauto wählen
  if (!s.v || s.v < 2) {
    let refund = 0;
    for (const id of s.cars || []) refund += OLD_CARS[id] || 0;
    const keep = { money: (s.money || 0) + refund, bank: s.bank || 0, rep: s.rep || 0, decor: s.decor, decorOwned: s.decorOwned, quality: s.quality, infinite: s.infinite, paintsOwned: s.paintsOwned };
    s = { ...d, ...Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined)) };
  }
  if (s.v < 3) {
    // Besitz gilt für alle Autos gemeinsam, Einbau je Auto
    const [ni, no] = migrateParts(s.installed, s.owned);
    s.installed = ni; s.owned = no;
    for (const su of Object.values(s.setups || {})) su.installed = migrateParts(su.installed, {})[0];
    s.v = 3;
  }
  if (s.v < 4) {
    // v4: Kompressoren stehen jetzt in der Aufladung (hinter den 5 Turbos), Bodykit-Sets werden zu Einzelteilen
    const conv = (inst) => {
      if (!inst) return;
      if (inst.compressor > 0 && !(inst.turbo > 0)) inst.turbo = 5 + inst.compressor;
      delete inst.compressor;
      if (inst.kit > 0) { const w = withPart({ installed: { ...inst } }, 'kit', inst.kit).installed; Object.assign(inst, w); inst.kit = 0; }
    };
    for (const c of s.owned?.compressor || []) if (c > 0 && !s.owned.turbo.includes(5 + c)) s.owned.turbo.push(5 + c);
    if (s.owned) delete s.owned.compressor;
    for (const ki of s.owned?.kit || []) if (ki > 0) grantKit(s, ki);
    conv(s.installed);
    for (const su of Object.values(s.setups || {})) conv(su.installed);
    s.v = 4;
  }
  // Neuer Motor hat seit 2026-12-24 einen eigenen Platz (swap): Plätze 5–9 der alten Motor-Liste umziehen
  const motor = (inst) => { if (inst?.engine >= 5) { inst.swap = inst.engine - 4; inst.engine = 0; } };
  motor(s.installed);
  for (const su of Object.values(s.setups || {})) motor(su.installed);
  if (s.owned?.engine?.some((i) => i >= 5)) {
    s.owned.swap = [...new Set([0, ...(s.owned.swap || []), ...s.owned.engine.filter((i) => i >= 5).map((i) => i - 4)])];
    s.owned.engine = s.owned.engine.filter((i) => i < 5);
  }
  // Früher schenkte der Testmodus alle Autos: einmalig die wieder herausnehmen, die nie gefahren wurden
  // (gekaufte Autos fährt man sofort, sie haben also Einstellungen in setups oder sind das aktuelle Auto)
  if (!s.autosSelbst) {
    s.autosSelbst = true;
    if (Array.isArray(s.cars)) s.cars = s.cars.filter((id) => id === s.car || s.setups?.[id]);
    for (const id of Object.keys(s.carGar || {})) if (!s.cars?.includes(id)) delete s.carGar[id];
  }
  const oldGar = !s.garages;
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const k of Object.keys(d.owned)) { if (!s.owned[k]) s.owned[k] = [0]; if (s.installed[k] === undefined) s.installed[k] = 0; }
  // Garagen (2026-12-20): Einrichtung je Garage, Stellplätze, jedes Auto steht in einer Garage.
  // Alte Spielstände: bisherige Einrichtung = Startgarage, die ersten zwei Autos stehen dort (zweiter Platz geschenkt)
  if (oldGar || !s.garages.start) {
    const g = newGarage(); g.decor = { ...g.decor, ...(s.decor || {}) }; g.decorOwned = { ...g.decorOwned, ...(s.decorOwned || {}) }; delete g.items; delete g.neu;
    s.garages = { ...(s.garages || {}), start: g }; s.curGar = 'start'; s.carGar = {};
    [...new Set([s.car, ...(s.cars || [])].filter((id) => (s.cars || []).includes(id)))].slice(0, 2).forEach((id, i) => { s.carGar[id] = 'start'; if (i) g.slots[1] = 0; });
  }
  for (const [gid, g] of Object.entries(s.garages)) {
    const n = newGarage();
    // Raster-Garage (2026-12-23): alte Einrichtungs-Stufen werden zu Objekten (aufgestellt beim nächsten Betreten, Rest ins Lager)
    if (!Array.isArray(g.items)) {
      const u = altZuNeu(s.infinite ? { ...g.decor, tool: gid === 'start' ? 2 : g.decor?.tool } : g.decor, s.infinite ? {} : g.decorOwned, !gid.startsWith('haus'));
      g.items = []; g.neu = u.neu; for (const id of u.lager) lagerPlus(s, id);
      for (const o of [g.decor || {}, g.decorOwned || {}]) for (const k of Object.keys(o)) if (!DECOR[k]) delete o[k];
    }
    g.items = g.items.filter((p) => itemById(p.id));
    g.decor = { ...n.decor, ...(g.decor || {}) }; g.decorOwned = { ...n.decorOwned, ...(g.decorOwned || {}) }; if (!Array.isArray(g.slots) || !g.slots.length) g.slots = [0];
  }
  if (!s.garages[s.curGar]) s.curGar = 'start';
  s.decor = s.garages[s.curGar].decor; s.decorOwned = s.garages[s.curGar].decorOwned;   // gleiche Objekte (zeigen auf die aktuelle Garage)
  s.tune = { ...TUNE_DEFAULT, ...(s.tune || {}) };
  if (s.cars.length && !s.cars.includes(s.car)) s.car = s.cars[0];
  if (!s.cars.length) s.starterPending = true;
  if (!Array.isArray(s.homes)) s.homes = ['start']; // Immobilien (Makler)
  // beim Makler gekaufte Immobilien = echte Garagen (Haus → haus1, Alte Lagerhalle → lager1, Modernes Lagerhaus → halle1)
  for (const id of s.homes) { const im = IMMO.find((x) => x.id === id); if (im && id !== 'start' && !s.garages[im.size + '1']) s.garages[im.size + '1'] = newGarage(); }
  return s;
}
// Auto wechseln: Einbau, Lack, Folie und Regler des aktuellen Autos merken, die des neuen laden
const PER_CAR = ['paint', 'neon', 'finish', 'livery', 'accent', 'rimColor', 'caliperColor', 'tireColor', ...TINT_KEYS];
export function switchCar(s, id) {
  if (s.cars.includes(s.car)) s.setups[s.car] = { installed: { ...s.installed }, tune: { ...s.tune }, ...Object.fromEntries(PER_CAR.map((k) => [k, s[k]])) };
  const su = s.setups[id];
  s.car = id;
  if (su) { s.installed = { ...su.installed }; s.tune = { ...TUNE_DEFAULT, ...(su.tune || {}) }; for (const k of PER_CAR) if (su[k] !== undefined) s[k] = su[k]; else if (TINT_KEYS.includes(k)) s[k] = 0; }
  else {
    for (const k of Object.keys(s.installed)) s.installed[k] = 0;
    s.tune = { ...TUNE_DEFAULT }; s.finish = 0; s.livery = 0; s.rimColor = 0; s.caliperColor = 0; s.tireColor = 0; for (const k of TINT_KEYS) s[k] = 0;
    s.paint = carById(id).paint ?? 0;
    if (!s.paintsOwned.includes(s.paint)) s.paintsOwned.push(s.paint);
  }
  for (const k of Object.keys(PARTS)) if (s.installed[k] === undefined) s.installed[k] = 0;
}
export function saveState(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { memoryStore = JSON.parse(JSON.stringify(s)); }
}
// Was fehlt, um das Teil einzubauen? gid = in dieser Garage, ohne gid = in der am besten ausgestatteten eigenen. Gilt auch im Testmodus (dort kostet alles nichts)
export function fehlt(s, k, it, gid) {
  if (!it || (it.tool || 1) < 2) return [];
  if (gid && s.garages[gid]) return fehltIn(s.garages[gid], k, it);
  return Object.values(s.garages).map((g) => fehltIn(g, k, it)).sort((a, b) => a.length - b.length)[0] || [];
}
// Lager: gekaufte Objekte, die gerade nirgends stehen (für alle Garagen gemeinsam)
export function lagerPlus(s, id, n = 1) { s.lager ||= {}; s.lager[id] = Math.max(0, (s.lager[id] || 0) + n); if (!s.lager[id]) delete s.lager[id]; }

// ---------- Garagen ----------
export function newGarage() {
  const decor = {}, decorOwned = {};
  for (const k of Object.keys(DECOR)) { decor[k] = 0; decorOwned[k] = [0]; }
  return { decor, decorOwned, slots: [0], items: [], neu: ['buehne1', 'werkbank'] };   // slots[0] = Arbeitsplatz, weitere: Ausbaustufe (garagenTypen.js SLOT_LEVELS)
}
// in Garage gid wechseln (Einrichtung dieser Garage wird zu s.decor); legt sie an, wenn neu gekauft
export function switchGarage(s, gid) {
  if (!s.garages[gid]) s.garages[gid] = newGarage();
  s.curGar = gid; s.decor = s.garages[gid].decor; s.decorOwned = s.garages[gid].decorOwned;
}
export const carsIn = (s, gid) => s.cars.filter((id) => s.carGar[id] === gid);
export const freeSlots = (s, gid) => (s.garages[gid] ? s.garages[gid].slots.length - carsIn(s, gid).length : 0);
// Auto in eine Garage mit freiem Platz stellen (zuerst die bevorzugte); false = nirgends Platz
export function parkCar(s, id, prefer) {
  const order = [prefer, s.curGar, ...Object.keys(s.garages)].filter((g) => g && s.garages[g]);
  for (const g of order) if (s.carGar[id] === g || freeSlots(s, g) > 0) { s.carGar[id] = g; return g; }
  return false;
}
// Testmodus: alle Garagen und Deko besitzen. Stellplätze kauft man auch hier selbst (kostenlos), weil jeder gekaufte Platz Boden sperrt (Julius, 2026-12-24)
export function unlockGarages(s, list) {
  for (const G of list) {
    if (!s.garages[G.gid]) s.garages[G.gid] = newGarage();
    const g = s.garages[G.gid];
    for (const k of Object.keys(DECOR)) g.decorOwned[k] = Array.from({ length: DECOR[k].items.length }, (_, i) => i);
    // früher schaltete der Testmodus alle Plätze frei: einmalig nur die behalten, auf denen Autos stehen
    if (!g.platzKauf) { g.platzKauf = true; g.slots.length = Math.min(g.slots.length, Math.max(1, carsIn(s, G.gid).length)); }
  }
  // geschenkte Autos (unlockAll) bleiben ohne Stellplatz, bis man sie herholt; nur das eigene Auto parkt von selbst
  for (const id of s.cars) if (s.carGar[id] ? !s.garages[s.carGar[id]] : id === s.car) parkCar(s, id);
}
// Testmodus „Unendlich Geld“: alle Autos, Teile, Lacke, Lackarten, Folien und Garagen-Deko besitzen.
// Die Autos bekommen keinen Stellplatz: in der Garage steht nur, was man selbst herholt (Julius, 2026-12-24)
export function unlockAll(s) {
  const all = (n) => Array.from({ length: n }, (_, i) => i);
  for (const k of Object.keys(PARTS)) s.owned[k] = all(PARTS[k].items.length);
  s.paintsOwned = all(PAINTS.length); s.finishesOwned = all(FINISHES.length); s.liveriesOwned = all(LIVERIES.length);
  for (const k of Object.keys(DECOR)) s.decorOwned[k] = all(DECOR[k].items.length);
  s.homes = IMMO.map((m) => m.id);                    // alle Immobilien
  if (!s.starterPending) for (const c of CARS) if (!s.cars.includes(c.id)) s.cars.push(c.id); // erst nach der Startauto-Wahl
}

// Welcher Motor steckt drin (Serie oder Swap)
export function engineOf(s) {
  const car = carById(s.car), sw = PARTS.swap.items[s.installed.swap] || PARTS.swap.items[0];
  return ENGINES[sw.swap || car.engine];
}

// Getriebe-Übersetzungen: n Gänge, geometrisch gestuft (1. Gang ≈ 3,4, letzter ≈ 0,85)
function gearSet(n) {
  const r1 = 3.4, rn = n >= 6 ? 0.8 : 0.86;
  return Array.from({ length: n }, (_, i) => +(r1 * Math.pow(rn / r1, i / (n - 1))).toFixed(3));
}

// Regler, die das eingebaute Fahrwerk/die Achse freigibt: [min, max, Schritt, Einheit, Faktor fürs Anzeigen]
export function tuneRanges(s) {
  const su = PARTS.suspension.items[s.installed.suspension] || PARTS.suspension.items[0];
  const ar = PARTS.arms.items[s.installed.arms] || PARTS.arms.items[0];
  const r = {};
  if (su.adj) r.height = { name: 'Höhe', min: su.adj[1], max: su.adj[0], step: 0.005, show: (v) => `${v > 0 ? '+' : ''}${Math.round(v * 1000)} mm` };
  if (su.stiff) r.stiff = { name: 'Härte (Dämpfer)', min: 0, max: 1, step: 0.05, show: (v) => (v < 0.34 ? 'weich' : v < 0.67 ? 'mittel' : 'hart') + ` ${Math.round(v * 100)} %` };
  if (ar.camber) { r.camberF = { name: 'Sturz vorne', min: -6, max: 0, step: 0.25, show: (v) => v.toFixed(2).replace('.', ',') + '°' }; r.camberR = { name: 'Sturz hinten', min: -6, max: 0, step: 0.25, show: (v) => v.toFixed(2).replace('.', ',') + '°' }; }
  if (ar.track) r.track = { name: 'Spurplatten', min: 0, max: 0.1, step: 0.005, show: (v) => `${Math.round(v * 1000)} mm je Seite` };
  if (ar.wb) r.wb = { name: 'Radstand', min: -0.06, max: 0.06, step: 0.01, show: (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)} cm` };
  return r;
}
const clampT = (v, a, b) => Math.max(a, Math.min(b, v));
// Sturz-Grip: bis zum Optimum mehr Seitenhalt (Reifen liegt in der Kurve flach auf), danach weniger
const camberGrip = (deg, opt) => clampT(1 + 0.06 * (1 - ((deg - opt) / opt) ** 2), 0.9, 1.06);

// Aus Auto + installierten Teilen + Reglern Fahrwerte berechnen
export function computeStats(s) {
  const I = (k) => PARTS[k].items[s.installed[k]] || PARTS[k].items[0];
  const car = carById(s.car);
  const e = I('engine'), sw = I('swap'), g = I('gearbox'), t = I('turbo'), ex = I('exhaust'), su = I('suspension'), ti = I('tires'), l = I('lights'), rm = I('rims'), hd = I('hood'), bk = I('brakes');
  const ik = I('intake'), nx = I('nitro'), ar = I('arms'), fr = I('front'), sd = I('side'), rr = I('rear'), fe = I('fender'), wg = I('wing');
  const tune = { ...TUNE_DEFAULT, ...(s.tune || {}) }, rng = tuneRanges(s);
  const tv = (k, def) => (rng[k] ? clampT(tune[k] ?? def, rng[k].min, rng[k].max) : def);
  const stock = ENGINES[car.engine];
  const eng = ENGINES[sw.swap || car.engine];
  const cal = { eff: 0.9, cd: 0.42, ...(CAL[car.id] || {}), wr: car.wr };
  const nm = eng.nm * (e.tq || 1) * ex.tq * (ik.tq || 1) * (hd.tq || 1);
  const maxRpm = redline(eng.ps, eng.nm) + (e.rpm || 0) + (ik.rpm || 0) + (car.rpmAdd || 0);
  const flare = fe.flare || 0;
  const nitroKg = (nx.bottles || []).reduce((a, [lb, n]) => a + n * (lb * 0.45 + lb * 0.9), 0); // Flasche + Füllung
  const mass = car.real.kg + (eng.mass - stock.mass) + ex.kg + flare * 300 + (t.turbo ? (t.turbo === 'twin' ? 22 : 12) : 0) + (t.comp ? 18 : 0) + (hd.kg || 0) + nitroKg + (sd.side ? 4 : 0) + (fr.kg || 0) + (sd.kg || 0) + (rr.kg || 0) + (fe.kg || 0) + (wg.wing && wg.wing !== 'duck' ? 7 : 0);
  // Gesamtübersetzung: bei Höchstdrehzahl im letzten Gang knapp über der Spitze, die die
  // Leistung hergibt (Serie = echte Spitze, mehr PS = mehr Spitze, Luftwiderstand ~ v³)
  const n = g.n || car.gears;
  const ratios = gearSet(n);
  const cBoost = t.cboost || 0;
  const psNow = peakPS(nm, maxRpm, t.boost + cBoost), psStock = stock.ps;
  const vTop = car.real.top / 3.6 * Math.cbrt(psNow / psStock) * 1.03;
  const finalStock = (maxRpm * 2 * Math.PI / 60) * cal.wr / (ratios[n - 1] * vTop);
  // Fahrwerk: Höhe (Regler oder fest), Härte, Sturz, Spur, Radstand
  const susH = tv('height', su.height);
  const stiff = tv('stiff', 0.5);
  const camberF = tv('camberF', 0), camberR = tv('camberR', 0);
  const track = tv('track', 0), wbAdd = tv('wb', 0);
  const roll = su.roll * (su.stiff ? 1.45 - 0.9 * stiff : 1);
  const minH = Math.min(...PARTS.suspension.items.map((x) => (x.adj ? x.adj[1] : x.height)));
  // Aero-Teile wirken als Abtrieb (∝ v²) statt als fester Grip: Splitter vorn,
  // Schweller/Kit/Diffusor halb/halb, Flügel 2/3 hinten + 1/3 vorn (abgestimmt mit der Front, sonst nur Untersteuern).
  // (Teil-Grip − 1) × 3 = Zusatzlast in Anteilen des Gewichts bei 40 m/s.
  const aero = fe.grip || 1; // Verbreiterung = breitere Reifen = fester Grip
  const half = ((sd.grip || 1) - 1 + (rr.grip || 1) - 1) / 2, wgA = (wg.grip || 1) - 1;
  const dfFront = 0.04 + ((fr.grip || 1) - 1 + half + wgA / 3) * 3, dfRear = 0.05 + (half + wgA * 2 / 3) * 3;
  const susGrip = su.grip * (su.stiff ? 1 + 0.03 * (1 - Math.abs(stiff - 0.6) * 2) : 1);
  const trackGrip = 1 + Math.min(track, 0.03) * 1.2; // mehr als 30 mm ist nur Optik
  const base = susGrip * aero * car.grip * trackGrip;
  return {
    mass, body: car.body, carName: car.name, carId: car.id, engineId: sw.swap || car.engine, engineStage: e.stage || 0, stockEngine: car.engine, swapIds: PARTS.swap.items.filter((x) => x.swap).map((x) => x.swap),
    tint: s.tint || 0, headTint: s.headTint || 0, headFilm: FILMS[s.headFilm || 0]?.color ?? null, tailTint: s.tailTint || 0,
    rim: rm.rim, rimColor: (RIM_COLORS[s.rimColor || 0] || RIM_COLORS[0]).color ?? rm.color, caliperSet: !!s.caliperColor, rimChrome: !!(RIM_COLORS[s.rimColor || 0] || {}).chrome, caliper: (CALIPER_COLORS[s.caliperColor || 0] || CALIPER_COLORS[0]).color ?? bk.color, brakeKind: bk.kind || 0, brakeF: bk.brake || 1, tireLook: ti.look || 'serie', tireColor: (TIRE_COLORS[s.tireColor || 0] || TIRE_COLORS[0]).color,
    torque: Math.round(nm), maxRpm, cyl: eng.cyl, layout: eng.layout,
    ratios, final: finalStock * g.final, shiftTime: g.shift, eff: cal.eff, lsd: g.lsd || 0,
    boost: t.boost, lag: t.lag, turbo: t.boost > 0 || eng.turbos > 0, turboKind: t.turbo || null, stockTurbos: eng.turbos,
    cBoost, cKind: t.ckind || null, compKind: t.comp || null, intake: ik.intake || 'box',
    nitroShot: nx.shot || 0, nitroCap: nx.cap || 0, nitroBottles: nx.bottles || null, nitroHeater: !!nx.heater, nitroPurge: !!nx.purge,
    exhaust: ex.pipe || null, exStack: ex.stackH, exStackFlat: !!ex.stackFlat, exLoud: ex.loud,
    rideHeight: Math.max(0.05, (car.ride ?? 0.14) + susH), roll,
    rideBase: Math.max(0.05, (car.ride ?? 0.14) + minH), // Karosserie-Bezug: tiefstes Fahrwerk
    rideStock: Math.max(0.05, car.ride ?? 0.14),           // Serienhöhe: Form des sichtbaren Radlaufs
    springColor: su.spring ?? 0x6e7378, airRide: !!su.air, susAdj: !!su.adj, susStiff: !!su.stiff,
    camberF: camberF * Math.PI / 180, camberR: camberR * Math.PI / 180, track,
    steerLock: ar.lock || 1, raceAxle: ar.race || 0,
    dfF: dfFront * 9.81 * mass / 1600, dfR: dfRear * 9.81 * mass / 1600, // N pro (m/s)²: Anteil des Gewichts bei 40 m/s
    muF: ti.front * base * camberGrip(camberF, -3), muR: ti.rear * base * camberGrip(camberR, -1.5),
    drag: cal.cd * (fr.drag || 1) * (sd.drag || 1) * (rr.drag || 1) * (wg.drag || 1) * (hd.drag || 1), noHood: !!hd.off, hoodStyle: hd.hood || null,
    wheelR: cal.wr, wb: car.wb + wbAdd, wbAdd, engineAt: car.engineAt || 'front',
    light: l, underglow: l.underglow,
    front: fr.front || null, side: sd.side || null, rear: rr.rear || null, flare, boltOn: !!fe.bolt, flareBox: !!fe.box, tireW: fe.tire || null, wingStyle: wg.wing || null,
    kitFront: fr.kitPart || null, kitSide: sd.kitPart || null, kitRear: rr.kitPart || null, kitFender: fe.kitPart || null,
    frontBias: (car.bias ?? 0.53) + (eng.mass - stock.mass) / 2000 * (car.engineAt === 'rear' ? -1 : 1) - nitroKg / 4000,
    paint: PAINTS[s.paint].color, neon: NEONS[s.neon],
    finish: (FINISHES[s.finish] || FINISHES[0]).mat, livery: (LIVERIES[s.livery] || LIVERIES[0]).id, accent: (PAINTS[s.accent] || PAINTS[1]).color,
    cargo: car.cargo || 1, tough: car.tough || 1,
  };
}

// Spitzenleistung (PS) aus der Drehmomentkurve (mit vollem Lade- und Kompressordruck, ohne Nitro)
export function statPS(st) { return Math.round(peakPS(st.torque, st.maxRpm, st.boost + (st.cBoost || 0))); }
export function repTitle(rep) {
  if (rep <= -60) return 'Pate der Unterwelt';
  if (rep <= -30) return 'Gangster';
  if (rep <= -10) return 'Kleinganove';
  if (rep < 10) return 'Niemand';
  if (rep < 30) return 'Ehrlicher Fahrer';
  if (rep < 60) return 'Geschäftsmann';
  return 'Stadtlegende';
}

// ---------- Preise nach Leistung ----------
import { measure, rating } from './perf.js';
export function carRating(id) { return rating(measure(computeStats({ ...defaultState(), car: id, cars: [id] }))); }
// Preise steigen als Kurve (Julius, 2026-12-24): gleicher Schritt nach oben = gleicher Faktor, also erst flach, dann steil.
// f 0–1 zwischen günstigstem und teuerstem Preis; gerundet auf 50, ab 10.000 € auf 500, ab 20.000 € auf 1.000 €
export const kurve = (lo, hi, f) => { const p = lo * (hi / lo) ** f, r = p < 10000 ? 50 : p < 20000 ? 500 : 1000; return Math.round(p / r) * r; };
// [Teil, günstigster, teuerster Preis, Plätze in PARTS nach Leistung aufsteigend]; bestimmt Preis und Reihenfolge im Laden
const PREISE = [
  ['engine', 1500, 9000, [1, 2, 3, 4]],
  ['swap', 30000, 150000, [2, 1, 3, 4, 5]],
  ['intake', 500, 4000, [1, 2, 3, 4]],
  ['turbo', 3500, 11000, [1, 2, 5, 3, 4]],           // Turbos
  ['turbo', 4500, 15000, [6, 7, 8, 9, 10]],          // Kompressoren
  ['nitro', 1800, 11000, [1, 2, 3, 4, 5]],
  ['exhaust', 1500, 6000, [1, 2, 4, 3, 5, 7]],       // normale Anlagen, Straight Pipe, Zoomies
  ['exhaust', 1300, 5000, [11, 8, 6, 9, 10]],        // Heckrohre und Hochrohre
  ['gearbox', 900, 14000, [1, 2, 3, 4, 5]],
  ['suspension', 450, 5000, [1, 2, 3, 4, 5, 6]],
  ['arms', 700, 10150, [1, 2, 3, 4, 5]],
  ['tires', 800, 4000, [2, 1, 3]],
  ['brakes', 900, 5200, [1, 2, 3]],
  ['kit', 7000, 15000, [1, 2, 4, 3, 6, 5]],          // Bodykit-Sets, Reihenfolge wie die alten Preise
];
const platz = {};
for (const [k, lo, hi, L] of PREISE) L.forEach((i, n) => { platz[k] = (platz[k] || 0) + 1; Object.assign(PARTS[k].items[i], { price: kurve(lo, hi, n / (L.length - 1)), ord: platz[k] }); });
// Autos: 20.000 € (Startautos) bis 200.000 € (bestes Auto), Kurve über die Gesamtwertung
let spanne = null;
export function carPrice(id) {
  if (!spanne) { const w = CARS.map((c) => carRating(c.id)); spanne = [Math.max(...CARS.filter((c) => c.starter).map((c) => carRating(c.id))), Math.max(...w)]; }
  if (carById(id).starter) return 20000;
  return kurve(20000, 200000, Math.max(0, (carRating(id) - spanne[0]) / (spanne[1] - spanne[0])));
}
export function partPrice(s, k, i) { return i === 0 ? 0 : PARTS[k].items[i].price; }

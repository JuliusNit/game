// Echte Autos und Motoren (Serienwerte recherchiert, siehe docs/autos-und-motoren.md).
// real = Serienwerte (PS, Nm, kg, 0–100 in s, Spitze km/h). Das Spiel rechnet die
// Fahrwerte aus der Fahrphysik nach; cal (Antriebs-Wirkungsgrad, Luftwiderstand)
// ist so abgestimmt, dass das Serienauto im Spiel die echten Werte trifft.

// Motoren: Layout bestimmt das Voxel-Modell, Farben = echte Serienfarben.
// mass = Motorgewicht (kg, grob) für Motortausch.
export const ENGINES = {
  b6: { name: 'Mazda B6-ZE', full: '1.6 R4 DOHC 16V', layout: 'I4', cyl: 4, ps: 115, nm: 135, mass: 120, turbos: 0,
    col: { block: 0x8d9196, cover: 0xb9bdc2, cover2: 0x1c1d20, text: 0xc8102e, intake: 0x2a2c30, box: 0x1d1e21 } },
  ford300: { name: 'Ford 300 Six', full: '4.9 R6 OHV', layout: 'I6', cyl: 6, ps: 147, nm: 360, mass: 230, turbos: 0, tall: true,
    col: { block: 0x1f4e9c, cover: 0x1f4e9c, cover2: 0x16171a, text: 0xe8e8e8, intake: 0x55595e, box: 0x16171a } },
  m102: { name: 'Mercedes M102', full: '2.3 R4 SOHC', layout: 'I4', cyl: 4, ps: 136, nm: 205, mass: 140, turbos: 0, tilt: 0.25,
    col: { block: 0x6f7378, cover: 0xc4c7cb, cover2: 0x9a9ea3, text: 0x22252a, intake: 0x9a9ea3, box: 0x1d1e21, pancake: true } },
  m30: { name: 'BMW M30B34', full: '3.4 R6 SOHC', layout: 'I6', cyl: 6, ps: 218, nm: 310, mass: 200, turbos: 0, tilt: 0.45,
    col: { block: 0x6f7378, cover: 0xb7bbc0, cover2: 0x8d9196, text: 0x1c69d4, intake: 0x2a2c30, box: 0x1d1e21 } },
  ford428: { name: 'Ford 428 V8', full: '7.0 V8 OHV 4V Police Interceptor', layout: 'V8', cyl: 8, ps: 365, nm: 569, mass: 283, turbos: 0,
    col: { block: 0x1f4e9c, cover: 0xd9dde2, cover2: 0xd9dde2, text: 0x1f4e9c, intake: 0x1f4e9c, box: 0xd9dde2, aircleaner: true } },
  sr20: { name: 'Nissan SR20DET', full: '2.0 R4 Turbo', layout: 'I4', cyl: 4, ps: 220, nm: 275, mass: 140, turbos: 1,
    col: { block: 0x8d9196, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xc8102e, intake: 0xa9adb2, box: 0x1d1e21 } },
  sr20r: { name: 'Nissan SR20DET Red Top', full: '2.0 R4 Turbo', layout: 'I4', cyl: 4, ps: 205, nm: 274, mass: 140, turbos: 1,
    col: { block: 0x8d9196, cover: 0xa8191f, cover2: 0xa8191f, text: 0xe8e8e8, intake: 0xa9adb2, box: 0x1d1e21 } },
  lampredi: { name: 'Lancia Lampredi', full: '2.0 R4 DOHC 16V Turbo', layout: 'I4', cyl: 4, ps: 210, nm: 300, mass: 160, turbos: 1,
    col: { block: 0x6f7378, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xf2c21a, intake: 0xb9bdc2, box: 0x1d1e21 } },
  audi5: { name: 'Audi 2.1 20V Turbo', full: '2.1 R5 Turbo 20V', layout: 'I5', cyl: 5, ps: 306, nm: 350, mass: 150, turbos: 1,
    col: { block: 0xa9adb2, cover: 0x9da1a6, cover2: 0x1c1d20, text: 0xc8102e, intake: 0xb9bdc2, box: 0x1d1e21 } },
  r13b: { name: 'Mazda 13B-REW', full: '1.3 Wankel Biturbo', layout: 'ROT', cyl: 6, ps: 255, nm: 294, mass: 120, turbos: 2,
    col: { block: 0xa9adb2, cover: 0x2a2c30, cover2: 0xa9adb2, text: 0xc8102e, intake: 0x2a2c30, box: 0x1d1e21 } },
  m64: { name: 'Porsche M30/69 SL', full: '3.3 Boxer-6 Turbo', layout: 'B6', cyl: 6, ps: 381, nm: 490, mass: 230, turbos: 1,
    col: { block: 0xa9adb2, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xd4af37, intake: 0x1c1d20, box: 0x1d1e21, fan: 0xe0a31a } },
  c30a: { name: 'Honda C30A', full: '3.0 V6 VTEC', layout: 'V6', cyl: 6, ps: 280, nm: 284, mass: 170, turbos: 0,
    col: { block: 0x8d9196, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xc8102e, intake: 0xb9bdc2, box: 0x1d1e21 } },
  rb26: { name: 'Nissan RB26DETT', full: '2.6 R6 Biturbo', layout: 'I6', cyl: 6, ps: 280, nm: 392, mass: 240, turbos: 2, itb: true,
    col: { block: 0x8d9196, cover: 0xa8191f, cover2: 0xa8191f, text: 0xe8e8e8, intake: 0xb9bdc2, box: 0x1d1e21 } },
  jz2: { name: 'Toyota 2JZ-GTE', full: '3.0 R6 Biturbo', layout: 'I6', cyl: 6, ps: 330, nm: 440, mass: 230, turbos: 2,
    col: { block: 0x8d9196, cover: 0x1c1d20, cover2: 0xb9bdc2, text: 0xc8102e, intake: 0xb9bdc2, box: 0x1d1e21 } },
  ej22: { name: 'Subaru EJ22G', full: '2.2 Boxer-4 Turbo', layout: 'B4', cyl: 4, ps: 280, nm: 363, mass: 150, turbos: 1,
    col: { block: 0x9a9ea3, cover: 0x1c1d20, cover2: 0xb9bdc2, text: 0xd0206e, intake: 0xa8191f, box: 0x1d1e21 } },
  ls6: { name: 'GM LS6', full: '5.7 V8 OHV', layout: 'V8', cyl: 8, ps: 411, nm: 542, mass: 195, turbos: 0,
    col: { block: 0xa9adb2, cover: 0xa8191f, cover2: 0x1c1d20, text: 0xe8e8e8, intake: 0x1c1d20, box: 0x1d1e21 } },
  ls3: { name: 'GM LS3', full: '6.2 V8 (Swap)', layout: 'V8', cyl: 8, ps: 436, nm: 575, mass: 190, turbos: 0,
    col: { block: 0xd2691e, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xe8e8e8, intake: 0x1c1d20, box: 0x1d1e21 } },
  v10: { name: 'Audi 5.2 FSI V10', full: '5.2 V10 (Swap)', layout: 'V10', cyl: 10, ps: 540, nm: 540, mass: 220, turbos: 0,
    col: { block: 0x8d9196, cover: 0x1c1d20, cover2: 0x1c1d20, text: 0xc8102e, intake: 0xa9adb2, box: 0x1d1e21 } },
  v12: { name: 'BMW S70/2 V12', full: '6.1 V12 (Swap)', layout: 'V12', cyl: 12, ps: 627, nm: 650, mass: 266, turbos: 0,
    col: { block: 0xa9adb2, cover: 0xd4af37, cover2: 0xd4af37, text: 0x1c1d20, intake: 0x1c1d20, box: 0x1d1e21 } },
};

// Autos. body = Form in carModel.js. paint = Werkslack (Index in PAINTS).
// cargo = Lohnbonus bei Lieferungen (Pickup). starter = wählbar als Startauto.
export const CARS = [
  { id: 'f150', wb: 2.97, wr: 0.375, ride: 0.24, body: 'f150', name: 'Ford F-150', year: 1976, engine: 'ford300', gears: 4, paint: 6, starter: true, cargo: 1.5, grip: 0.92, bias: 0.56, tough: 1.4,
    real: { ps: 147, nm: 360, kg: 1850, t100: 12.5, top: 160 },
    desc: 'Pickup mit 4,9-Liter-Reihensechser. Schwer, aber Drehmoment ohne Ende, robust, und die Ladefläche bringt +50 % Lohn bei Lieferungen.' },
  { id: 'mx5', wb: 2.265, wr: 0.29, ride: 0.12, body: 'mx5', name: 'Mazda MX-5 (NA)', year: 1995, engine: 'b6', gears: 5, paint: 0, starter: true, grip: 1.08, bias: 0.51,
    real: { ps: 115, nm: 135, kg: 990, t100: 8.8, top: 197 },
    desc: 'Kleiner Roadster mit Klappscheinwerfern. Wenig Leistung, aber leicht, wendig und ein geborener Drifter.' },
  { id: 'w201', wb: 2.665, wr: 0.31, ride: 0.14, body: 'w201', name: 'Mercedes 190 E 2.3', year: 1987, engine: 'm102', gears: 5, paint: 9, grip: 1.0, bias: 0.54,
    real: { ps: 136, nm: 205, kg: 1180, t100: 8.9, top: 212 },
    desc: 'Der „Baby-Benz“. Solide, komfortabel, Hinterradantrieb – unterschätzter Drift-Klassiker.' },
  { id: 'e24', wb: 2.625, wr: 0.32, ride: 0.14, body: 'e24', name: 'BMW 635 CSi (E24)', year: 1985, engine: 'm30', gears: 5, paint: 2, grip: 1.0, bias: 0.53,
    real: { ps: 218, nm: 310, kg: 1470, t100: 8.0, top: 225 },
    desc: 'Haifischnase und Reihensechser. Elegantes Gran-Turismo-Coupé der 80er.' },
  { id: 'mustang', wb: 2.74, wr: 0.33, ride: 0.2, body: 'mustang', name: 'Shelby GT500', year: 1968, engine: 'ford428', gears: 4, paint: 10, grip: 0.95, bias: 0.58,
    real: { ps: 365, nm: 569, kg: 1600, t100: 6.8, top: 212 },
    desc: 'Shelbys Mustang mit 7-Liter-V8. Bärenstark aus dem Keller, schwer auf der Nase, tanzt mit dem Heck.' },
  { id: 'sx180', wb: 2.475, wr: 0.31, ride: 0.14, body: 'sx180', name: 'Nissan 180SX', year: 1992, engine: 'sr20r', gears: 5, paint: 2, grip: 1.02, bias: 0.54,
    real: { ps: 205, nm: 274, kg: 1190, t100: 7.0, top: 228 },
    desc: 'Fließheck-Schwester der Silvia mit Klappscheinwerfern und SR20-Turbo. Leicht, handlich und in Japans Driftszene zu Hause.' },
  { id: 's14', wb: 2.525, wr: 0.31, ride: 0.13, body: 's14', name: 'Nissan Silvia S14', year: 1997, engine: 'sr20', gears: 5, paint: 1, grip: 1.04, bias: 0.53,
    real: { ps: 220, nm: 275, kg: 1240, t100: 6.6, top: 235 },
    desc: 'Leicht, Turbo, Hinterradantrieb: das Drift-Auto schlechthin.' },
  { id: 'delta', wb: 2.48, wr: 0.3, ride: 0.14, body: 'delta', name: 'Lancia Delta HF Integrale Evoluzione', year: 1991, engine: 'lampredi', gears: 5, paint: 0, grip: 1.14, bias: 0.6,
    real: { ps: 210, nm: 300, kg: 1300, t100: 5.7, top: 220 },
    desc: 'Rallye-Legende mit Allrad, breiten Backen und Dachspoiler. Quer eingebauter 16V-Turbo, kurzer Radstand, Traktion aus jeder Kehre.' },
  { id: 'rx7', wb: 2.425, wr: 0.31, ride: 0.12, body: 'rx7', name: 'Mazda RX-7 (FD)', year: 1993, engine: 'r13b', gears: 5, paint: 3, grip: 1.1, bias: 0.5,
    real: { ps: 255, nm: 294, kg: 1280, t100: 5.5, top: 250 },
    desc: 'Wankelmotor mit zwei Turbos, perfekte 50:50-Balance. Dreht bis in den Himmel.' },
  { id: 'p964', wb: 2.272, wr: 0.31, ride: 0.12, engineAt: 'rear', body: 'p964', name: 'Porsche 911 Turbo S (964)', year: 1992, engine: 'm64', gears: 5, paint: 0, grip: 1.12, bias: 0.4,
    real: { ps: 381, nm: 490, kg: 1290, t100: 4.7, top: 290 },
    desc: 'Leichtbau-Elfer mit Turbo-Boxer im Heck und breiten Backen. Traktion satt, aber das Heck will mitreden.' },
  { id: 'nsx', wb: 2.53, wr: 0.31, ride: 0.12, engineAt: 'mid', body: 'nsx', name: 'Honda NSX (NA1)', year: 1991, engine: 'c30a', gears: 5, paint: 1, grip: 1.16, bias: 0.42,
    real: { ps: 280, nm: 284, kg: 1370, t100: 5.6, top: 270 },
    desc: 'Mittelmotor-Sportwagen aus Aluminium mit VTEC. Präzise wie ein Skalpell.' },
  { id: 'impreza', wb: 2.52, wr: 0.31, ride: 0.14, body: 'impreza', name: 'Subaru Impreza 22B STi', year: 1998, engine: 'ej22', gears: 5, paint: 27, grip: 1.18, bias: 0.57,
    real: { ps: 280, nm: 363, kg: 1270, t100: 4.7, top: 248 },
    desc: 'Rallye-Legende mit breiten Backen und 2,2-Liter-Turbo-Boxer. Nur gut 400 Stück gebaut, Grip ohne Ende, dazu goldene Felgen.' },
  { id: 'r34', wb: 2.665, wr: 0.33, ride: 0.13, body: 'r34', name: 'Nissan Skyline GT-R (R34)', year: 1999, engine: 'rb26', gears: 6, paint: 11, grip: 1.2, bias: 0.55,
    real: { ps: 280, nm: 392, kg: 1560, t100: 4.9, top: 265 },
    desc: 'Godzilla. RB26 mit zwei Turbos, viel Grip, offiziell „nur“ 280 PS.' },
  { id: 'quattro', wb: 2.204, wr: 0.3, ride: 0.14, body: 'quattro', name: 'Audi Sport Quattro', year: 1984, engine: 'audi5', gears: 5, paint: 26, grip: 1.14, bias: 0.58,
    real: { ps: 306, nm: 350, kg: 1298, t100: 4.9, top: 250 },
    desc: 'Kurzer Gruppe-B-Ableger mit Fünfzylinder-Turbo und Allrad. Nur 2,20 m Radstand: beißt sich fest und dreht blitzschnell ein.' },
  { id: 'supra', wb: 2.55, wr: 0.33, ride: 0.13, body: 'supra', name: 'Toyota Supra Turbo (A80)', year: 1997, engine: 'jz2', gears: 6, paint: 12, grip: 1.14, bias: 0.53,
    real: { ps: 330, nm: 440, kg: 1570, t100: 4.7, top: 275 },
    desc: 'Die Legende mit dem 2JZ-GTE. Reihensechser mit zwei Turbos und unendlich tuningfähig.' },
  { id: 'c5', wb: 2.655, wr: 0.328, ride: 0.13, body: 'c5', name: 'Chevrolet Corvette Z06 (C5)', year: 2002, engine: 'ls6', gears: 6, paint: 3, grip: 1.18, bias: 0.52,
    real: { ps: 411, nm: 542, kg: 1414, t100: 4.2, top: 275 },
    desc: 'Leichter Kunststoff-Ami mit 5,7-Liter-V8 und Klappscheinwerfern. Festes Dach, Getriebe an der Hinterachse, Druck in jedem Gang.' },
];
// Abstimmung (aus scripts/calibrate.mjs): eff = Antriebs-Wirkungsgrad, cd = Luftwiderstand
export const CAL = {
  f150: { eff: 0.886, cd: 0.952 },
  mx5: { eff: 0.836, cd: 0.388 },
  w201: { eff: 0.804, cd: 0.344 },
  e24: { eff: 0.714, cd: 0.415 },
  mustang: { eff: 0.653, cd: 0.788 },
  sx180: { eff: 0.708, cd: 0.378 },
  s14: { eff: 0.742, cd: 0.392 },
  delta: { eff: 0.993, cd: 0.625 },
  rx7: { eff: 0.822, cd: 0.424 },
  p964: { eff: 0.638, cd: 0.312 },
  nsx: { eff: 0.805, cd: 0.359 },
  impreza: { eff: 0.996, cd: 0.585 },
  r34: { eff: 1.019, cd: 0.486 },
  quattro: { eff: 0.862, cd: 0.54 },
  supra: { eff: 0.965, cd: 0.488 },
  c5: { eff: 0.862, cd: 0.551 },
};
export const carById = (id) => CARS.find((c) => c.id === id) || CARS[1];

// Form der Drehmomentkurve (gleich wie in car.js): Leistungsmaximum relativ zum Drehmoment
const shape = (x) => { const k = (x - 0.65) / 0.65; return 0.62 + 0.38 * Math.max(0, 1 - k * k); };
let G_PEAK = 0;
for (let x = 0.3; x <= 1.0001; x += 0.001) G_PEAK = Math.max(G_PEAK, shape(x) * x);
// Höchstdrehzahl so, dass Spitzen-Nm UND Spitzen-PS stimmen
export function redline(ps, nm) { return Math.round(ps * 735.5 / (nm * G_PEAK * 2 * Math.PI / 60) ); }
export function peakPS(nm, maxRpm, boost = 0) { return nm * (1 + boost) * G_PEAK * maxRpm * 2 * Math.PI / 60 / 735.5; }

// Tuning-Teile, Garagen-Einrichtung, Spielstand (localStorage)

import { ENGINES, CARS, CAL, carById, redline, peakPS } from './cars.js';
export { CARS, carById, ENGINES };

// Teile. Leistungsteile wirken je nach Auto unterschiedlich (Preis richtet sich nach dem
// PS-Gewinn, siehe partPrice). model = welches Voxel-Modell im Laden/Motorraum gezeigt wird.
export const PARTS = {
  engine: {
    name: 'Motor', items: [
      { name: 'Serienmotor', price: 0, tool: 1, stage: 0, desc: 'Der Originalmotor des Autos.' },
      { name: 'Stage 1: Ansaugung + Chip', price: 0, tool: 1, stage: 1, tq: 1.1, rpm: 200, desc: 'Offener Sportluftfilter, Steuergerät neu abgestimmt.' },
      { name: 'Stage 2: Nockenwellen + Fächerkrümmer', price: 0, tool: 2, stage: 2, tq: 1.22, rpm: 600, desc: 'Scharfe Nockenwellen, Edelstahl-Krümmer, polierte Ventildeckel.' },
      { name: 'Swap: Toyota 2JZ-GTE', price: 0, tool: 3, swap: 'jz2', desc: '3.0 R6 Biturbo aus der Supra. Hält fast alles aus.' },
      { name: 'Swap: Nissan RB26DETT', price: 0, tool: 3, swap: 'rb26', desc: '2.6 R6 Biturbo aus dem GT-R, rote Ventildeckel.' },
      { name: 'Swap: GM LS3 V8', price: 0, tool: 3, swap: 'ls3', desc: '6.2 V8 aus der Corvette. Drehmoment-Hammer.' },
      { name: 'Swap: Audi 5.2 V10', price: 0, tool: 3, swap: 'v10', desc: '5.2 V10-Sauger aus R8 und Gallardo. Kreischt bis 8000.' },
      { name: 'Swap: BMW S70/2 V12', price: 0, tool: 3, swap: 'v12', desc: '6.1 V12 aus dem McLaren F1, Goldfolie im Motorraum.' },
    ],
  },
  turbo: {
    name: 'Lader', items: [
      { name: 'Serie', price: 0, tool: 1, boost: 0, lag: 0, desc: 'Wie ab Werk (Saugmotor oder Serien-Turbo).' },
      { name: 'Garrett GT28 (kleiner Turbo)', price: 0, tool: 2, boost: 0.25, lag: 0.45, turbo: 'small', desc: 'Spricht schnell an, mit Ladeluftkühler.' },
      { name: 'Garrett GT35 (großer Turbo)', price: 0, tool: 3, boost: 0.55, lag: 1.2, turbo: 'big', desc: 'Turboloch, dann Tritt ins Kreuz.' },
      { name: 'Roots-Kompressor', price: 0, tool: 3, boost: 0.3, lag: 0.08, turbo: 'roots', desc: 'Sofort Druck. Der Lader schaut aus der Motorhaube.' },
    ],
  },
  exhaust: {
    name: 'Auspuff', items: [
      { name: 'Serienauspuff', price: 0, tool: 1, tq: 1.0, loud: 1.0, kg: 0, desc: 'Leise und brav.' },
      { name: 'Edelstahl-Sportauspuff', price: 0, tool: 1, tq: 1.03, loud: 1.3, kg: -5, pipe: 'dual', desc: 'Zwei Endrohre, satter Klang.' },
      { name: 'Titan-Anlage', price: 0, tool: 2, tq: 1.05, loud: 1.45, kg: -12, pipe: 'titan', desc: 'Blau angelaufenes Titan, ein dickes Endrohr, sehr leicht.' },
      { name: 'Straight Pipe (Seitenausgang)', price: 0, tool: 3, tq: 1.06, loud: 1.8, kg: -15, pipe: 'side', desc: 'Kein Topf, Rohr vor dem Hinterrad raus. Extrem laut.' },
    ],
  },
  gearbox: {
    name: 'Getriebe', items: [
      { name: 'Seriengetriebe', price: 0, tool: 1, final: 1.0, shift: 0.32, desc: 'Wie ab Werk.' },
      { name: 'Kurze Übersetzung + Sperre', price: 1500, tool: 1, final: 1.12, shift: 0.22, desc: 'Zieht besser durch, weniger Spitze.' },
      { name: '6-Gang Sequenziell', price: 5000, tool: 2, n: 6, final: 1.05, shift: 0.07, desc: 'Blitzschnelle Gangwechsel.' },
    ],
  },
  suspension: {
    name: 'Federung', items: [
      { name: 'Serienfahrwerk', price: 0, tool: 1, height: 0, roll: 1.0, grip: 1.0, desc: 'Weich, viel Wanken.' },
      { name: 'Sportfahrwerk', price: 1000, tool: 1, height: -0.05, roll: 0.55, grip: 1.05, desc: 'Tiefer und straffer.' },
      { name: 'Gewindefahrwerk', price: 3000, tool: 2, height: -0.09, roll: 0.28, grip: 1.1, desc: 'Ganz tief, kaum Wanken.' },
    ],
  },
  tires: {
    name: 'Reifen', items: [
      { name: 'Serienreifen', price: 0, tool: 1, front: 0.95, rear: 0.95, desc: 'Ausgewogen.' },
      { name: 'Sportreifen', price: 800, tool: 1, front: 1.12, rear: 1.12, desc: 'Mehr Grip überall.' },
      { name: 'Drift-Reifen', price: 900, tool: 1, front: 1.12, rear: 0.86, desc: 'Vorne Grip, hinten rutschig.' },
      { name: 'Semislicks', price: 4000, tool: 3, front: 1.3, rear: 1.28, desc: 'Kleben am Asphalt.' },
    ],
  },
  lights: {
    name: 'Beleuchtung', items: [
      { name: 'Halogen', price: 0, tool: 1, color: 0xffd9a0, intensity: 40, range: 45, underglow: false, desc: 'Gelbliches Funzellicht.' },
      { name: 'Xenon', price: 600, tool: 1, color: 0xdfeaff, intensity: 90, range: 80, underglow: false, desc: 'Hell und kalt.' },
      { name: 'LED + Unterboden-Neon', price: 1500, tool: 2, color: 0xf4f8ff, intensity: 120, range: 95, underglow: true, desc: 'Neon unterm Auto (Farbe unter Lack wählbar).' },
    ],
  },
  rims: {
    name: 'Felgen', items: [
      { name: 'Serienfelgen', price: 0, tool: 1, rim: null, desc: 'Wie ab Werk.' },
      { name: 'Stahlfelgen', price: 300, tool: 1, rim: 'steel', desc: 'Mit Radkappe. Erfüllt ihren Zweck.' },
      { name: '5-Speichen Sport', price: 700, tool: 1, rim: 'five', desc: 'Klassisch, zeigt die Bremse.' },
      { name: 'Kreuzspeichen (Mesh)', price: 1600, tool: 2, rim: 'mesh', desc: 'Filigranes Netz-Design.' },
      { name: 'Deep Dish', price: 2200, tool: 2, rim: 'deep', desc: 'Breites Chrom-Horn, schwarze Speichen.' },
    ],
  },
  bodykit: {
    name: 'Bodykit', items: [
      { name: 'Serie', price: 0, tool: 1, grip: 1.0, drag: 1.0, desc: 'Original-Karosserie.' },
      { name: 'Street-Kit', price: 1800, tool: 1, grip: 1.03, drag: 0.93, lip: true, skirts: true, desc: 'Frontlippe + Seitenschweller.' },
      { name: 'Drift-Widebody', price: 6000, tool: 2, grip: 1.1, drag: 0.97, lip: true, skirts: true, wide: true, wing: true, desc: 'Breite Backen + Heckflügel.' },
    ],
  },
  hood: {
    name: 'Motorhaube', items: [
      { name: 'Serienhaube', price: 0, tool: 1, desc: 'Die Originalhaube, geschlossen.' },
      { name: 'Ohne Motorhaube', price: 350, tool: 1, off: true, kg: -14, drag: 1.03, desc: 'Haube komplett ab: Motor offen sichtbar, 14 kg leichter, etwas mehr Luftwiderstand.' },
    ],
  },
};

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
];
export const NEONS = [0x00e5ff, 0xff2bd6, 0x39ff14, 0xff3b1f, 0x8a5cff];

// Garagen-Einrichtung: Stufe 0 = nichts/Start
export const DECOR = {
  tool: { name: 'Werkstatt-Werkzeug', items: [
    { name: 'Alte Werkbank', price: 0, desc: 'Werkzeugstufe 1' },
    { name: 'Werkzeugwagen + Wand', price: 2500, desc: 'Werkzeugstufe 2 – schaltet bessere Teile frei' },
    { name: 'Profi-Werkzeug + Kompressor', price: 8000, desc: 'Werkzeugstufe 3 – alle Teile' },
  ] },
  walls: { name: 'Wände', items: [
    { name: 'Roher Backstein', price: 0 }, { name: 'Verputzt', price: 600 }, { name: 'Weiß + Rennstreifen', price: 1500 },
  ] },
  floor: { name: 'Boden', items: [
    { name: 'Rissiger Beton', price: 0 }, { name: 'Fliesen', price: 800 }, { name: 'Epoxid', price: 1800 }, { name: 'Schachbrett', price: 2500 },
  ] },
  light: { name: 'Beleuchtung', items: [
    { name: 'Eine Glühbirne', price: 0 }, { name: 'Neonröhren', price: 700 }, { name: 'LED + RGB-Streifen', price: 2200 },
  ] },
  poster: { name: 'Poster', items: [
    { name: 'Keine', price: 0 }, { name: 'Ein Poster', price: 150 }, { name: 'Poster-Wand', price: 600 },
  ] },
  sofa: { name: 'Sofa-Ecke', items: [
    { name: 'Leer', price: 0 }, { name: 'Alte Couch', price: 400 }, { name: 'Ledersofa + Tisch', price: 2000 },
  ] },
  gym: { name: 'Gym-Ecke', items: [
    { name: 'Leer', price: 0 }, { name: 'Hantelbank', price: 500 }, { name: 'Rack + Boxsack', price: 1800 },
  ] },
};

const SAVE_KEY = 'voxeldrift-save-v1';
const OLD_CARS = { kompakt: 0, pickup: 14000, coupe: 18000, muscle: 32000, super: 85000 };

// Neues Spiel: noch kein Auto – in der Garage wählt man F-150 oder MX-5 (starterPending)
export function defaultState() {
  const owned = {}, installed = {};
  for (const k of Object.keys(PARTS)) { owned[k] = [0]; installed[k] = 0; }
  const decor = {}, decorOwned = {};
  for (const k of Object.keys(DECOR)) { decor[k] = 0; decorOwned[k] = [0]; }
  return { money: 2000, bank: 0, rep: 0, owned, installed, paint: 0, paintsOwned: [0], neon: 0, decor, decorOwned, night: false, quality: 'auto', car: 'mx5', cars: [], setups: {}, starterPending: true, v: 2, weapons: ['pistole'], weapon: 'pistole', mag: {}, ammo: {} };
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
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const k of Object.keys(d.owned)) { if (!s.owned[k]) s.owned[k] = [0]; if (s.installed[k] === undefined) s.installed[k] = 0; }
  for (const k of Object.keys(d.decor)) { if (s.decor[k] === undefined) s.decor[k] = 0; if (!s.decorOwned[k]) s.decorOwned[k] = [0]; }
  if (s.cars.length && !s.cars.includes(s.car)) s.car = s.cars[0];
  if (!s.cars.length) s.starterPending = true;
  return s;
}
// Auto wechseln: Einbau/Lack des aktuellen Autos merken, den des neuen laden
export function switchCar(s, id) {
  if (s.cars.includes(s.car)) s.setups[s.car] = { installed: { ...s.installed }, paint: s.paint, neon: s.neon };
  const su = s.setups[id];
  s.car = id;
  if (su) { s.installed = { ...su.installed }; s.paint = su.paint; s.neon = su.neon; }
  else {
    for (const k of Object.keys(s.installed)) s.installed[k] = 0;
    s.paint = carById(id).paint ?? 0;
    if (!s.paintsOwned.includes(s.paint)) s.paintsOwned.push(s.paint);
  }
  for (const k of Object.keys(PARTS)) if (s.installed[k] === undefined) s.installed[k] = 0;
}
export function saveState(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { memoryStore = JSON.parse(JSON.stringify(s)); }
}
export function toolLevel(s) { return s.decor.tool + 1; }

// Welcher Motor steckt drin (Serie oder Swap)
export function engineOf(s) {
  const car = carById(s.car), e = PARTS.engine.items[s.installed.engine] || PARTS.engine.items[0];
  return ENGINES[e.swap || car.engine];
}

// Getriebe-Übersetzungen: n Gänge, geometrisch gestuft (1. Gang ≈ 3,4, letzter ≈ 0,85)
function gearSet(n) {
  const r1 = 3.4, rn = n >= 6 ? 0.8 : 0.86;
  return Array.from({ length: n }, (_, i) => +(r1 * Math.pow(rn / r1, i / (n - 1))).toFixed(3));
}

// Aus Auto + installierten Teilen Fahrwerte berechnen
export function computeStats(s) {
  const I = (k) => PARTS[k].items[s.installed[k]] || PARTS[k].items[0];
  const car = carById(s.car);
  const e = I('engine'), g = I('gearbox'), t = I('turbo'), ex = I('exhaust'), su = I('suspension'), ti = I('tires'), l = I('lights'), bk = I('bodykit'), rm = I('rims'), hd = I('hood');
  const stock = ENGINES[car.engine];
  const eng = ENGINES[e.swap || car.engine];
  const cal = { eff: 0.9, cd: 0.42, ...(CAL[car.id] || {}), wr: car.wr };
  const nm = eng.nm * (e.tq || 1) * ex.tq;
  const maxRpm = redline(eng.ps, eng.nm) + (e.rpm || 0) + (car.rpmAdd || 0);
  const mass = car.real.kg + (eng.mass - stock.mass) + ex.kg + (bk.wide ? 25 : 0) + (t.turbo ? 12 : 0) + (hd.kg || 0);
  // Gesamtübersetzung: bei Höchstdrehzahl im letzten Gang knapp über der Spitze, die die
  // Leistung hergibt (Serie = echte Spitze, mehr PS = mehr Spitze, Luftwiderstand ~ v³)
  const n = g.n || car.gears;
  const ratios = gearSet(n);
  const psNow = peakPS(nm, maxRpm, t.boost), psStock = stock.ps;
  const vTop = car.real.top / 3.6 * Math.cbrt(psNow / psStock) * 1.03;
  const finalStock = (maxRpm * 2 * Math.PI / 60) * cal.wr / (ratios[n - 1] * vTop);
  return {
    mass, body: car.body, carName: car.name, carId: car.id, engineId: e.swap || car.engine, engineStage: e.stage || 0,
    rim: rm.rim, caliper: s.installed.tires > 0 ? 0xd32f2f : 0x5e6266,
    torque: Math.round(nm), maxRpm, cyl: eng.cyl, layout: eng.layout,
    ratios, final: finalStock * g.final, shiftTime: g.shift, eff: cal.eff,
    boost: t.boost, lag: t.lag, turbo: t.boost > 0 || eng.turbos > 0, turboKind: t.turbo || null, stockTurbos: eng.turbos,
    scoop: t.turbo === 'roots', exhaust: ex.pipe || null, exLoud: ex.loud,
    rideHeight: Math.max(0.05, (car.ride ?? 0.14) + su.height), roll: su.roll,
    rideBase: Math.max(0.05, (car.ride ?? 0.14) + Math.min(...PARTS.suspension.items.map((x) => x.height))), // Karosserie-Bezug: tiefstes Fahrwerk
    muF: ti.front * su.grip * bk.grip * car.grip, muR: ti.rear * su.grip * bk.grip * car.grip,
    drag: cal.cd * bk.drag * (hd.drag || 1), noHood: !!hd.off, wheelR: cal.wr, wb: car.wb, engineAt: car.engineAt || 'front',
    light: l, underglow: l.underglow,
    lip: !!bk.lip, skirts: !!bk.skirts, wide: !!bk.wide, wing: !!bk.wing,
    frontBias: (car.bias ?? 0.53) + (eng.mass - stock.mass) / 2000 * (car.engineAt === 'rear' ? -1 : 1),
    paint: PAINTS[s.paint].color, neon: NEONS[s.neon],
    cargo: car.cargo || 1, tough: car.tough || 1,
  };
}

// Spitzenleistung (PS) aus der Drehmomentkurve
export function statPS(st) { return Math.round(peakPS(st.torque, st.maxRpm, st.boost)); }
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
// Startautos: fester Preis. Sonst steigt der Preis mit der Gesamtwertung (schneller als linear)
export function carPrice(id) {
  if (carById(id).starter) return 6000;
  return Math.round(1000 * Math.pow(1.075, carRating(id) - 20) / 500) * 500;
}
// Leistungsteile kosten je nach PS-Gewinn an genau diesem Auto
export function partPrice(s, k, i) {
  const it = PARTS[k].items[i];
  if (i === 0) return 0;
  if (!['engine', 'turbo', 'exhaust'].includes(k)) return it.price;
  const s0 = { ...s, installed: { ...s.installed, [k]: 0 } }, s1 = { ...s, installed: { ...s.installed, [k]: i } };
  const gain = Math.max(0, statPS(computeStats(s1)) - statPS(computeStats(s0)));
  const base = k === 'engine' ? (it.swap ? 6000 : 400) : k === 'turbo' ? 1200 : 300;
  const per = k === 'exhaust' ? 70 : 45;
  return Math.round((base + gain * per + (it.kg ? -it.kg * 40 : 0)) / 50) * 50;
}

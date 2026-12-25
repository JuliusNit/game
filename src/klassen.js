// Leistungsklassen D, C, B, A, S, S+: jedes Auto wird nach seinen gemessenen Fahrleistungen (perf.js measure:
// PS, Spitze, 0–100, Gewicht) eingestuft. Rennen (Straße und Drag) fährt man nur gegen Gegner derselben Klasse:
// buildMatch baut dafür ein Gegner-Auto mit demselben Leistungsindex (Auto auswählen, Teile dosieren, nachmessen).
import { computeStats, defaultState, PARTS, PAINTS, NEONS, FINISHES, LIVERIES } from './tuning.js';
import { CARS } from './cars.js';
import { measure } from './perf.js';

// lo = ab diesem Leistungsindex (nach oben offen); k = Faktor für Einsätze und Preisgeld
// Grenzen oben weit auseinander (Julius, 2026-12-23: „schwerer zu S+“): S+ braucht einen Riesen-Turbo im Topauto oder einen Motortausch
export const CLASSES = [
// color/fg = Farbe des Buchstabenfelds (S schwarz, S+ orange mit schwarzer Schrift, Julius 2026-12-20)
  { id: 'D', lo: 0, k: 0.3, color: '#3fa7d6', fg: '#fff' },
  { id: 'C', lo: 50, k: 0.5, color: '#2ecc71', fg: '#111' },
  { id: 'B', lo: 66, k: 0.8, color: '#f1c40f', fg: '#111' },
  { id: 'A', lo: 84, k: 1.2, color: '#e74c3c', fg: '#fff' },
  { id: 'S', lo: 105, k: 1.7, color: '#111', fg: '#fff' },
  { id: 'S+', lo: 135, k: 2.4, color: '#ff8c1a', fg: '#000' },
];
const hiOf = (ci) => (ci + 1 < CLASSES.length ? CLASSES[ci + 1].lo : 200);

// Leistungsindex wie die Gesamtwertung im Autohaus (perf.js rating), aber nach oben offen,
// damit getunte Autos über 100 weiter unterschieden werden
export function perfIndex(st) {
  const m = measure(st), c = (v) => Math.max(0, v);
  return 100 * (0.3 * c(m.ps / 450) + 0.25 * c((m.top - 120) / 180) + 0.3 * c((14 - m.t100) / 10.5) + 0.15 * c((2000 - m.kg) / 1100));
}
export function classOfIndex(x) { let i = 0; while (i + 1 < CLASSES.length && x >= CLASSES[i + 1].lo) i++; return i; }
export const classOf = (st) => classOfIndex(perfIndex(st));
// Abzeichen: Buchstabenfeld in Klassenfarbe, optional daneben dunkles Zahlenfeld (Leistungsindex × 10)
export const classBadge = (ci, num) => `<span class="kl"><b style="background:${CLASSES[ci].color};color:${CLASSES[ci].fg}">${CLASSES[ci].id}</b>${num != null ? `<i>${num}</i>` : ''}</span>`;
export const perfBadge = (st) => { const x = perfIndex(st); return classBadge(classOfIndex(x), Math.round(x * 10)); };

// Was Gegner einer Klasse verbauen dürfen (Julius, 2026-12-23: kein ultra krasses Auto in A). Zahlen = Plätze in PARTS,
// mehrfach = häufiger. perf = nach Leistung sortiert, davon wird je nach Zielwert dosiert (Auspuff und Lader sieht man:
// Rohre durch die Haube und Blower gibt es erst in S+). kit = [Chance, erlaubte Komplett-Sets], nie gemischte Sets.
const BAU = [
  { perf: { engine: [0, 1, 2, 3, 4], intake: [0, 1, 2], turbo: [0], exhaust: [0, 1], gearbox: [0, 1, 2], tires: [0] },
    front: [0, 0, 1], side: [0], rear: [0], fender: [0], wing: [0], hood: [0], rims: [0, 0, 1], suspension: [0, 0, 1], brakes: [0], kit: [0, []], finish: [0], livery: [0], rimColor: [0] },
  { perf: { engine: [0, 1, 2, 3], intake: [0, 1, 2], turbo: [0, 1], exhaust: [0, 1], gearbox: [0, 1, 2], tires: [0, 1] },
    front: [0, 1, 1], side: [0, 1], rear: [0, 0, 1], fender: [0], wing: [0, 0, 1], hood: [0], rims: [1, 2, 5, 6, 9], suspension: [1, 2], brakes: [0, 1], kit: [0, []], finish: [0, 0, 1], livery: [0, 0, 0, 2], rimColor: [0, 1, 2] },
  { perf: { engine: [0, 1, 2, 3, 4], intake: [0, 1, 2, 3], turbo: [0, 1, 2], exhaust: [0, 1, 2], gearbox: [0, 1, 2, 3], tires: [0, 1] },
    front: [1, 2], side: [1], rear: [0, 1], fender: [0, 1], wing: [0, 1, 1], hood: [0, 0, 3], rims: [2, 3, 5, 6, 7], suspension: [2, 3], brakes: [1], kit: [0.2, [1]], finish: [0, 1], livery: [0, 0, 1, 2], rimColor: [0, 1, 2, 3, 6] },
  { perf: { engine: [0, 1, 2, 3, 4], intake: [0, 1, 2, 3], turbo: [0, 1, 2], exhaust: [1, 2, 4], gearbox: [0, 1, 2, 3, 4], tires: [1, 1, 3] },
    front: [2, 2, 3], side: [1, 2], rear: [1], fender: [1], wing: [1, 2, 5], hood: [0, 2, 3, 6], rims: [2, 3, 5, 6, 7], suspension: [3, 4], brakes: [1, 2], kit: [0.35, [1, 2]], finish: [1, 1, 2], livery: [0, 0, 1, 2, 5], rimColor: [0, 2, 3, 5, 6] },
  { perf: { engine: [1, 2, 3, 4], intake: [1, 2, 3, 4], turbo: [0, 1, 2, 5, 3], exhaust: [2, 4, 3], gearbox: [2, 3, 4, 5], tires: [1, 3] }, swap: true,
    front: [3, 4], side: [2], rear: [1, 2], fender: [1, 2, 3], wing: [2, 3, 5, 6, 7], hood: [2, 3, 4, 6, 7], rims: [3, 4, 5, 7, 8], suspension: [4, 5], brakes: [2], kit: [0.6, [2, 3, 6]], finish: [1, 2, 3, 4], livery: [0, 1, 4, 5, 8], rimColor: [0, 2, 3, 5, 6] },
  { perf: { engine: [4], intake: [2, 3, 4], turbo: [0, 1, 2, 9, 5, 3, 10, 4], exhaust: [3, 5, 7], gearbox: [3, 4, 5], tires: [3] }, swap: true,
    front: [4], side: [2], rear: [2], fender: [3, 4], wing: [3, 4, 6, 7, 8], hood: [2, 4, 7, 8], rims: [3, 4, 7, 8, 10], suspension: [5, 6], brakes: [3], kit: [0.85, [3, 4, 5, 6]], finish: [2, 3, 4, 5], livery: [1, 3, 4, 5, 6, 7], rimColor: [0, 3, 4, 5, 7] },
];
const KIT_KEYS = ['front', 'side', 'rear', 'fender'], LOOK = [...KIT_KEYS, 'wing', 'hood', 'rims', 'suspension', 'brakes'];
const SWAPS = PARTS.swap.items.map((x, i) => (x.swap ? i : -1)).filter((i) => i >= 0);
const PERF = Object.keys(BAU[0].perf), ONE = PERF.map(() => 1);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function pickLook(ci, glow) {
  const B = BAU[ci], look = {};
  for (const k of LOOK) look[k] = pick(B[k]);
  if (Math.random() < B.kit[0]) { const ki = pick(B.kit[1]); for (const k of KIT_KEYS) look[k] = Math.max(0, PARTS[k].items.findIndex((x) => x.fromKit === ki)); }
  return { inst: look, paint: Math.floor(Math.random() * PAINTS.length), accent: Math.floor(Math.random() * PAINTS.length), rimColor: pick(B.rimColor),
    finish: Math.min(FINISHES.length - 1, pick(B.finish)), livery: Math.min(LIVERIES.length - 1, pick(B.livery)), glow };
}
// f 0–1 = wie viel Leistung aus dem, was die Klasse erlaubt; swap = Platz eines Tauschmotors (sonst null)
function make(ci, car, f, jit, look, swap = null) {
  const s = defaultState();
  s.car = car; s.cars = [car];
  PERF.forEach((k, j) => { const L = BAU[ci].perf[k]; s.installed[k] = L[Math.max(0, Math.min(L.length - 1, Math.round((L.length - 1) * f * jit[j])))]; });
  if (swap != null) { s.installed.swap = swap; s.installed.engine = Math.max(0, Math.min(4, Math.round(4 * f * jit[0]))); }   // Tauschmotor: Motorteile von Serie bis Stage 4
  if (look) {
    Object.assign(s.installed, look.inst);
    Object.assign(s, { paint: look.paint, accent: look.accent, rimColor: look.rimColor, finish: look.finish, livery: look.livery });
    s.installed.lights = ci < 2 ? 0 : 1;
  }
  const st = computeStats(s);
  if (!st.carName) st.carName = car;
  // Unterboden-Licht je Klasse (carModel.js): D/C zwei Röhren an den Schwellern, ab B rundum, S/S+ kräftiger
  if (look?.glow != null) { st.underglow = true; st.neon = NEONS[look.glow % NEONS.length]; st.glowLvl = GLOW[ci]; }
  return st;
}
const GLOW = [0, 0, 1, 1, 2, 2];
// Spanne je Auto und Klasse: wenigste bis meiste erlaubte Leistung (Optik Serie), einmal gemessen
const span = [];
function spans(ci) {
  return span[ci] ||= CARS.filter((c) => !c.noRace).flatMap((c) => [null, ...(BAU[ci].swap && c.id !== 'f150' ? SWAPS : [])].map((swap) => ({ id: c.id, swap,
    lo: perfIndex(make(ci, c.id, 0, ONE, null, swap)), hi: perfIndex(make(ci, c.id, 1, ONE, null, swap)) })));
}

// Gegner-Auto, das zum Auto des Spielers passt: gleicher Leistungsindex x (± spread), immer in Klasse ci und mit
// Teilen, die zur Klasse passen (BAU). car = Wunschmodell (z. B. das des Spielers); glow = Nummer der Neonfarbe (NEONS)
export function buildMatch(ci, x, { car = null, spread = 1.5, glow = null, oft = null } = {}) {
  const lo = CLASSES[ci].lo, hi = hiOf(ci);
  const target = Math.max(lo + 0.5, Math.min(hi - 0.5, x + (Math.random() * 2 - 1) * spread));
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const all = spans(ci), fits = mix(all.filter((s) => s.lo <= target && s.hi >= target));
  // jedes Modell gleich wahrscheinlich, auch wenn es mit mehreren Motoren passt; Wunschmodell zuerst
  const seen = new Set(), pool = [...fits.filter((s) => s.id === car).slice(0, 2), ...fits.filter((s) => s.id !== car && !seen.has(s.id) && seen.add(s.id))];
  if (!pool.length) pool.push(...[...all].sort((a, b) => Math.max(a.lo - target, target - a.hi) - Math.max(b.lo - target, target - b.hi)).slice(0, 3));
  // großes Feld (oft = { Modell: wie oft schon dabei }): das seltenste Modell, das in der Klasse höchstens 14 Punkte entfernt ist
  if (oft) {
    const weg = (s) => Math.max(0, s.lo - target, target - s.hi), frei = mix(all.filter((s) => s.lo < hi && s.hi >= lo && weg(s) <= 14));
    frei.sort((a, b) => (oft[a.id] || 0) - (oft[b.id] || 0) || weg(a) - weg(b));
    if (frei.length) pool.splice(0, pool.length, frei[0]);
  }
  let best = null;
  for (const c of pool.slice(0, 5)) {
    const look = pickLook(ci, glow), jit = PERF.map(() => 0.8 + Math.random() * 0.4);
    let f0 = 0, f1 = 1.3;
    for (let it = 0; it < 8; it++) {
      const f = (f0 + f1) / 2, st = make(ci, c.id, f, jit, look, c.swap), v = perfIndex(st), miss = Math.abs(v - target) + (v < lo || v >= hi ? 20 : 0);
      if (!best || miss < best.miss) best = { st, miss };
      if (v < target) f0 = f; else f1 = f;
    }
    if (best.miss < spread + 1.5) break;
  }
  return best.st;
}

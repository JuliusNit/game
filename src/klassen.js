// Leistungsklassen D, C, B, A, S, S+: jedes Auto wird nach seinen gemessenen Fahrleistungen (perf.js measure:
// PS, Spitze, 0–100, Gewicht) eingestuft. Rennen (Straße und Drag) fährt man nur gegen Gegner derselben Klasse:
// buildInClass baut dafür ein Gegner-Auto, das genau in eine Klasse fällt (Auto auswählen, Teile dosieren, nachmessen).
import { computeStats, defaultState, PARTS, PAINTS } from './tuning.js';
import { CARS } from './cars.js';
import { measure } from './perf.js';

// lo = ab diesem Leistungsindex (nach oben offen); k = Faktor für Einsätze und Preisgeld
export const CLASSES = [
// color/fg = Farbe des Buchstabenfelds (S schwarz, S+ orange mit schwarzer Schrift, Julius 2026-12-20)
  { id: 'D', lo: 0, k: 0.3, color: '#3fa7d6', fg: '#fff' },
  { id: 'C', lo: 50, k: 0.5, color: '#2ecc71', fg: '#111' },
  { id: 'B', lo: 65, k: 0.8, color: '#f1c40f', fg: '#111' },
  { id: 'A', lo: 80, k: 1.2, color: '#e74c3c', fg: '#fff' },
  { id: 'S', lo: 95, k: 1.7, color: '#111', fg: '#fff' },
  { id: 'S+', lo: 115, k: 2.4, color: '#ff8c1a', fg: '#000' },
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

const PERF = ['engine', 'intake', 'turbo', 'exhaust', 'gearbox', 'tires'];
const LOOK = ['front', 'side', 'rear', 'fender', 'wing', 'rims'];
// Leistungsteile ohne Motortausch (Swap-Motoren hängen hinten an der Liste)
const nPerf = (k) => PARTS[k].items.filter((x) => !x.swap).length;
function make(car, f, jit, look) {
  const s = defaultState();
  s.car = car; s.cars = [car];
  PERF.forEach((k, j) => { s.installed[k] = Math.max(0, Math.min(nPerf(k) - 1, Math.round((nPerf(k) - 1) * f * jit[j]))); });
  for (const k of LOOK) s.installed[k] = Math.round((PARTS[k].items.length - 1) * look[k]);
  s.installed.suspension = Math.round((PARTS.suspension.items.length - 1) * look.suspension);
  s.paint = look.paint; s.rimColor = look.rimColor;
  const st = computeStats(s);
  if (!st.carName) st.carName = car;
  return st;
}
// Spanne je Auto: Serie bis voll getunt (Optik Serie), einmal gemessen
let span = null;
function spans() {
  if (span) return span;
  const look0 = { suspension: 0, paint: 1, rimColor: 0 }; for (const k of LOOK) look0[k] = 0;
  const one = [1, 1, 1, 1, 1, 1];
  span = CARS.filter((c) => !c.noRace).map((c) => ({ id: c.id, lo: perfIndex(make(c.id, 0, one, look0)), hi: perfIndex(make(c.id, 1, one, look0)) }));
  return span;
}

// Gegner-Auto in Klasse ci; level 0–2 (Locker/Ernst/Profi) = eher unten, Mitte oder oben in der Klasse
export function buildInClass(ci, level = 1) {
  const lo = CLASSES[ci].lo, hi = hiOf(ci);
  const cand = spans().filter((s) => s.lo < hi - 1 && s.hi >= lo + 1);
  const pool = cand.length ? cand : [...spans()].sort((a, b) => Math.abs(a.lo - lo) - Math.abs(b.lo - lo)).slice(0, 1);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let best = null;
  for (const c of pool.slice(0, 4)) {
    const look = { suspension: 0.3 + Math.random() * 0.7, paint: 1 + Math.floor(Math.random() * (PAINTS.length - 1)), rimColor: Math.floor(Math.random() * 4) };
    const lf = 0.2 + 0.25 * level;
    for (const k of LOOK) look[k] = Math.min(1, lf * (0.4 + Math.random() * 1.2));
    const jit = PERF.map(() => 0.75 + Math.random() * 0.5);
    // Ziel innerhalb der Klasse (und dessen, was das Auto kann), dann Teile-Anteil per Halbierung suchen
    const a = Math.max(lo + 1, c.lo), b = Math.min(hi - 1, c.hi);
    const target = a + (b - a) * Math.min(1, Math.max(0, (level + Math.random()) / 3));
    let f0 = 0, f1 = 1, st = null, x = 0;
    for (let it = 0; it < 6; it++) {
      const f = (f0 + f1) / 2;
      st = make(c.id, f, jit, look); x = perfIndex(st);
      if (x < target) f0 = f; else f1 = f;
    }
    if (x < lo || x >= hi) { st = make(c.id, (f0 + f1) / 2, jit, look); x = perfIndex(st); }
    const miss = x < lo ? lo - x : x >= hi ? x - hi + 1 : 0;
    if (!best || miss < best.miss) best = { st, miss };
    if (!miss) break;
  }
  return best.st;
}

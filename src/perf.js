// Fahrleistungen messen: das Auto fährt in der echten Fahrphysik auf einer leeren Ebene
// (Vollgas aus dem Stand). So zeigen Balken und Werte immer, was das Auto im Spiel wirklich kann.
import { Car } from './car.js';
import { statPS } from './tuning.js';

const FLAT = { topAt: () => 0, isWater: () => false };
const cache = new Map();

export function measure(st) {
  const key = JSON.stringify([st.mass, st.torque, st.maxRpm, st.ratios, st.final, st.shiftTime, st.eff, st.boost, st.lag, st.cBoost, st.cKind, st.muR, st.muF, st.drag, st.wheelR, st.wb, st.frontBias]);
  if (cache.has(key)) return cache.get(key);
  const car = new Car(st, FLAT);
  car.reset(0, 0, 0, 0);
  const dt = 1 / 30;
  let t = 0, t100 = null, vmax = 0, still = 0;
  const inp = { throttle: 1, brake: 0, steer: 0, handbrake: false };
  while (t < 120) {
    car.update(dt, inp);
    t += dt;
    const kmh = car.vx * 3.6;
    if (t100 === null && kmh >= 100) t100 = t;
    if (kmh > vmax + 0.05) { vmax = kmh; still = 0; } else still += dt;
    if (t100 !== null && still > 3) break;
  }
  const r = { ps: statPS(st), nm: st.torque, kg: Math.round(st.mass), t100: t100 ?? 99, top: Math.round(vmax) };
  cache.set(key, r);
  return r;
}

// Gesamtwertung 0–100 (Leistung, Spitze, Beschleunigung, Leichtigkeit) – sortiert das Autohaus
export function rating(m) {
  const c = (v) => Math.max(0, Math.min(1, v));
  return Math.round(100 * (0.3 * c(m.ps / 450) + 0.25 * c((m.top - 120) / 180) + 0.3 * c((14 - m.t100) / 10.5) + 0.15 * c((2000 - m.kg) / 1100)));
}
// Balken-Skalen (Maximum je Wert; bei 0–100 und Gewicht ist weniger besser)
export const BAR_SCALE = { ps: [0, 700], nm: [0, 800], top: [100, 340], t100: [14, 2.5], kg: [2000, 800] };

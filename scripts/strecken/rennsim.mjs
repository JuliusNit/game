// Rennen ohne Browser simulieren: node --import ./scripts/strecken/hook.mjs scripts/strecken/rennsim.mjs [id,id…|ci|alle] [Läufe] [Grip des Spieler-Bots]
// Der „Spieler“ ist ein Bot, der ohne Tempo-Anpassung fährt (Grip 0,5 = vorsichtig, 0,6 = ordentlich, 0,7 = gut).
// Ausgabe je Rennen: Siegquote, Zeiten, Abstand zum Ersten, Positionswechsel, Kontakte, Drifts, Hänger.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine, speedProfile } from '../../src/rennlinie.js';
import { Gegner, FAHRER, track, fahrerfeld, startplatz, spielerPlatz } from '../../src/gegner.js';
import { Rennbarriere } from '../../src/rennbarriere.js';
import { buildMatch, CLASSES } from '../../src/klassen.js';
import { Car } from '../../src/car.js';
import { carBody, writeCar, knock, boxContact, resolve } from '../../src/physics.js';
const w = new SpielWelt(), nav = new Nav(w), sel = process.argv[2] || 'alle', N = +(process.argv[3] || 3), PG = +(process.argv[4] || 0.6);
const mix = (ci, x, i, oft) => { const s = buildMatch(ci, x, { oft: i ? oft : null }); oft[s.carId] = (oft[s.carId] || 0) + 1; return s; };   // gemischtes Feld wie im Spiel
const dt = 1 / 60, MID = [40, 58, 75, 94, 119, 152];
const K = {}, BN = {}, ANG = []; let stoesse = 0, draussen = 0, sumW = 0, sumN = 0, hang = 0;
for (const p of KLASSENRENNEN) {
  if (sel !== 'alle' && !sel.split(',').includes(p.id) && +sel !== p.ci) continue;
  const line = buildLine(buildRoute(nav, p.wp, w, p.laps), w);
  const wall = process.env.OHNE ? null : new Rennbarriere(line, w); let bande = 0, drau = 0;   // OHNE=1: ohne Absperrung
  const R = { win: 0, t: [], lead: [], swaps: 0, hit: 0, dr: 0, reset: 0, gapMax: 0, near: 0, frames: 0, spread: 0, driftT: 0, npcT: [] };
  for (let run = 0; run < N; run++) {
    const x = MID[p.ci], cars = [], mein = spielerPlatz(p.n), sl = (i) => (i < mein ? i : i + 1);
    const mk = (st, i) => { const q = startplatz(line, i, p.n), c = new Car(st, w); c.reset(q.x, q.z, q.h, q.y + 0.2); cars.push(c); return c; };
    const oft = {}; const foes = fahrerfeld(p.opp, p.n - 1, p.ci).map((id, i) => Object.assign(new Gegner(mk({ ...mix(p.ci, x, i, oft) }, sl(i)), FAHRER[id], line, i, 1, p.ci, p.n), { idx: startplatz(line, sl(i), p.n).i }));
    const me = new Gegner(mk({ ...buildMatch(p.ci, x) }, mein), { spur: 0.1, schlenker: 0.3, block: 0, druck: 0.2, drift: 0.2, koennen: 1 }, line, 0);
    me.prof = speedProfile(line, 9.81 * Math.min(me.car.st.muF, me.car.st.muR) * PG, 6.5); me.me = true; me.react = 0.3; me.idx = startplatz(line, mein, p.n).i;
    const all = [me, ...foes]; let t = 0, lastPos = null, touch = 0;
    while (t < 400 && all.some((o) => o.done == null) && !(me.done != null && t > me.done + 15)) {
      t += dt;
      for (const o of all) if (!o.weg) { o.locate(); if (o !== me && o.done != null && t - o.done > 2.5 && foes.length > 3) { o.weg = true; o.car.y -= 500; } }
      for (const o of all) {
        if (t < o.react || o.weg) continue;
        if (o !== me) o.adapt(dt, me, line.total);
        if (o !== me && t > 3) { if (o.driftOn && !o.dOn) { o.dOn = true; o.dMax = 0; } if (o.dOn) { o.dMax = Math.max(o.dMax, Math.abs(o.car.beta)); if (!o.driftOn) { o.dOn = false; ANG.push(o.dMax * 57.3); } } } if (o.driftOn) o.dT = t; o.car.update(dt, o.drive(dt, all.filter((q) => q !== o), []));
        if (o.needsReset) { if (process.env.RESETS && o !== me) console.log('  reset', p.id, o.art.name, 'i', o.idx, o.car.x.toFixed(0), o.car.z.toFixed(0), 'off', o.off.toFixed(1), 'lost', o.lost.toFixed(1), 'Kurve R', line.turns.find((q) => q.i1 > o.idx - 15)?.R.toFixed(0), 'Drift vor', (t - (o.dT ?? -99)).toFixed(1)); o.resetToLine(); if (o !== me) R.reset++; }
        if (wall) { const h = wall.collide(o.car, o.idx); if (h > 2 && t > (o.bT ?? -9) + 0.6) { o.bT = t; bande++; if (o !== me) { const T = line.turns.find((q) => q.i1 > o.idx - 25), a = !T || o.idx < T.i0 - 4 ? 'gerade' : o.idx <= T.i1 ? 'kurve' : 'ausgang', s = T && a !== 'gerade' ? (Math.sign(o.lat) === T.sg ? ' innen' : ' außen') : ''; const k = a + s + (Math.abs(o.car.beta) > 0.3 ? ' quer' : ''); BN[k] = (BN[k] || 0) + 1; } } if (o.done == null && wall.dist(o.car.x, o.car.z, o.idx + wall.E - 14, o.idx + wall.E + 30) > 0.3) drau++; }
        if (o.done == null && o.idx >= line.pts.length - 3) o.done = t;
      }
      for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i], b = cars[j]; if (Math.hypot(a.x - b.x, a.z - b.z) > 6 || Math.abs(a.y - b.y) > 2) continue;
        const A = carBody(a), B = carBody(b), ct = boxContact(A, B); if (!ct) continue;
        const v0 = [A.vx, A.vz], imp = resolve(A, B, ct, 0.3, 0.5); writeCar(a, A); writeCar(b, B);
        if (imp > 0) { const d = Math.hypot(A.vx - v0[0], A.vz - v0[1]); knock(a, d); knock(b, d); if (d > 0.8 && t > touch + 0.7) { R.hit++; touch = t; if (a === me.car || b === me.car) { const fo = foes.find((q) => q.car === a || q.car === b), g = fo.s - me.s, k = Math.abs(g) < 3.8 ? 'seite' : g < 0 ? 'auffahren' : 'ich'; K[k] = (K[k] || 0) + 1; } else K.unter = (K.unter || 0) + 1; } }
      }
      const pos = foes.filter((o) => o.s > me.s).length; if (lastPos !== null && pos !== lastPos && t > 4) R.swaps++; lastPos = pos;
      if (me.done == null && t > 3) { R.frames++; if (foes.some((o) => Math.abs(o.s - me.s) < 20)) R.near++; for (const o of foes) if (o.car.drifting) R.driftT += dt; }
    }
    const foeT = foes.map((o) => o.done ?? 999), best = Math.min(...foeT); R.platz = (R.platz || '') + ' ' + (1 + foeT.filter((v) => v < (me.done ?? 999)).length);
    if (me.done != null && me.done < best) R.win++;
    R.t.push(me.done ?? 999); R.npcT.push(best); R.lead.push((me.done ?? 999) - best); R.dr += foes.reduce((s, o) => s + o.drifts, 0);
  }
  const av = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  stoesse += bande; draussen += drau;
  sumW += R.win; sumN += N; hang += R.reset;
  console.log(p.id, CLASSES[p.ci].id.padEnd(2), p.name.padEnd(24), `${p.n} Autos`, `Sieg ${R.win}/${N}`, 'Platz' + R.platz, `Zeit ${av(R.t).toFixed(0)} s (Ø ${(line.total / av(R.t) * 3.6).toFixed(0)} km/h)`, 'Abstand', R.lead.map((v) => v.toFixed(1)).join(' '), '| nah dran', Math.round(R.near / R.frames * 100) + '%', 'Wechsel', (R.swaps / N).toFixed(1), 'Kontakt', (R.hit / N).toFixed(1), 'Drifts', (R.dr / N).toFixed(1), `${(R.driftT / N).toFixed(1)} s`, 'Reset', R.reset);
}
if (!process.env.OHNE) console.log('Bande: harte Stöße je Rennen', (stoesse / sumN).toFixed(1), 'Bilder außerhalb', draussen, JSON.stringify(BN));
console.log('gesamt Siege', sumW, '/', sumN, 'Resets', hang, JSON.stringify(K), 'Driftwinkel Median', Math.round(ANG.sort((a, b) => a - b)[ANG.length >> 1]) + '°, oberes Viertel ab', Math.round(ANG[(ANG.length * 0.75) | 0]) + '°');

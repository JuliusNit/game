// Ein Gegner allein auf jeder Strecke: Wandkontakte, größte Abweichung, Zeit. [ci]
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { Gegner, FAHRER } from '../../src/gegner.js';
import { buildMatch } from '../../src/klassen.js';
import { Car } from '../../src/car.js';
const w = new SpielWelt(), nav = new Nav(w), MID = [40, 57, 72, 87, 104, 125], dt = 1 / 60;
for (const p of KLASSENRENNEN) {
  if (process.argv[2] && +process.argv[2] !== p.ci) continue;
  const line = buildLine(buildRoute(nav, p.wp, w, p.laps), w);
  for (const id of p.opp) {
    const st = buildMatch(p.ci, MID[p.ci]), g = new Gegner(new Car(st, w), FAHRER[id], line, 0), hits = []; g.resetToLine();
    let t = 0, last = -9, off = 0, resets = 0;
    while (g.done == null && t < 300) {
      t += dt; g.locate(); g.car.update(dt, g.drive(dt, [], []));
      off = Math.max(off, g.off);
      if (g.car.impact > 1 && t - last > 1) { last = t; const q = line.pts[g.idx]; hits.push(`${g.idx}@${g.car.x.toFixed(0)},${g.car.z.toFixed(0)} v${g.car.speed.toFixed(0)}/${g.prof[g.idx].toFixed(0)} off${g.lat.toFixed(1)} want${g.want.toFixed(1)} [${q.wl.toFixed(1)}|${q.wr.toFixed(1)}] ${g.driftOn ? 'DRIFT' : ''}`); }
      if (g.needsReset) { g.resetToLine(); resets++; }
      if (g.idx >= line.pts.length - 3) g.done = t;
    }
    if (hits.length || resets || off > 5) console.log(p.id, FAHRER[id].name, st.carName, `${t.toFixed(0)} s off ${off.toFixed(1)} resets ${resets}`, hits.slice(0, 4).join(' · '));
  }
}

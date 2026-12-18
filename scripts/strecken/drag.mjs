// Prüft die Drag-Strecken der neuen Welt wie StreetRaces.prepDrag (Fahrbahn, Stufen, Hindernisse auf beiden Spuren + Bremsweg)
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { POOL } from '../../src/neuwelt/strecken.js';
import { StreetRaces } from '../../src/streetrace.js';
const w = new SpielWelt();
const fake = Object.create(StreetRaces.prototype); fake.c = { world: w };
for (const p of POOL.filter((q) => q.kind === 'drag')) {
  const ok = fake.prepDrag(p);
  console.log(p.id.padEnd(12), ok ? 'OK' : 'NICHT FREI', ok ? `y ${p.strip.y.toFixed(2)} Spuren ${p.strip.lanes.map((v) => v.toFixed(1)).join('/')} Breite rechts ${fake.gateAt([{ x: p.a[0], z: p.a[1], y: p.strip.y }, { x: p.a[0] + p.strip.dx * 10, z: p.a[1] + p.strip.dz * 10, y: p.strip.y }], 0).wr.toFixed(1)}` : '');
}
// Ampel-Mast: steht neben der Fahrbahn, nicht in einem Gebäude (Höhe ≈ Gehweg)
for (const p of POOL.filter((q) => q.kind === 'drag' && q.strip)) {
  const S = p.strip, x = S.x + S.dx * 6 - S.dz * S.tree, z = S.z + S.dz * 6 + S.dx * S.tree, t = w.topAt(x, z, S.y + 3);
  console.log(p.id.padEnd(12), 'Mast', x.toFixed(1), z.toFixed(1), 'Straße', w.isRoad(x, z, t + 0.3), 'Höhe', (t - S.y).toFixed(2));
}

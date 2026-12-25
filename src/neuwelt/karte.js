// Kartenbild der neuen Welt (Minikarte, große Karte, Makler-Karte): PX Pixel je Meter.
// Unterste Schicht: Gelände, Wasser, Gehwege, Gewerbehöfe (hell, damit sie nicht wie Straßen aussehen) und die
// Häuser in ihrer echten Farbe von oben (Dächer aus denselben Bauplänen wie die 3D-Häuser). Darüber die Straßen als
// saubere Linien nach Rang: Tunnel gestrichelt, Straßen, Bahn, Brücken, Rampen und ganz oben der Highway in Orange.
import { PALETTE } from '../blocks.js';
import { Cols } from './vox.js';
import { towerVox } from './hochhaus.js';
import { bankhausVox } from './bankhaus.js';
import { fuzoKarte } from './fussgaengerzone.js';

export const PX = 2;
// Dünne Dachplatten sind bei 2 Voxeln/m oft 0 Voxel dick; ohne Mindestdicke sähe man streifenweise ins Haus
class DachCols extends Cols { add(k, y0, y1, mat) { super.add(k, y0, Math.max(y1, y0 + 1), mat); } }
const CH = 32;
const F = { wasser: 0x2f78ab, gehweg: 0xd2cec2, hof: 0xdcc48c, haus: 0x857a6d };
const S = { strasse: '#4b4f57', rand: '#2c2f35', bruecke: '#e6e2d6', highway: '#f2992e', hwRand: '#5a3408', hwMitte: '#8a4f0c', rampe: '#ffc861', bahn: '#23252a', bahnHell: '#d9d6cc', tunnel: '#3d424b' };

// zusammenhängende Stücke einer Straße, für die ok(i) gilt, als Pfad
function pfad(ctx, R, ok) {
  let an = false;
  ctx.beginPath();
  for (let i = 0; i < R.n; i++) {
    if (!ok(i)) { an = false; continue; }
    if (!an) { ctx.moveTo(R.x[i], R.z[i]); an = true; } else if (i % 3 === 0 || i === R.n - 1 || !ok(i + 1)) ctx.lineTo(R.x[i], R.z[i]);
  }
}
function linie(ctx, R, breite, farbe, ok = () => true, cap = 'butt', strich = []) {
  ctx.lineWidth = breite; ctx.strokeStyle = farbe; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.setLineDash(strich);
  pfad(ctx, R, ok); ctx.stroke(); ctx.setLineDash([]);
}

// Straßennetz in das (auf Meter skalierte) Bild malen
function strassen(W, ctx) {
  const cls = (R) => R.spec.cls, hw = W.roads.filter((R) => cls(R) === 'highway'), rampen = W.roads.filter((R) => cls(R) === 'ramp');
  const bahn = W.roads.filter((R) => R.cls.rail), rest = W.roads.filter((R) => !R.cls.rail && cls(R) !== 'highway' && cls(R) !== 'ramp');
  const b = (R) => R.half * 2, tief = (R) => (i) => R.type[i] === -1 && !!R.cov[i], oben = (R) => (i) => R.type[i] === 1, boden = (R) => (i) => R.type[i] !== 1 && !tief(R)(i);
  for (const R of rest) linie(ctx, R, b(R) * 0.7, S.tunnel, tief(R), 'butt', [6, 5]);
  for (const R of rest) linie(ctx, R, b(R) + 1.5, S.rand, boden(R));
  for (const R of rest) linie(ctx, R, b(R), S.strasse, boden(R), 'round');
  for (const R of rest) linie(ctx, R, b(R) + 3, S.bruecke, oben(R));
  for (const R of rest) linie(ctx, R, b(R), S.strasse, oben(R), 'round');
  for (const R of bahn) { linie(ctx, R, 4, S.bahn); linie(ctx, R, 2, S.bahnHell, undefined, 'butt', [5, 5]); }
  // Rampen und Highway: erst alle Ränder, dann alle Flächen, damit die Anschlüsse ohne Strich ineinanderlaufen
  for (const R of rampen) linie(ctx, R, b(R) + 3, S.hwRand);
  for (const R of hw) linie(ctx, R, b(R) + 4, S.hwRand);
  for (const R of rampen) linie(ctx, R, b(R), S.rampe);
  for (const R of hw) linie(ctx, R, b(R), S.highway);
  for (const R of hw) linie(ctx, R, 1.2, S.hwMitte);
}

// Das Bild steht sofort (Häuser einfarbig graubraun); die echten Dächer kosten ~2 s Rechenzeit und kommen
// deshalb nebenbei: schritt(ms) je Bild aufrufen, bis fertig. Gemalt wird in Streifen von einer Kachelreihe.
export class Karte {
  constructor(W, N, G) {
    Object.assign(this, { W, N, G, M: N * PX, NC: N / CH, k: 0, reihe: 0, fertig: false });
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = this.M;
    this.ctx = this.canvas.getContext('2d');
    this.id = new Uint8Array(this.M * this.M); this.hoch = new Int16Array(this.M * this.M);   // oberstes Material und Höhe je Pixel
    this.male(0, this.M);
  }
  // true, wenn sich das Bild geändert hat
  schritt(ms) {
    if (this.fertig) return false;
    const t0 = performance.now(), { NC, M } = this, H = CH * PX;
    do {
      if (this.k < NC * NC) this.dach(this.k % NC, Math.floor(this.k / NC));
      this.k++;
      // Reihe r malen, wenn auch die Reihe darunter bekannt ist (Schattenkante)
      if (this.k % NC === 0 && this.k >= 2 * NC) {
        const r = this.k / NC - 2; this.male(r * H, H);
        if (r === NC - 1) { this.fertig = true; this.id = this.hoch = null; }
        return true;
      }
    } while (performance.now() - t0 < ms || this.k > NC * NC);
    return false;
  }
  // oberste Farbe je halbem Meter einer Kachel aus den Bauplänen der 3D-Häuser
  dach(ci, cj) {
    const list = this.W.tw?.get(ci + this.NC * cj), C = new DachCols(ci * CH, cj * CH, CH * PX, PX);
    towerVox(C, list); bankhausVox(C);
    if (!C.ne) return;
    for (let j = 0; j < C.n; j++) for (let i = 0; i < C.n; i++) {
      let top = -1e9, mat = 0;
      for (let q = C.head[i + C.n * j]; q >= 0; q = C.e[q * 4 + 3]) if (C.e[q * 4 + 2] && C.e[q * 4 + 1] >= top) { top = C.e[q * 4 + 1]; mat = C.e[q * 4 + 2]; }
      if (mat) { const o = ci * CH * PX + i + this.M * (cj * CH * PX + j); this.id[o] = mat; this.hoch[o] = top; }
    }
  }
  male(z0, h) {
    const { W, N, G, M, id, hoch, ctx } = this, img = ctx.createImageData(M, h), d = img.data;
    for (let z = z0; z < z0 + h; z++) for (let x = 0; x < M; x++) {
      const c = (x / PX | 0) + N * (z / PX | 0), k = x + M * z, o = (x + M * (z - z0)) * 4, hm = W.house ? W.house[c] : 0;
      let col = PALETTE[W.surf[c]]?.color ?? 0x5fa83b, sh = 0.88 + (W.th[c] - G) * 0.015;
      if (W.wat[c]) { col = F.wasser; sh = 1; } else if (W.foot[c] || W.walk?.[c]) { col = F.gehweg; sh = 1; }
      if (hm === 4) { col = F.hof; sh = 1; } else if (hm) { col = F.haus; sh = 1; }
      const fz = fuzoKarte((x + 0.5) / PX, (z + 0.5) / PX); if (fz >= 0) { col = fz; sh = 1; }   // Fußgängerzone
      // Dach nur, wo wirklich ein Haus steht (nicht Autos, Zäune, Lampen): Grundriss oder deutlich höher als der Boden
      if (id[k] && ((hm && hm !== 4) || hoch[k] / PX > W.th[c] + 2.5)) {
        col = PALETTE[id[k]]?.color ?? F.haus; sh = 1;
        // Licht von Nordwesten: Kante zum tieferen Nachbarn unten rechts dunkel, oben links hell
        const y = hoch[k], ab = (q) => (q >= 0 && q < M * M ? y - (id[q] ? hoch[q] : W.th[c] * PX) : 0);
        if (ab(k + 1) > 3 || ab(k + M) > 3) sh = 0.6; else if (ab(k - 1) > 3 || ab(k - M) > 3) sh = 1.18;
      }
      d[o] = ((col >> 16) & 255) * sh; d[o + 1] = ((col >> 8) & 255) * sh; d[o + 2] = (col & 255) * sh; d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, z0);
    ctx.save(); ctx.beginPath(); ctx.rect(0, z0, M, h); ctx.clip(); ctx.scale(PX, PX);
    strassen(W, ctx);
    ctx.restore();
  }
}

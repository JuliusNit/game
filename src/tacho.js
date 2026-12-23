// Kombiinstrument als Pixel-Art (132x54): links Drehzahlmesser, Mitte Gang-Kreis mit km/h als Zahl
// darüber, rechts Tacho. Die schwarze Blende folgt der Form. Ladedruck und Nitro: kleine Balken
// unten in den beiden Uhren, nur wenn eingebaut.
const W = 132, H = 54;
const DL = { x: 27, y: 27, r: 23 }, DR = { x: 105, y: 27, r: 23 }, GC = { x: 66, y: 34, r: 14 };
const A0 = 225, SWEEP = 270; // Zeiger: unten links bis unten rechts, im Uhrzeigersinn

const SMALL = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], K: ['101', '110', '100', '110', '101'], M: ['101', '111', '111', '101', '101'],
  H: ['101', '101', '111', '101', '101'], '/': ['001', '001', '010', '100', '100'], R: ['110', '101', '110', '101', '101'], P: ['111', '101', '111', '100', '100'],
};
const BIG = {
  0: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'], 1: ['00110', '01110', '00110', '00110', '00110', '00110', '01111'],
  2: ['01110', '11011', '00011', '00110', '01100', '11000', '11111'], 3: ['11110', '00011', '00011', '01110', '00011', '00011', '11110'],
  4: ['00111', '01011', '11011', '11111', '00011', '00011', '00011'], 5: ['11111', '11000', '11110', '00011', '00011', '11011', '01110'],
  6: ['01110', '11000', '11110', '11011', '11011', '11011', '01110'], 7: ['11111', '00011', '00110', '00110', '01100', '01100', '01100'],
  8: ['01110', '11011', '11011', '01110', '11011', '11011', '01110'], 9: ['01110', '11011', '11011', '01111', '00011', '00011', '01110'],
  R: ['11110', '11011', '11011', '11110', '11100', '11010', '11011'], '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
};

function text(ctx, font, str, cx, y, col, s = 1) {
  const gl = [...str].map((c) => font[c]).filter(Boolean);
  let x = Math.round(cx - (gl.reduce((a, g) => a + g[0].length + 1, 0) - 1) * s / 2);
  ctx.fillStyle = col;
  for (const g of gl) {
    g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') ctx.fillRect(x + i * s, y + j * s, s, s); }));
    x += (g[0].length + 1) * s;
  }
}
const polar = (d, f, r) => { const a = (A0 - f * SWEEP) * Math.PI / 180; return [d.x + Math.cos(a) * r, d.y - Math.sin(a) * r]; };

// Abstand zur Blendenform (negativ = innen): drei Kreise, Zahlenfeld oben, Steg dazwischen
function shape(x, y) {
  const c = (d, p) => Math.hypot(x - d.x, y - d.y) - d.r - p;
  const box = (x0, y0, x1, y1) => Math.max(x0 - x, x - x1, y0 - y, y - y1);
  return Math.min(c(DL, 3.5), c(DR, 3.5), c(GC, 4.5), box(44, 1.5, 88, 20), box(40, 14, 92, 44));
}
function dial(ctx, d, max, step, minor, red, unit) {
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < H; y++) for (let x = d.x - d.r - 1; x <= d.x + d.r; x++) {
    const dx = x + 0.5 - d.x, dy = y + 0.5 - d.y, r = Math.hypot(dx, dy), l = (-dx - dy) / (r || 1);
    if (r > d.r) continue;
    let col = r > 21.6 ? (l > 0.5 ? '#c3c9d1' : l > -0.3 ? '#7d848e' : '#4f555e') : r > 20.6 ? '#0b0c0e' : '#1a1d22';
    if (red < 1 && r <= 20.6 && r > 18.4) { // roter Bereich
      const f = ((A0 - Math.atan2(-dy, dx) * 180 / Math.PI + 720) % 360) / SWEEP;
      if (f >= red && f <= 1) col = '#c0301f';
    }
    px(x, y, col);
  }
  const n = Math.round(max / minor);
  for (let i = 0; i <= n; i++) {
    const v = i * minor, big = Math.abs(v / step - Math.round(v / step)) < 1e-6;
    for (let r = big ? 17 : 19; r <= 20; r += 0.5) { const [x, y] = polar(d, i / n, r); px(Math.floor(x), Math.floor(y), big ? '#ffffff' : '#8d949e'); }
    if (big && !(i === n && String(v).length > 1)) { const [x, y] = polar(d, i / n, String(v).length > 2 ? 11.5 : 13); text(ctx, SMALL, String(v), x, Math.round(y - 2.5), '#d9dde3'); }
  }
  // letzte mehrstellige Zahl weggelassen: dort steht die Einheit
  text(ctx, SMALL, unit, d.x + (unit.length > 3 ? 2 : 0), d.y + 7, '#8d949e');
}
function needle(ctx, d, f) {
  f = Math.max(0, Math.min(1, f));
  const seen = new Set(), dot = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1); };
  const a = (A0 - f * SWEEP) * Math.PI / 180, nx = Math.sin(a), ny = Math.cos(a); // quer zum Zeiger
  for (let r = -4; r <= 18; r += 0.4) {
    const [x, y] = polar(d, f, r), w = r < 11 ? 0.6 : 0.1;
    for (const o of [-w, w]) { const X = Math.floor(x + nx * o), Y = Math.floor(y + ny * o); if (!seen.has(X * 99 + Y)) { seen.add(X * 99 + Y); dot(X, Y, r > 13 ? '#ffb199' : '#ff4a2e'); } }
  }
  for (let y = -3; y < 3; y++) for (let x = -3; x < 3; x++) if (Math.hypot(x + 0.5, y + 0.5) < 3.1) dot(d.x + x, d.y + y, x + y < -2 ? '#8d949e' : '#33373e');
}
const bar = (ctx, d, f, col) => {
  const x = d.x - 8, y = d.y + 14, w = 16;
  ctx.fillStyle = '#0b0c0e'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = '#33373e'; ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(Math.max(0, Math.min(1, f)) * w), 3);
};

export class Tacho {
  constructor(cv) {
    cv.width = W; cv.height = H;
    this.ctx = cv.getContext('2d');
    this.back = document.createElement('canvas'); this.back.width = W; this.back.height = H;
    this.key = null; this.last = null;
  }
  // Hintergrund: Blende, Skalen, Gang-Kreis (nur neu, wenn sich die Skalen ändern)
  drawBack(maxRpm, rpmTop, vTop) {
    const ctx = this.back.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const s = shape(x + 0.5, y + 0.5);
      if (s > 0) continue;
      const up = shape(x - 0.5, y - 0.5);
      ctx.fillStyle = s > -1 ? '#000000' : s > -2 ? (up > s ? '#3a3f47' : '#16181c') : '#0d0e11';
      ctx.fillRect(x, y, 1, 1);
    }
    dial(ctx, DL, rpmTop, rpmTop > 10 ? 2 : 1, 0.5, maxRpm * 0.92 / 1000 / rpmTop, 'RPM');
    dial(ctx, DR, vTop, vTop / 4, vTop / 16, 2, 'KM/H');
    for (let y = 0; y < H; y++) for (let x = 48; x < 84; x++) {
      const dx = x + 0.5 - GC.x, dy = y + 0.5 - GC.y, r = Math.hypot(dx, dy), l = (-dx - dy) / (r || 1);
      if (r > GC.r) continue;
      ctx.fillStyle = r > 12.6 ? (l > 0.5 ? '#c3c9d1' : l > -0.3 ? '#7d848e' : '#4f555e') : r > 11.6 ? '#0b0c0e' : '#1a1d22';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // o: rpm, maxRpm, kmh, vmax (km/h), gear, boost / nitro (0..1 oder null = nicht eingebaut)
  update(o) {
    const rpmTop = Math.ceil(o.maxRpm / 1000 + 0.2);
    const vTop = [200, 240, 320, 400, 480, 600].find((v) => v >= o.vmax) || 800;
    const key = [o.maxRpm, rpmTop, vTop].join();
    if (key !== this.key) { this.key = key; this.last = null; this.drawBack(o.maxRpm, rpmTop, vTop); }
    const fr = Math.round(o.rpm / 1000 / rpmTop * 270) / 270, fv = Math.round(o.kmh / vTop * 270) / 270;
    const q = (f) => (f == null ? null : Math.round(f * 16) / 16);
    const kmh = String(Math.round(o.kmh)), b = q(o.boost), n = q(o.nitro);
    const now = [fr, fv, kmh, o.gear, b, n].join();
    if (now === this.last) return; // nichts Sichtbares geändert
    this.last = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(this.back, 0, 0);
    if (b != null) bar(ctx, DL, b, '#5dade2');
    if (n != null) bar(ctx, DR, n, '#3a7bff');
    text(ctx, BIG, kmh, GC.x, 4, '#ffffff', 2);
    text(ctx, BIG, o.gear, GC.x, GC.y - 7, '#f39c12', 2);
    needle(ctx, DL, fr);
    needle(ctx, DR, fv);
  }
}

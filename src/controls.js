// Steuerung: Touch (links Gas + stufenlose Bremse mit Drift-Zone oben, rechts Lenkrad zum Kurbeln) + Tastatur
const MAX_WHEEL = 300; // Grad Lenkradeinschlag bis Vollanschlag
const MIN_GAS = 0.15;  // Gas, wenn das Pedal ganz unten angetippt wird
const MIN_BRAKE = 0.2; // Bremskraft ganz unten auf dem Bremspedal
const BRAKE_DRIFT = 0.8; // ab dieser Fingerhöhe (oberste 20 %) = Drift-Zone (Hinterräder blockieren)

export class Controls {
  constructor() {
    this.throttle = 0; this.brake = 0; this.handbrake = false;
    this.wheelDeg = 0;       // aktueller Lenkradwinkel (+ = rechts)
    this.wheelHeld = false;
    this.keys = {};
    this.touchUsed = false;
    this.btn = { gas: false, hb: false, brake: false, fire: false, nos: false };

    window.addEventListener('keydown', (e) => { this.keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    const bindBtn = (id, key) => {
      const el = document.getElementById(id);
      const set = (v) => (e) => { e.preventDefault(); this.btn[key] = v; el.classList.toggle('down', v); this.touchUsed = true; };
      el.addEventListener('pointerdown', (e) => { el.setPointerCapture?.(e.pointerId); set(true)(e); });
      el.addEventListener('pointerup', set(false));
      el.addEventListener('pointercancel', set(false));
      el.addEventListener('lostpointercapture', () => { this.btn[key] = false; el.classList.remove('down'); });
    };
    bindBtn('btn-fire', 'fire');
    bindBtn('btn-jump', 'jump');
    bindBtn('btn-nos', 'nos');
    this.nosEl = document.getElementById('btn-nos');
    this.nosCv = document.getElementById('nos-px');
    this.nosDrawn = null;
    drawJumpIcon(document.getElementById('jump-px'));
    drawFireButton(document.getElementById('fire-px'));
    drawReloadIcon(document.getElementById('reload-px'));
    drawScopeButton(document.getElementById('scopebtn-px'));
    drawScopeView(document.getElementById('scope-px'));
    drawPauseIcon(document.getElementById('pause-px'));
    drawCamIcon(document.getElementById('cam-px'));

    // Gaspedal stufenlos: je weiter oben der Finger auf dem Pedal, desto mehr Gas.
    // Ganz unten = MIN_GAS, ganz oben = Vollgas. Der Finger darf beim Halten rauf/runter rutschen.
    this.gasEl = document.getElementById('btn-gas');
    this.gasCv = document.getElementById('gas-px');
    this.brakeCv = document.getElementById('brake-px');
    this.gasRows = -1; this.brakeDrawn = null; // nur neu zeichnen, wenn sich etwas ändert
    this.gasAmount = 0;
    let gasPid = null;
    const gasFromY = (e) => {
      const r = this.gasEl.getBoundingClientRect();
      const rel = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
      return MIN_GAS + (1 - MIN_GAS) * rel;
    };
    this.gasEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gasPid = e.pointerId; this.gasEl.setPointerCapture?.(e.pointerId);
      this.btn.gas = true; this.gasAmount = gasFromY(e); this.touchUsed = true;
    });
    this.gasEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== gasPid) return;
      e.preventDefault();
      this.gasAmount = gasFromY(e);
    });
    const gasEnd = (e) => { if (e.pointerId !== gasPid) return; gasPid = null; this.btn.gas = false; this.gasAmount = 0; };
    this.gasEl.addEventListener('pointerup', gasEnd);
    this.gasEl.addEventListener('pointercancel', gasEnd);
    this.gasEl.addEventListener('lostpointercapture', gasEnd);

    // Bremspedal stufenlos wie das Gas: je weiter oben, desto stärker. Ganz oben (Drift-Zone)
    // blockieren die Hinterräder → ein Tipp dort + lenken = Drift. Im Stillstand: rückwärts.
    this.brakeEl = document.getElementById('btn-brake');
    this.brakePos = 0; // 0 = nicht gedrückt, sonst Fingerhöhe 0..1 auf dem Pedal
    let brakePid = null;
    const brakeFromY = (e) => {
      // gemessen über der Gummifläche des Pixel-Pedals, damit Anzeige und Wirkung übereinstimmen
      const r = this.brakeEl.getBoundingClientRect();
      const yPx = (e.clientY - r.top) / r.height * BRAKE_H;
      return Math.max(0.001, Math.min(1, (BRAKE_BOT + 1 - yPx) / BRAKE_ROWS));
    };
    this.brakeEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      brakePid = e.pointerId; this.brakeEl.setPointerCapture?.(e.pointerId);
      this.btn.brake = true; this.brakePos = brakeFromY(e); this.touchUsed = true;
    });
    this.brakeEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== brakePid) return;
      e.preventDefault();
      this.brakePos = brakeFromY(e);
    });
    const brakeEnd = (e) => { if (e.pointerId !== brakePid) return; brakePid = null; this.btn.brake = false; this.brakePos = 0; };
    this.brakeEl.addEventListener('pointerup', brakeEnd);
    this.brakeEl.addEventListener('pointercancel', brakeEnd);
    this.brakeEl.addEventListener('lostpointercapture', brakeEnd);

    // Lenkrad: Winkel des Daumens um die Radmitte wird aufsummiert ("kurbeln")
    const zone = document.getElementById('wheel-zone');
    this.wheelEl = document.getElementById('wheel');
    drawPixelWheel(this.wheelEl);
    let pid = null, lastAng = 0, hornId = null;
    this.hornBtn = false;
    const center = () => {
      const r = this.wheelEl.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
    };
    const angOf = (e) => { const c = center(); return { a: Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI, d: Math.hypot(e.clientX - c.x, e.clientY - c.y) / c.r }; };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      // Mitte des Lenkrads = Hupe
      if (angOf(e).d < 0.3) { hornId = e.pointerId; this.hornBtn = true; zone.setPointerCapture?.(e.pointerId); return; }
      if (pid !== null) return;
      pid = e.pointerId; zone.setPointerCapture?.(e.pointerId);
      lastAng = angOf(e).a; this.wheelHeld = true; this.touchUsed = true;
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      e.preventDefault();
      const { a, d } = angOf(e);
      let delta = a - lastAng;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      lastAng = a;
      if (d < 0.18) return; // zu nah an der Mitte -> Winkel unzuverlässig
      this.wheelDeg = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, this.wheelDeg + delta));
    });
    const end = (e) => { if (e.pointerId === hornId) { hornId = null; this.hornBtn = false; return; } if (e.pointerId !== pid) return; pid = null; this.wheelHeld = false; };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    // Zu Fuß: Knopf im großen Kreis (rechts). Richtung = Laufrichtung, Abstand zur Mitte = Tempo
    this.stick = { x: 0, y: 0 };
    const sz = document.getElementById('stick-zone'), base = document.getElementById('stick'), knob = document.getElementById('stick-knob');
    drawPixelStick(document.getElementById('stick-px'));
    drawPixelKnob(document.getElementById('knob-px'));
    let spid = null;
    const setStick = (e) => {
      const r = base.getBoundingClientRect();
      const R = r.width / 2 * 0.6; // Knopf bleibt im Ring
      let dx = (e.clientX - (r.left + r.width / 2)) / R, dy = (e.clientY - (r.top + r.height / 2)) / R;
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      this.stick.x = dx; this.stick.y = -dy;
      knob.style.transform = `translate(${(dx * R).toFixed(1)}px, ${(dy * R).toFixed(1)}px)`;
    };
    sz.addEventListener('pointerdown', (e) => { e.preventDefault(); if (spid !== null) return; spid = e.pointerId; try { sz.setPointerCapture(e.pointerId); } catch {} this.touchUsed = true; base.classList.add('down'); setStick(e); });
    sz.addEventListener('pointermove', (e) => { if (e.pointerId !== spid) return; e.preventDefault(); setStick(e); });
    const sEnd = (e) => { if (e.pointerId !== spid) return; spid = null; this.stick.x = 0; this.stick.y = 0; knob.style.transform = ''; base.classList.remove('down'); };
    sz.addEventListener('pointerup', sEnd);
    sz.addEventListener('pointercancel', sEnd);
    sz.addEventListener('lostpointercapture', sEnd);
  }

  // Laufrichtung zu Fuß: Knopf im Kreis oder WASD/Pfeile (x = rechts, y = vorwärts, Länge ≤ 1)
  get move() {
    const k = this.keys;
    let x = this.stick.x + ((k.KeyD || k.ArrowRight) ? 1 : 0) - ((k.KeyA || k.ArrowLeft) ? 1 : 0);
    let y = this.stick.y + ((k.KeyW || k.ArrowUp) ? 1 : 0) - ((k.KeyS || k.ArrowDown) ? 1 : 0);
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y, run: !(k.ShiftLeft || k.ShiftRight) };
  }

  // car: für automatisches Gegenlenken beim Loslassen (wie Nachlauf beim echten Auto)
  update(dt, car) {
    const k = this.keys;
    const kbGas = k.KeyW || k.ArrowUp, kbBrake = k.KeyS || k.ArrowDown;
    const kbL = k.KeyA || k.ArrowLeft, kbR = k.KeyD || k.ArrowRight;
    // Bremse: Fingerhöhe auf dem Pedal; Tastatur S/↓ = kräftig bremsen, Leertaste = ganz oben (Drift)
    const pos = Math.max(this.btn.brake ? this.brakePos : 0, k.Space ? 1 : kbBrake ? BRAKE_DRIFT * 0.9 : 0);
    const driftZone = pos >= BRAKE_DRIFT;
    // Drift-Zone wirkt nur in voller Vorwärtsfahrt; im Stand/rückwärts ist sie einfach volle Bremse (= rückwärts)
    const rolling = !!car && car.vx > 3 && !car.reverse;
    this.handbrake = driftZone && rolling;
    this.brake = pos <= 0 || this.handbrake ? 0 : MIN_BRAKE + (1 - MIN_BRAKE) * Math.min(1, pos / BRAKE_DRIFT);
    this.brakeEl.classList.toggle('down', pos > 0);
    this.brakeEl.style.transform = pos > 0 ? `perspective(400px) rotateX(${(Math.min(1, pos) * 22).toFixed(1)}deg)` : '';
    const bRows = pos <= 0 ? 0 : Math.max(1, Math.ceil(Math.min(1, pos) * BRAKE_ROWS));
    if (bRows !== this.brakeDrawn) { this.brakeDrawn = bRows; drawPixelBrake(this.brakeCv, bRows); }
    // Tastatur: W/↑ = Vollgas, mit Shift nur halbes Gas
    const kbAmount = kbGas ? (k.ShiftLeft || k.ShiftRight ? 0.5 : 1) : 0;
    this.throttle = Math.max(this.btn.gas ? this.gasAmount : 0, kbAmount);
    // Pedal kippt je nach Gasstellung nach hinten, Füllstand zeigt die Menge
    this.gasEl.classList.toggle('down', this.throttle > 0);
    this.gasEl.style.transform = `perspective(400px) rotateX(${(this.throttle * 22).toFixed(1)}deg)`;
    const rows = Math.round(this.throttle * GAS_ROWS);
    if (rows !== this.gasRows) { this.gasRows = rows; drawPixelGas(this.gasCv, rows); }
    this.horn = !!(this.hornBtn || k.KeyH);
    this.fire = !!(this.btn.fire || k.KeyF);
    this.jump = !!(this.btn.jump || k.Space);

    if (kbL || kbR) {
      const dir = (kbR ? 1 : 0) - (kbL ? 1 : 0);
      this.wheelDeg += dir * 520 * dt;
      this.wheelDeg = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, this.wheelDeg));
    } else if (!this.wheelHeld) {
      // Lenkrad dreht sich von selbst zurück. Im Drift auf Mitte (das Auto lenkt dort selbst
      // gegen), sonst leicht Richtung Gegenlenken wie Nachlauf beim echten Auto
      let target = 0;
      if (car && car.speed > 6 && !car.driftMode) target = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, -car.beta / 0.6 * MAX_WHEEL * 0.8));
      const rate = 900 * dt;
      const d = target - this.wheelDeg;
      this.wheelDeg += Math.max(-rate, Math.min(rate, d));
    }
    this.wheelEl.style.transform = `rotate(${this.wheelDeg}deg)`;
  }

  // NOS-Knopf: nur mit eingebautem Nitro; grau, gedrückt blau, leer halb durchsichtig
  setNos(on, voll) {
    this.nosEl.classList.toggle('hidden', !on);
    if (!on) { this.btn.nos = false; return; }
    if (this.btn.nos !== this.nosDrawn) { this.nosDrawn = this.btn.nos; drawNosButton(this.nosCv, this.btn.nos); }
    this.nosEl.style.opacity = voll ? '1' : '0.45';
  }

  get steer() { return this.wheelDeg / MAX_WHEEL; }
  input() { return { throttle: this.throttle, brake: this.brake, handbrake: this.handbrake, steer: this.steer }; }
}

// Gaspedal als Pixel-Art (24x40): Stehpedal, oben breit, unten schmal, Gelenk am Boden.
// rows = wie viele Gummi-Rillenzeilen von unten grün leuchten (Gasmenge)
const GAS_ROWS = 30; // Zeilen der Gummifläche (y 3..32)
function drawPixelGas(cv, rows) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const W = 24, PH = 36; // Platte y 0..35, darunter Gelenk
  ctx.clearRect(0, 0, W, 40);
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < PH; y++) {
    const inset = y < 3 ? 3 - y : Math.round((y - 3) * 3 / (PH - 4)); // abgeschrägte Ecken oben, nach unten schmaler
    for (let x = inset; x < W - inset; x++) {
      const dl = x - inset, dr = W - 1 - inset - x, dt = y, db = PH - 1 - y;
      const d = Math.min(dl, dr, dt, db);
      let col;
      if (d === 0) col = '#0b0c0e';
      else if (d === 1) col = (dl === 1 || dt === 1) && dr > 1 && db > 1 ? '#c3c9d1' : '#5b6069'; // Metallrand, Licht oben links
      else if (d === 2) col = '#2a2d33';
      else {
        const lit = PH - 4 - y < rows; // von unten gefüllt
        const rib = (y % 3) === 0;
        if (lit) col = (PH - 4 - y === rows - 1) ? '#c8ffd9' : rib ? '#6cf09a' : '#2e9d55';
        else col = rib ? '#3d424a' : '#1a1c20';
      }
      px(x, y, col);
    }
  }
  // Gelenk
  for (let y = PH; y < 40; y++) for (let x = 6; x < 18; x++) {
    const edge = x === 6 || x === 17 || y === PH || y === 39;
    px(x, y, edge ? '#0b0c0e' : (x % 3 === 0 ? '#6e747d' : '#a9b0b9'));
  }
}

// Runder NOS-Knopf (24x24): grau, gedrückt blau
function drawNosButton(cv, on) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const C = on ? { hi: '#3a7bff', lo: '#0b2a6a', gl: '#8fc0ff', a: '#2f6ae0', b: '#1d4fb8' }
    : { hi: '#a9b0b9', lo: '#33373e', gl: '#c3c9d1', a: '#6e747d', b: '#4f555e' };
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  ctx.clearRect(0, 0, 24, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + 0.5 - 12, dy = y + 0.5 - 12, r = Math.hypot(dx, dy);
    if (r >= 12) continue;
    if (r >= 11) px(x, y, '#0b0c0e');                    // Rand
    else if (r >= 10) px(x, y, dy > 0 ? C.lo : C.hi);    // Ring: unten Schatten, oben Licht
    else px(x, y, dx + dy < -9 ? C.gl : dx + dy < 2 ? C.a : C.b);
  }
  const glyph = { N: ['1001', '1101', '1011', '1001', '1001'], O: ['0110', '1001', '1001', '1001', '0110'], S: ['0111', '1000', '0110', '0001', '1110'] };
  for (const [off, col] of [[1, '#0b0c0e'], [0, '#ffffff']]) // erst Schatten, dann Schrift
    [...'NOS'].forEach((ch, i) => glyph[ch].forEach((row, gy) => [...row].forEach((b, gx) => {
      if (b === '1') px(5 + i * 5 + gx + off, 10 + gy + off, col);
    })));
}

// Bremspedal als Pixel-Art (28x36): Mischung aus Gas und alter Bremse. Hängepedal mit Hebelarm
// oben, breite Platte mit senkrechten Rillen, Füllstand von unten wie beim Gas (rot = Bremskraft).
// Die obersten Gummizeilen sind die Drift-Zone (gelb-orange Warnstreifen).
// rows = wie viele der BRAKE_ROWS Gummizeilen von unten leuchten
const BRAKE_W = 28, BRAKE_H = 36, BRAKE_T = 6;        // Platte ab y = 6
const BRAKE_TOP = BRAKE_T + 3, BRAKE_BOT = BRAKE_H - 4; // Gummifläche y 9..32
const BRAKE_ROWS = BRAKE_BOT - BRAKE_TOP + 1;           // 24 Zeilen
function drawPixelBrake(cv, rows) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const W = BRAKE_W, H = BRAKE_H, T = BRAKE_T;
  ctx.clearRect(0, 0, W, H);
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < T; y++) for (let x = 11; x < 17; x++)
    px(x, y, x === 11 || x === 16 ? '#0b0c0e' : x === 12 ? '#c3c9d1' : x === 15 ? '#5b6069' : '#8d949e');
  for (let y = T; y < H; y++) {
    const yy = y - T, ph = H - T;
    const inset = yy < 3 ? 3 - yy : yy > ph - 3 ? yy - (ph - 3) : 0;
    for (let x = inset; x < W - inset; x++) {
      const dl = x - inset, dr = W - 1 - inset - x, dt = yy, db = ph - 1 - yy;
      const d = Math.min(dl, dr, dt, db);
      let col;
      if (d === 0) col = '#0b0c0e';
      else if (d === 1) col = (dl === 1 || dt === 1) && dr > 1 && db > 1 ? '#c3c9d1' : '#5b6069';
      else if (d === 2) col = '#2a2d33';
      else {
        const r = BRAKE_BOT - y + 1;                   // Zeile von unten (1..24)
        const lit = r <= rows, top = r === rows;
        const drift = r > BRAKE_ROWS * BRAKE_DRIFT;     // oberste 20 % = Drift-Zone
        if (drift) {
          const stripe = ((x + y) % 6) < 3;
          col = lit ? (top ? '#fff1b8' : stripe ? '#ffd34d' : '#ff7a1a') : (stripe ? '#5a4a1a' : '#2a2416');
        } else {
          const rib = (x % 3) === 0;
          col = lit ? (top ? '#ffd0c8' : rib ? '#ff8a7a' : '#b8382b') : (rib ? '#3d424a' : '#1a1c20');
        }
      }
      px(x, y, col);
    }
  }
}

// Lauf-Kreis als Pixel-Art (64x64): schwarzer Rand, Metallring mit Licht von oben links,
// dunkle durchscheinende Fläche, vier Pfeile
function drawPixelStick(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const S = 64, c = 31.5;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy);
    const light = (-dx - dy) / (r || 1);
    let col = null;
    if (r <= 31.5 && r > 30.2) col = '#0b0c0e';
    else if (r <= 30.2 && r > 26.6) col = light > 0.5 ? '#7d848e' : light > -0.3 ? '#4f555e' : '#33373e';
    else if (r <= 26.6 && r > 25.4) col = '#0b0c0e';
    else if (r <= 25.4) col = ((x + y) % 2 === 0) ? 'rgba(20,22,26,0.62)' : 'rgba(30,33,38,0.5)';
    if (col) px(x, y, col);
  }
  // Pfeile innen am Rand (oben, unten, links, rechts)
  const arrow = (ax, ay, ux, uy) => {
    for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) {
      const x = Math.round(ax + ux * i + uy * j), y = Math.round(ay + uy * i - ux * j);
      px(x, y, i === 3 || Math.abs(j) === i ? '#0b0c0e' : '#c3c9d1');
    }
  };
  arrow(31.5, 6, 0, 1); arrow(31.5, 57, 0, -1); arrow(6, 31.5, 1, 0); arrow(57, 31.5, -1, 0);
}
// Knopf als Pixel-Kugel (22x22)
function drawPixelKnob(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const S = 22, c = 10.5;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy);
    if (r > 10.8) continue;
    let col;
    if (r > 9.6) col = '#0b0c0e';
    else {
      const l = (-dx - dy) / 9.6; // Licht oben links
      col = l > 0.75 ? '#ffffff' : l > 0.2 ? '#d9dde3' : l > -0.55 ? '#a9b0b9' : '#6e747d';
      if (r < 3.2) col = (x + y) % 2 ? '#8d949e' : '#a9b0b9'; // geriffelte Mitte
      if (r >= 3.2 && r < 4.2) col = '#0b0c0e';
    }
    px(x, y, col);
  }
}

// Fadenkreuz für den Schuss-Knopf (32x32)
// Runder Schussknopf (34x34): Fadenkreuz, der Knopf ist genau 1 Pixel breiter (schwarzer Rand)
function drawFireButton(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const S = cv.width, c = S / 2, R = c; // Rand-Pixel: R-1 .. R
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  ctx.clearRect(0, 0, S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy);
    if (r >= R) continue;
    if (r >= R - 1) px(x, y, '#0b0c0e');                       // 1 Pixel Knopfrand
    else if (r >= R - 2.6) px(x, y, '#ffffff');                // Fadenkreuz-Ring
    else if ((Math.abs(dx) < 1 || Math.abs(dy) < 1) && r > 4) px(x, y, '#ffffff');
    else if (r < 1.6) px(x, y, '#ffffff');
    else px(x, y, dx + dy < -6 ? 'rgba(214,74,52,0.8)' : 'rgba(160,40,26,0.75)');
  }
}
// Springen: runder Pixel-Knopf (22x22) mit Metallring wie der Lauf-Kreis, Pfeil nach oben
function drawJumpIcon(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const S = 22, c = S / 2;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy), l = (-dx - dy) / r;
    if (r >= 11) continue;
    if (r >= 10) px(x, y, '#0b0c0e');
    else if (r >= 8.6) px(x, y, l > 0.5 ? '#c3c9d1' : l > -0.3 ? '#7d848e' : '#4f555e');
    else px(x, y, dx + dy < -5 ? '#4a505a' : dx + dy < 4 ? '#3a3f47' : '#2a2d33');
  }
  // Pfeil: erst Schatten (1 Pixel versetzt), dann weiß
  for (const [o, col] of [[1, '#0b0c0e'], [0, '#ffffff']]) {
    ctx.fillStyle = col;
    for (let i = 0; i < 5; i++) ctx.fillRect(10 - i + o, 5 + i + o, 2 + i * 2, 1);
    ctx.fillRect(9 + o, 10 + o, 4, 6);
  }
}
// Nachladen: Pixel-Pfeil im Kreis (16x16)
function drawReloadIcon(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 8, r = Math.hypot(dx, dy);
    if (r >= 8) continue;
    if (r >= 7) { px(x, y, '#0b0c0e'); continue; }
    const a = Math.atan2(dy, dx);
    if (r > 3 && r < 5.2 && !(a > -1.9 && a < -0.9)) px(x, y, '#ffffff'); else px(x, y, 'rgba(58,63,71,0.85)');
  }
  for (const [x, y] of [[9, 2], [10, 2], [11, 2], [10, 3], [11, 3], [11, 4], [9, 3], [11, 1]]) px(x, y, '#ffffff'); // Pfeilspitze
}
// Zielfernrohr-Knopf (18x18): kleines Fernrohr-Fadenkreuz
function drawScopeButton(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
    const dx = x + 0.5 - 9, dy = y + 0.5 - 9, r = Math.hypot(dx, dy);
    if (r >= 9) continue;
    if (r >= 8) px(x, y, '#0b0c0e');
    else if (r >= 6.4) px(x, y, '#ffd34d');
    else if ((Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6)) px(x, y, '#ffd34d');
    else px(x, y, 'rgba(30,45,60,0.85)');
  }
}
// Blick durchs Zielfernrohr (96x96): Fadenkreuz mit Strichen, außerhalb des Kreises schwarz
function drawScopeView(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const dx = x + 0.5 - 48, dy = y + 0.5 - 48, r = Math.hypot(dx, dy), ax = Math.abs(dx), ay = Math.abs(dy);
    if (r >= 47) px(x, y, '#000');
    else if (r >= 45.5) px(x, y, '#111');
    else if ((ax < 0.6 && r > 3) || (ay < 0.6 && r > 3)) px(x, y, r > 30 ? '#000' : '#111');
    else if ((ax < 1.6 && r > 30) || (ay < 1.6 && r > 30)) px(x, y, '#000'); // dicke Balken außen
    else if ((ax < 0.6 || ay < 0.6) === false && ((ay < 2 && Math.round(ax) % 8 === 0 && ax > 4 && ax < 30) || (ax < 2 && Math.round(ay) % 8 === 0 && ay > 4 && ay < 30))) px(x, y, '#111');
  }
  px(47, 47, '#e33'); px(48, 47, '#e33'); px(47, 48, '#e33'); px(48, 48, '#e33'); // roter Punkt
}
// Pause-Symbol (12x12)
// Kamera-Symbol (12x12): Gehäuse, Sucher, Objektiv
function drawCamIcon(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  ctx.fillStyle = '#fff'; ctx.fillRect(1, 3, 10, 7); ctx.fillRect(3, 2, 3, 1);
  ctx.fillStyle = '#2c3038'; ctx.fillRect(4, 5, 4, 3);
  ctx.fillStyle = '#9fd3ff'; ctx.fillRect(5, 6, 2, 1);
}
function drawPauseIcon(cv) {
  const ctx = cv?.getContext?.('2d');
  if (!ctx) return;
  ctx.fillStyle = '#fff'; ctx.fillRect(3, 2, 2, 8); ctx.fillRect(7, 2, 2, 8);
}

// Lenkrad als Pixel-Art (48x48), wird per CSS skaliert
function drawPixelWheel(cv) {
  const ctx = cv.getContext?.('2d');
  if (!ctx) return;
  const S = 48, c = 23.5;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy);
    const light = (-dx - dy) / (r || 1); // Licht von oben links
    let col = null;
    if (r <= 23.5 && r > 22.3) col = '#0b0c0e';
    else if (r <= 22.3 && r > 17.6) col = light > 0.5 ? '#5a606a' : light > -0.3 ? '#3d424a' : '#2a2d33';
    else if (r <= 17.6 && r > 16.5) col = '#0b0c0e';
    // Speichen
    else if (r <= 16.5 && Math.abs(dy) <= 2.5 && Math.abs(dx) > 5) col = Math.abs(dy) > 1.5 ? '#0b0c0e' : '#33373e';
    else if (r <= 16.5 && dy > 4 && Math.abs(dx) <= 3) col = Math.abs(dx) > 2 ? '#0b0c0e' : '#33373e';
    // Nabe
    if (r <= 6.5) col = r > 5.5 ? '#0b0c0e' : (dx + dy < -2 ? '#4a505a' : '#25282d');
    if (r <= 2.2) col = '#f39c12';
    // rote Markierung oben
    if (y >= 1 && y <= 6 && x >= 21 && x <= 26) col = (x === 21 || x === 26 || y === 1 || y === 6) ? '#0b0c0e' : '#e74c3c';
    if (col) px(x, y, col);
  }
}

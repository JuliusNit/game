// Steuerung: Touch (links Gas/Handbremse/Bremse, rechts Lenkrad zum Kurbeln) + Tastatur
const MAX_WHEEL = 300; // Grad Lenkradeinschlag bis Vollanschlag
const MIN_GAS = 0.15;  // Gas, wenn das Pedal ganz unten angetippt wird

export class Controls {
  constructor() {
    this.throttle = 0; this.brake = 0; this.handbrake = false;
    this.wheelDeg = 0;       // aktueller Lenkradwinkel (+ = rechts)
    this.wheelHeld = false;
    this.keys = {};
    this.touchUsed = false;
    this.btn = { gas: false, hb: false, brake: false };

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
    bindBtn('btn-hb', 'hb');

    // Gaspedal stufenlos: je weiter oben der Finger auf dem Pedal, desto mehr Gas.
    // Ganz unten = MIN_GAS, ganz oben = Vollgas. Der Finger darf beim Halten rauf/runter rutschen.
    this.gasEl = document.getElementById('btn-gas');
    this.gasFill = document.getElementById('gas-fill');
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
    bindBtn('btn-brake', 'brake');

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
  }

  // car: für automatisches Gegenlenken beim Loslassen (wie Nachlauf beim echten Auto)
  update(dt, car) {
    const k = this.keys;
    const kbGas = k.KeyW || k.ArrowUp, kbBrake = k.KeyS || k.ArrowDown;
    const kbL = k.KeyA || k.ArrowLeft, kbR = k.KeyD || k.ArrowRight;
    // Tasten lassen die Bildschirm-Pedale mit aufleuchten
    document.getElementById('btn-brake').classList.toggle('down', !!(this.btn.brake || kbBrake));
    document.getElementById('btn-hb').classList.toggle('down', !!(this.btn.hb || k.Space));
    // Tastatur: W/↑ = Vollgas, mit Shift nur halbes Gas
    const kbAmount = kbGas ? (k.ShiftLeft || k.ShiftRight ? 0.5 : 1) : 0;
    this.throttle = Math.max(this.btn.gas ? this.gasAmount : 0, kbAmount);
    // Pedal kippt je nach Gasstellung nach hinten, Füllstand zeigt die Menge
    this.gasEl.classList.toggle('down', this.throttle > 0);
    this.gasEl.style.transform = `perspective(400px) rotateX(${(this.throttle * 22).toFixed(1)}deg)`;
    this.gasFill.style.height = `${(this.throttle * 100).toFixed(1)}%`;
    this.brake = this.btn.brake || kbBrake ? 1 : 0;
    this.handbrake = !!(this.btn.hb || k.Space);
    this.horn = !!(this.hornBtn || k.KeyH);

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

  get steer() { return this.wheelDeg / MAX_WHEEL; }
  input() { return { throttle: this.throttle, brake: this.brake, handbrake: this.handbrake, steer: this.steer }; }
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

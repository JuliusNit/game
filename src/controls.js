// Steuerung: Touch (links Gas/Handbremse/Bremse, rechts Lenkrad zum Kurbeln) + Tastatur
const MAX_WHEEL = 300; // Grad Lenkradeinschlag bis Vollanschlag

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
    bindBtn('btn-gas', 'gas');
    bindBtn('btn-hb', 'hb');
    bindBtn('btn-brake', 'brake');

    // Lenkrad: Winkel des Daumens um die Radmitte wird aufsummiert ("kurbeln")
    const zone = document.getElementById('wheel-zone');
    this.wheelEl = document.getElementById('wheel');
    let pid = null, lastAng = 0;
    const center = () => {
      const r = this.wheelEl.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
    };
    const angOf = (e) => { const c = center(); return { a: Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI, d: Math.hypot(e.clientX - c.x, e.clientY - c.y) / c.r }; };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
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
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; this.wheelHeld = false; };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  // car: für automatisches Gegenlenken beim Loslassen (wie Nachlauf beim echten Auto)
  update(dt, car) {
    const k = this.keys;
    const kbGas = k.KeyW || k.ArrowUp, kbBrake = k.KeyS || k.ArrowDown;
    const kbL = k.KeyA || k.ArrowLeft, kbR = k.KeyD || k.ArrowRight;
    this.throttle = this.btn.gas || kbGas ? 1 : 0;
    this.brake = this.btn.brake || kbBrake ? 1 : 0;
    this.handbrake = !!(this.btn.hb || k.Space);

    if (kbL || kbR) {
      const dir = (kbR ? 1 : 0) - (kbL ? 1 : 0);
      this.wheelDeg += dir * 520 * dt;
      this.wheelDeg = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, this.wheelDeg));
    } else if (!this.wheelHeld) {
      // Lenkrad dreht sich von selbst zurück – im Drift Richtung Gegenlenken
      let target = 0;
      if (car && car.speed > 6) target = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, -car.beta / 0.6 * MAX_WHEEL * 0.8));
      const rate = 900 * dt;
      const d = target - this.wheelDeg;
      this.wheelDeg += Math.max(-rate, Math.min(rate, d));
    }
    this.wheelEl.style.transform = `rotate(${this.wheelDeg}deg)`;
  }

  get steer() { return this.wheelDeg / MAX_WHEEL; }
  input() { return { throttle: this.throttle, brake: this.brake, handbrake: this.handbrake, steer: this.steer }; }
}

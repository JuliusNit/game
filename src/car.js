// Fahrphysik: Einspur-Modell mit Reifen-Schräglauf, Traktionskreis,
// Handbremse, Hinterradantrieb, Schaltgetriebe (automatisch), Turbo.
import { WHEEL_R, WHEELBASE } from './carModel.js';
import { GROUND } from './world.js';

const G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Car {
  constructor(stats, world) {
    this.world = world;
    this.setStats(stats);
    this.reset(0, 0, 0);
  }
  setStats(st) {
    this.st = st;
    this.m = st.mass;
    this.L = WHEELBASE;
    this.b = st.frontBias * this.L;   // Schwerpunkt -> Hinterachse
    this.a = this.L - this.b;         // Schwerpunkt -> Vorderachse
    this.Iz = this.m * 1.7;
  }
  reset(x, z, heading, y) {
    this.x = x; this.z = z; this.heading = heading;
    this.y = y ?? (this.world ? this.world.topAt(x, z) : 0);
    this.vx = 0; this.vy = 0; this.w = 0; this.vY = 0;
    this.gear = 0; this.rpm = 900; this.boost = 0; this.shiftT = 0;
    this.steerAngle = 0; this.ax = 0; this.ay = 0;
    this.wheelspin = false; this.slipR = 0; this.slipF = 0; this.beta = 0;
    this.roll = 0; this.pitch = 0; this.slope = 0; this.wheelRot = 0;
    this.impact = 0; this.reverse = false; this.airborne = false; this.inWater = false;
    this.throttle = 0;
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
  get kmh() { return Math.abs(this.vx) * 3.6; }
  get gearLabel() { return this.reverse ? 'R' : this.shiftT > 0 ? '-' : String(this.gear + 1); }

  hits(x, z, th) {
    const w = this.world;
    const s = Math.sin(th), c = Math.cos(th);
    const lim = this.y + 1.1;
    const pts = [[0.95, 2.25], [-0.95, 2.25], [0.95, -2.25], [-0.95, -2.25], [0, 2.4], [0, -2.4], [1.0, 0], [-1.0, 0]];
    for (const [l, f] of pts) {
      // Welt: vorwärts=(s,c), links=(c,-s)
      const px = x + f * s + l * c, pz = z + f * c - l * s;
      if (w.topAt(px, pz) > lim) return true;
    }
    return false;
  }

  torqueAt(rpm) {
    const x = rpm / this.st.maxRpm;
    const k = (x - 0.65) / 0.65;
    return this.st.torque * (0.62 + 0.38 * Math.max(0, 1 - k * k));
  }

  update(dt, inp) {
    const st = this.st;
    this.impact = 0;
    const throttle = clamp(inp.throttle || 0, 0, 1);
    const brake = clamp(inp.brake || 0, 0, 1);
    this.throttle = throttle;

    // Rückwärtsgang-Logik: Bremse bei Stillstand = rückwärts
    if (brake > 0.1 && this.vx < 0.8 && throttle < 0.1) this.reverse = true;
    if (throttle > 0.1 && this.vx > -0.8) this.reverse = false;

    // --- Motor / Getriebe ---
    const ratios = st.ratios;
    const wheelRpm = Math.abs(this.vx) / WHEEL_R * 60 / (2 * Math.PI);
    let rpmWheel = wheelRpm * (this.reverse ? 3.2 : ratios[this.gear]) * st.final;
    if (!this.reverse && this.shiftT <= 0) {
      if (rpmWheel > st.maxRpm * 0.95 && this.gear < ratios.length - 1) { this.gear++; this.shiftT = st.shiftTime; this.shifted = 'up'; }
      else if (this.gear > 0 && rpmWheel < st.maxRpm * 0.42) { this.gear--; this.shiftT = st.shiftTime * 0.6; this.shifted = 'down'; }
    }
    if (this.shiftT > 0) this.shiftT -= dt;
    rpmWheel = wheelRpm * (this.reverse ? 3.2 : ratios[this.gear]) * st.final;
    // Kupplung schleift im 1. Gang
    let rpmTarget = Math.max(rpmWheel, 900 + ((this.gear === 0 || this.reverse) ? (throttle + (this.reverse ? brake : 0)) * 3200 : 0));
    if (this.wheelspin || (inp.handbrake && throttle > 0.2)) rpmTarget = Math.max(rpmTarget, st.maxRpm * (0.7 + 0.28 * throttle));
    this.rpm += (rpmTarget - this.rpm) * Math.min(1, dt * 12);
    this.rpm = clamp(this.rpm, 850, st.maxRpm);
    // Turbo
    if (st.boost > 0) {
      const target = throttle > 0.5 && this.rpm > st.maxRpm * 0.4 ? st.boost : 0;
      const rate = target > this.boost ? dt / st.lag : dt / 0.12;
      this.prevBoost = this.boost;
      this.boost += (target - this.boost) * Math.min(1, rate);
    }
    const limiter = this.rpm >= st.maxRpm - 20;
    let T = this.torqueAt(this.rpm) * (1 + this.boost);
    let Fd = 0;
    if (this.shiftT <= 0 && !limiter) {
      if (this.reverse) Fd = -T * 3.2 * st.final * 0.9 / WHEEL_R * brake * 0.6;
      else Fd = T * ratios[this.gear] * st.final * 0.9 / WHEEL_R * throttle;
    }

    // --- Lenkung ---
    const spd = this.speed;
    this.beta = spd > 2 ? Math.atan2(this.vy, Math.abs(this.vx)) : 0;
    const maxSteer = clamp(0.62 - clamp(spd / 40, 0, 1) * 0.4 + Math.abs(this.beta) * 0.9, 0.2, 0.66);
    const steerTarget = -clamp(inp.steer || 0, -1, 1) * maxSteer;
    this.steerAngle += (steerTarget - this.steerAngle) * Math.min(1, dt * 18);

    // --- Boden ---
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    const w = this.world;
    const lim = this.y + 1.1;
    const sample = (f) => { const t = w.topAt(this.x + f * s, this.z + f * c); return t <= lim ? t : -1; };
    const tF = sample(1.4), tR = sample(-1.4), tC = sample(0);
    const groundY = Math.max(tF, tR, tC, -50);
    if (groundY >= this.y - 0.05) {
      this.y += (groundY - this.y) * Math.min(1, dt * 14);
      this.vY = 0;
      this.airborne = false;
    } else {
      this.vY -= G * dt;
      this.y += this.vY * dt;
      if (this.y <= groundY) { this.y = groundY; this.vY = 0; }
      this.airborne = this.y > groundY + 0.35;
    }
    if (tF >= 0 && tR >= 0) this.slope += (Math.atan2(tF - tR, 2.8) - this.slope) * Math.min(1, dt * 8);
    this.inWater = w.isWater(this.x, this.z) && this.y < GROUND - 1.2;

    // --- Integration in Teilschritten ---
    const N = 4, h = dt / N;
    const m = this.m, a = this.a, b = this.b;
    let axAcc = 0, ayAcc = 0;
    for (let i = 0; i < N; i++) {
      const transfer = clamp(m * this.ax * 0.5 / this.L, -m * G * 0.25, m * G * 0.25);
      const Nf = m * G * b / this.L - transfer;
      const Nr = m * G * a / this.L + transfer;
      const Cf = 10 * Nf, Cr = 11 * Nr;
      const d = this.steerAngle;
      const grip = this.airborne ? 0.05 : 1;
      // Vorderrad
      const vfx = this.vx, vfy = this.vy + a * this.w;
      const cd = Math.cos(d), sd = Math.sin(d);
      const longF = vfx * cd + vfy * sd, latF = -vfx * sd + vfy * cd;
      const aF = Math.atan2(latF, Math.max(Math.abs(longF), 1.2));
      const capF = st.muF * Nf * grip;
      const FyF = clamp(-Cf * aF, -capF, capF);
      // Hinterrad
      const latR = this.vy - b * this.w;
      const aR = Math.atan2(latR, Math.max(Math.abs(this.vx), 1.2));
      const capR = st.muR * Nr * grip;
      let FxR = 0, capLatR = capR;
      this.wheelspin = false;
      if (inp.handbrake) {
        FxR = -Math.sign(this.vx) * Math.min(capR * 0.45, Math.abs(this.vx) * m / h * 0.5);
        capLatR = capR * 0.42;
      } else {
        const capLong = capR * 1.35; // Reifen übertragen längs mehr Kraft als quer
        const usage = Math.abs(Fd) / Math.max(1, capLong);
        if (usage > 1) { this.wheelspin = true; FxR = Math.sign(Fd) * capLong * 0.92; capLatR = capR * 0.4; }
        else { FxR = Fd; const u = usage * 0.85; capLatR = capR * Math.sqrt(Math.max(0.16, 1 - u * u)); }
      }
      const FyR = clamp(-Cr * aR, -capLatR, capLatR);
      // Bremse (Fußbremse wenn vorwärts rollend und nicht Rückwärtsgang)
      let Fb = 0;
      if (brake > 0 && !this.reverse) Fb = -Math.sign(this.vx) * Math.min(m * G * 0.95 * brake * grip, Math.abs(this.vx) * m / h);
      if (throttle > 0 && this.vx < -0.5) Fb = Math.min(m * G * 0.9 * throttle, Math.abs(this.vx) * m / h);
      // Widerstände
      const drag = -st.drag * this.vx * Math.abs(this.vx) - Math.sign(this.vx) * Math.min(Math.abs(this.vx) * m / h, m * 0.12 * (throttle > 0 ? 1 : 2.2));
      const slopeF = -m * G * Math.sin(this.slope) * 0.6;
      const Fx = FxR - FyF * sd + Fb + drag + slopeF;
      const Fy = FyF * cd + FyR - 0.3 * this.vy * Math.abs(this.vy);
      const ax = Fx / m, ay = Fy / m;
      this.vx += (ax + this.w * this.vy) * h;
      this.vy += (ay - this.w * this.vx) * h;
      let dw = (a * FyF * cd - b * FyR) / this.Iz;
      this.w += dw * h;
      // kleine Stabilitätshilfe (macht Driften mit dem Daumen kontrollierbar)
      this.w -= this.w * 0.35 * h;
      // Drift-Assistent: verhindert Dreher jenseits ~40° Driftwinkel (außer bei Handbremse)
      if (Math.abs(this.vx) > 4) {
        const be = Math.atan2(this.vy, Math.abs(this.vx));
        const lim = inp.handbrake ? 0.9 : 0.62;
        if (Math.abs(be) > lim) this.w += (be - Math.sign(be) * lim) * 9 * h * Math.sign(this.vx);
      }
      axAcc += ax; ayAcc += ay;
      this.slipF = aF; this.slipR = aR;

      // Stillstand
      if (Math.abs(this.vx) < 0.15 && Math.abs(this.vy) < 0.3 && throttle === 0 && !(this.reverse && brake > 0)) {
        this.vx *= 0.8; this.vy *= 0.8; this.w *= 0.8;
      }

      // Bewegung in der Welt
      const th = this.heading;
      const sn = Math.sin(th), cs = Math.cos(th);
      let wx = this.vx * sn + this.vy * cs;
      let wz = this.vx * cs - this.vy * sn;
      const newTh = th + this.w * h;
      if (!this.hits(this.x, this.z, th) && this.hits(this.x, this.z, newTh)) {
        this.w *= -0.3;
      } else this.heading = newTh;
      let nx = this.x + wx * h, nz = this.z + wz * h;
      const before = Math.hypot(wx, wz);
      if (!this.hits(this.x, this.z, this.heading) && this.hits(nx, nz, this.heading)) {
        if (!this.hits(nx, this.z, this.heading)) { nz = this.z; wz *= -0.25; wx *= 0.85; }
        else if (!this.hits(this.x, nz, this.heading)) { nx = this.x; wx *= -0.25; wz *= 0.85; }
        else { nx = this.x; nz = this.z; wx *= -0.3; wz *= -0.3; }
        this.impact = Math.max(this.impact, before - Math.hypot(wx, wz) * 0.5);
        this.w *= 0.6;
      }
      this.x = nx; this.z = nz;
      const sn2 = Math.sin(this.heading), cs2 = Math.cos(this.heading);
      this.vx = wx * sn2 + wz * cs2;
      this.vy = wx * cs2 - wz * sn2;
    }
    this.ax = axAcc / N; this.ay = ayAcc / N;
    this.wheelRot += this.vx * dt / WHEEL_R;
    // Optik: Wanken/Nicken je nach Fahrwerk
    const rollT = clamp(this.ay * 0.012 * st.roll, -0.12, 0.12);
    const pitchT = clamp(-this.ax * 0.008 * st.roll, -0.08, 0.08);
    this.roll += (rollT - this.roll) * Math.min(1, dt * 6);
    this.pitch += (pitchT - this.pitch) * Math.min(1, dt * 6);
    this.drifting = spd > 7 && Math.abs(this.beta) > 0.26 && !this.airborne;
  }

  syncModel(model) {
    model.group.position.set(this.x, this.y, this.z);
    model.group.rotation.set(0, this.heading, 0);
    model.body.rotation.set(this.pitch, 0, this.roll);
    model.group.rotateX(-this.slope);
    for (const wh of model.wheels) {
      wh.spin.rotation.x = this.wheelspin && !wh.front ? this.wheelRot * 2.5 : this.wheelRot;
      if (wh.front) wh.pivot.rotation.y = this.steerAngle;
    }
  }
}

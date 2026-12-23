// Explosionen und Schuss-Effekte: Feuerball (Voxel-Partikel), schwarzer Rauch, Trümmer
// mit Schwerkraft, Lichtblitz, nachbrennendes Wrack, Leuchtspur und Funken.
import * as THREE from 'three';

const FIRE_N = 600, SMOKE_N = 260, TRACER_N = 12;
const col = new THREE.Color();
const dummy = new THREE.Object3D();
// Farbverlauf Feuer: weiß-gelb → orange → rot → dunkel
const FIRE_COLS = [0xfff6c0, 0xffc030, 0xff7a12, 0xd83a0c, 0x4a2414].map((c) => new THREE.Color(c));
function fireColor(t, out) {
  const f = Math.min(0.999, Math.max(0, t)) * (FIRE_COLS.length - 1), i = Math.floor(f);
  return out.copy(FIRE_COLS[i]).lerp(FIRE_COLS[i + 1], f - i);
}

export class Explosions {
  constructor(scene) {
    this.scene = scene;
    const fm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.fireMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fm, FIRE_N);
    this.fireMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FIRE_N * 3), 3);
    this.fireMesh.frustumCulled = false;
    this.fire = Array.from({ length: FIRE_N }, () => ({ life: 0 }));
    this.fi = 0;
    const sm = new THREE.MeshLambertMaterial({ color: 0x2a2725, transparent: true, opacity: 0.72, depthWrite: false });
    this.smokeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sm, SMOKE_N);
    this.smokeMesh.frustumCulled = false;
    this.smoke = Array.from({ length: SMOKE_N }, () => ({ life: 0 }));
    this.si = 0;
    scene.add(this.fireMesh, this.smokeMesh);
    this.flash = new THREE.PointLight(0xffa040, 0, 70, 1.6);
    scene.add(this.flash);
    this.flashT = 0;
    this.burning = [];
    // Leuchtspuren (Schüsse)
    this.tracers = [];
    const tm = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9 });
    for (let i = 0; i < TRACER_N; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1), tm);
      m.visible = false; scene.add(m);
      this.tracers.push({ m, t: 0 });
    }
    this.ti = 0;
    this.muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.45), new THREE.MeshBasicMaterial({ color: 0xffd060 }));
    this.muzzle.visible = false; scene.add(this.muzzle);
    this.muzzleT = 0;
  }

  emitFire(x, y, z, vx, vy, vz, life, s, kind = 'fire', fy = y - 1) {
    const p = this.fire[this.fi = (this.fi + 1) % FIRE_N];
    Object.assign(p, { x, y, z, vx, vy, vz, life, max: life, s, kind, fy });
  }
  emitSmoke(x, y, z, vx, vy, vz, s) {
    const p = this.smoke[this.si = (this.si + 1) % SMOKE_N];
    Object.assign(p, { x, y, z, vx, vy, vz, life: 1, s });
  }

  // große Explosion (Tanklaster): power ~1
  blast(x, y, z, power = 1, rauch = 1) {
    const R = (a) => (Math.random() - 0.5) * a;
    for (let i = 0; i < 220 * power; i++) {
      // Feuerball: Kugel aus Partikeln, schnell nach außen, steigt auf
      const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 2 - 1);
      const sp = (6 + Math.random() * 16) * power;
      this.emitFire(x + R(3), y + 1 + Math.random() * 2, z + R(3),
        Math.sin(ph) * Math.cos(th) * sp, Math.abs(Math.cos(ph)) * sp * 0.8 + 3, Math.sin(ph) * Math.sin(th) * sp,
        0.7 + Math.random() * 1.1, 0.8 + Math.random() * 1.6);
    }
    for (let i = 0; i < 40; i++) {
      // Trümmer fliegen im Bogen
      const a = Math.random() * Math.PI * 2, sp = 8 + Math.random() * 16;
      this.emitFire(x + R(2), y + 1.5, z + R(2), Math.cos(a) * sp, 8 + Math.random() * 12, Math.sin(a) * sp, 2.5 + Math.random(), 0.18 + Math.random() * 0.3, 'debris', y + 0.1);
    }
    for (let i = 0; i < 70 * rauch; i++) this.emitSmoke(x + R(6), y + 2 + Math.random() * 4, z + R(6), R(6), 3 + Math.random() * 4, R(6), 1.5 + Math.random() * 2);
    this.flash.position.set(x, y + 4, z);
    this.flashT = 1;
    this.burning.push({ x, y, z, t: 22 });
  }
  // kleiner Aufschlag (Schuss trifft)
  spark(x, y, z, big = false) {
    for (let i = 0; i < (big ? 14 : 7); i++) {
      this.emitFire(x, y, z, (Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8, 0.15 + Math.random() * 0.2, 0.08 + Math.random() * 0.08, 'spark');
    }
  }
  tracer(x0, y0, z0, x1, y1, z1) {
    const T = this.tracers[this.ti = (this.ti + 1) % TRACER_N];
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    T.m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    T.m.scale.set(1, 1, len);
    T.m.lookAt(x1, y1, z1);
    T.m.visible = true; T.t = 0.06;
    this.muzzle.position.set(x0, y0, z0); this.muzzle.lookAt(x1, y1, z1);
    this.muzzle.visible = true; this.muzzleT = 0.05;
  }

  update(dt) {
    // nachbrennende Wracks
    for (const b of this.burning) {
      b.t -= dt;
      const k = Math.min(1, b.t / 6);
      if (Math.random() < 0.9 * k) this.emitFire(b.x + (Math.random() - 0.5) * 6, b.y + 1 + Math.random() * 2, b.z + (Math.random() - 0.5) * 6, (Math.random() - 0.5), 3 + Math.random() * 3, (Math.random() - 0.5), 0.5 + Math.random() * 0.5, 0.5 + Math.random() * 0.8);
      if (Math.random() < 0.35 * k + 0.1) this.emitSmoke(b.x + (Math.random() - 0.5) * 4, b.y + 3, b.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5), 2.5 + Math.random() * 2, (Math.random() - 0.5), 1 + Math.random());
    }
    this.burning = this.burning.filter((b) => b.t > 0);
    // Lichtblitz (und Flackern über brennenden Wracks)
    this.flashT = Math.max(0, this.flashT - dt * 1.6);
    const burn = this.burning.find((b) => b.t > 1);
    if (this.flashT > 0) this.flash.intensity = 4000 * this.flashT * this.flashT;
    else if (burn) { this.flash.position.set(burn.x, burn.y + 3, burn.z); this.flash.intensity = 300 + Math.random() * 200; }
    else this.flash.intensity = 0;

    for (let i = 0; i < FIRE_N; i++) {
      const p = this.fire[i];
      if (p.life > 0) {
        p.life -= dt;
        if (p.kind === 'debris' || p.kind === 'spark') { p.vy -= 9.81 * dt; if (p.y < p.fy && p.vy < 0) { p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; } }
        else { p.vx *= 1 - dt * 2.5; p.vz *= 1 - dt * 2.5; p.vy = p.vy * (1 - dt * 2) + dt * 4; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      const alive = p.life > 0;
      const t = alive ? 1 - p.life / p.max : 1;
      const s = !alive ? 0.0001 : p.kind === 'fire' ? p.s * (0.6 + t * 1.4) * Math.min(1, p.life * 3) : p.s;
      dummy.position.set(alive ? p.x : 0, alive ? p.y : -200, alive ? p.z : 0);
      dummy.scale.setScalar(s);
      dummy.rotation.set(p.x || 0, p.z || 0, 0);
      dummy.updateMatrix();
      this.fireMesh.setMatrixAt(i, dummy.matrix);
      if (p.kind === 'debris') col.setHex(t < 0.4 ? 0xff8a20 : 0x2a2420);
      else if (p.kind === 'spark') col.setHex(0xffe28a);
      else fireColor(t, col);
      this.fireMesh.setColorAt(i, col);
    }
    this.fireMesh.instanceMatrix.needsUpdate = true;
    this.fireMesh.instanceColor.needsUpdate = true;
    for (let i = 0; i < SMOKE_N; i++) {
      const p = this.smoke[i];
      if (p.life > 0) {
        p.life -= dt * 0.22;
        p.vx *= 1 - dt; p.vz *= 1 - dt; p.vy *= 1 - dt * 0.3;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.s += dt * 1.4;
      }
      dummy.position.set(p.life > 0 ? p.x : 0, p.life > 0 ? p.y : -200, p.life > 0 ? p.z : 0);
      dummy.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 3) : 0.0001);
      dummy.rotation.set(p.x || 0, p.z || 0, 0);
      dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, dummy.matrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    for (const T of this.tracers) if (T.t > 0) { T.t -= dt; if (T.t <= 0) T.m.visible = false; }
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) this.muzzle.visible = false; }
  }
}

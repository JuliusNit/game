// Grafik-Effekte: Himmel, Voxel-Wolken, Bremsspuren, Laternen-Lichtkegel, animiertes Wasser
import * as THREE from 'three';
import { MATERIALS } from './voxel.js';

// weicher radialer Verlauf (für Lichtflecken)
let radialTex = null;
export function radialTexture() {
  if (radialTex) return radialTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  radialTex = new THREE.CanvasTexture(c);
  return radialTex;
}
// Lichtkegel nach vorne (für Scheinwerfer auf der Straße)
let beamTex = null;
// weicher runder Lichtfleck (weiß, Farbe kommt vom Material), z. B. Rücklicht-Schein am Boden
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d'), img = ctx.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.hypot(x - 31.5, y - 31.5) / 32, i = (x + y * 64) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.max(0, 1 - d) ** 1.8 * 255;
  }
  ctx.putImageData(img, 0, 0);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
// Lichter eines Fahrzeugs als Gruppe (nachts sichtbar): zwei Lichtkegel vorn am Boden, rötlicher
// Schein hinter den zwei Rückleuchten. hx = Abstand der Leuchten von der Mitte
export function vehicleLightPlanes({ hx, front, rear, color = 0xfff3d6, beamOpacity = 0.3, beamLen = 11 }) {
  const g = new THREE.Group();
  const fm = new THREE.MeshBasicMaterial({ map: beamTexture(), color, transparent: true, opacity: beamOpacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const rm = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xff2414, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    if (beamOpacity > 0) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, beamLen), fm);
      b.rotation.set(-Math.PI / 2, 0, Math.PI + s * 0.04); b.position.set(s * hx * 1.25, 0.05, front + beamLen / 2 - 0.3);
      g.add(b);
    }
    const r = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), rm);
    r.rotation.x = -Math.PI / 2; r.position.set(s * hx, 0.04, rear - 0.5);
    g.add(r);
  }
  g.userData.tailMat = rm;
  return g;
}

export function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const t = y / 127; // 0 = weit weg, 1 = am Auto
    const w = 0.25 + 0.75 * (1 - t);
    const dx = Math.abs(x - 31.5) / 32 / w;
    const a = Math.max(0, 1 - dx) ** 1.5 * Math.min(1, (1 - t) * 4) * (0.35 + 0.65 * t);
    const i = (x + y * 64) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  beamTex = new THREE.CanvasTexture(c);
  return beamTex;
}

export class Sky {
  constructor(scene) {
    this.uniforms = {
      top: { value: new THREE.Color(0x3f8fe0) }, horizon: { value: new THREE.Color(0xcfe9ff) },
      sunDir: { value: new THREE.Vector3(0.5, 0.5, 0.3).normalize() }, sunCol: { value: new THREE.Color(0xfff2c0) },
      night: { value: 0 }, moon: { value: 0 },
      glowCol: { value: new THREE.Color(0xff5a2a) }, glow: { value: 0 }, glowDir: { value: new THREE.Vector3(1, 0, 0) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float night; uniform float moon;
        uniform vec3 glowCol; uniform float glow; uniform vec3 glowDir; varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(horizon, top, pow(h, 0.55));
          // Abend-/Morgenrot: Glühen am Horizont auf der Seite der Sonne, in Pixel-Stufen
          vec2 hz = normalize(d.xz + 1e-5), sz = normalize(glowDir.xz + 1e-5);
          float side = max(dot(hz, sz), 0.0);
          float g = pow(side, 2.5) * exp(-max(d.y, 0.0) * 5.0) + 0.2 * exp(-max(d.y, 0.0) * 9.0);
          g = floor(g * 6.0) / 6.0;
          c = mix(c, glowCol, clamp(g * glow, 0.0, 0.9));
          // Pixel-Sonne / -Mond: Raster in einer Ebene quer zur Blickrichtung zur Sonne
          float s = dot(d, sunDir);
          if (s > 0.0) {
            vec3 rt = normalize(cross(sunDir, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0));
            vec3 up = cross(rt, sunDir);
            vec2 uv = vec2(dot(d, rt), dot(d, up)) / s;
            float px = 0.0095;                       // Winkelgröße eines Sonnen-Pixels
            vec2 cell = floor(uv / px);
            float r = length(cell + 0.5);
            float R = mix(7.5, 5.5, moon);
            vec3 sc = sunCol;
            if (r < R) {
              float rim = step(R - 1.2, r);
              if (moon > 0.5) {
                float crater = step(0.72, hash2(floor(cell * 0.5) + 3.0)) * (1.0 - rim);
                sc *= 1.0 - 0.28 * crater - 0.12 * rim;
              } else {
                sc = sc * (1.0 - 0.22 * rim) * 1.5 + vec3(0.35, 0.22, 0.08) * (1.0 - rim);
                sc += vec3(0.3, 0.25, 0.15) * step(r, 3.2);   // heller Kern
              }
              // unter dem Horizont versinkt die Scheibe Pixel für Pixel
              float vis = step(-0.004, floor(d.y / px) * px);
              c = mix(c, sc * 1.25, vis);
            } else {
              // Strahlenkranz in harten Ringen
              float halo = clamp(1.0 - (r - R) / (R * 3.5), 0.0, 1.0);
              halo = floor(halo * 4.0) / 4.0;
              c += sunCol * halo * halo * 0.28 * (1.0 - moon * 0.6) * step(-0.02, d.y);
            }
          }
          // Sterne nachts
          vec3 q = floor(d * 90.0);
          float st = step(0.997, hash(q)) * night * smoothstep(0.05, 0.3, d.y);
          c += vec3(st);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    scene.add(this.mesh);
  }
  set(night) {
    const u = this.uniforms;
    u.top.value.set(night ? 0x050a1c : 0x3d88dc);
    u.horizon.value.set(night ? 0x1a2550 : 0xd6ecff);
    u.sunCol.value.set(night ? 0xdfe8ff : 0xfff0b0);
    u.night.value = night ? 1 : 0;
    u.moon.value = night ? 1 : 0;
  }
  // stufenlos (Tageszeiten): Farben als THREE.Color, stars 0..1
  setColors(top, horizon, sunCol, stars, moon = 0, glowCol = null, glow = 0) {
    const u = this.uniforms;
    u.top.value.copy(top); u.horizon.value.copy(horizon); u.sunCol.value.copy(sunCol); u.night.value = stars;
    u.moon.value = moon; u.glow.value = glow;
    if (glowCol) u.glowCol.value.copy(glowCol);
  }
  follow(cam, sunDir) {
    this.mesh.position.copy(cam.position);
    this.uniforms.sunDir.value.copy(sunDir);
  }
}

// Voxel-Wolken in Gruppen. Bei steigender Bewölkung wachsen nach und nach mehr Wolken heran
// („ziehen auf“), bei sinkender schrumpfen sie wieder. Seiten zur tief stehenden Sonne glühen rot.
export class Clouds {
  constructor(scene, size) {
    this.groups = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let n = 0;
    for (let c = 0; c < 120; c++) {
      const cx = rnd() * size * 1.6 - size * 0.3, cz = rnd() * size * 1.6 - size * 0.3, cy = 62 + rnd() * 18;
      const k = 4 + Math.floor(rnd() * 6), boxes = [];
      for (let i = 0; i < k; i++) boxes.push([Math.round((rnd() - 0.5) * 22), Math.round(rnd() * 3), Math.round((rnd() - 0.5) * 14), Math.round(6 + rnd() * 10), Math.round(2 + rnd() * 3), Math.round(5 + rnd() * 8)]);
      // Schwelle: ab welcher Bewölkung diese Wolke da ist (erste 18 fast immer)
      this.groups.push({ cx: Math.round(cx), cy: Math.round(cy), cz: Math.round(cz), boxes, start: n, thr: c < 18 ? -0.2 + c * 0.015 : rnd() * 0.95 });
      n += k;
    }
    this.glow = { uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uGlowCol: { value: new THREE.Color(0xff4a20) }, uGlow: { value: 0 } };
    this.mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa8b8, transparent: true, opacity: 0.92, fog: false });
    // Wolken liegen oft hinter der Sichtweite der Kamera (die endet am Nebel): Tiefe auf die
    // Fernebene klemmen, damit sie trotzdem gezeichnet werden (wie der Himmel)
    this.mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z = min(gl_Position.z, gl_Position.w);');
    };
    this.mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.glow);
      sh.vertexShader = 'varying vec3 vCloudW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vCloudW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = 'uniform vec3 uSunDir; uniform vec3 uGlowCol; uniform float uGlow; varying vec3 vCloudW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 wd = normalize(vCloudW - cameraPosition);
          float toSun = max(dot(normalize(wd.xz + 1e-5), normalize(uSunDir.xz + 1e-5)), 0.0);
          // Unterseiten und Wolken in Richtung Sonne leuchten am stärksten
          float under = 0.65 + 0.35 * step(normal.y, -0.5);
          float f = uGlow * (0.5 + 0.6 * toSun * toSun) * under;
          totalEmissiveRadiance = mix(totalEmissiveRadiance, uGlowCol, clamp(f, 0.0, 1.0)); }`);
    };
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mat, n);
    this.d = new THREE.Object3D();
    this.cover = -1;
    this.setCover(0.5);
    this.mesh.frustumCulled = false;
    this.size = size;
    scene.add(this.mesh);
  }
  /** cover 0..1: Anteil sichtbarer Wolken. Wolken wachsen weich aus ihrer Mitte heraus. */
  setCover(cover) {
    if (Math.abs(cover - this.cover) < 0.004) return;
    this.cover = cover;
    const d = this.d;
    for (const g of this.groups) {
      const v = Math.min(1, Math.max(0, (cover - g.thr) / 0.12));
      g.boxes.forEach((b, i) => {
        // in ganzen Voxeln wachsen, damit es pixelig bleibt
        const sx = Math.round(b[3] * v), sy = Math.max(v > 0 ? 1 : 0, Math.round(b[4] * v)), sz = Math.round(b[5] * v);
        const on = sx > 0 && sz > 0 && sy > 0;
        d.position.set(g.cx + Math.round(b[0] * v), g.cy + b[1], g.cz + Math.round(b[2] * v));
        d.scale.set(on ? sx : 0, on ? sy : 0, on ? sz : 0);
        d.updateMatrix();
        this.mesh.setMatrixAt(g.start + i, d.matrix);
      });
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    this.mesh.position.x += dt * 1.5;
    if (this.mesh.position.x > this.size * 0.6) this.mesh.position.x = -this.size * 0.6;
  }
  set(night) { this.mat.emissive.set(night ? 0x0a0f1e : 0x9aa8b8); this.mat.color.set(night ? 0x283050 : 0xffffff); }
  // stufenlos: Farbe, Eigenleuchten und Deckkraft (Bewölkung); glow 0..1 Abend-/Morgenrot
  setLook(color, emissive, opacity, sunDir = null, glowCol = null, glow = 0) {
    this.mat.color.copy(color); this.mat.emissive.copy(emissive); this.mat.opacity = opacity;
    if (sunDir) this.glow.uSunDir.value.copy(sunDir);
    if (glowCol) this.glow.uGlowCol.value.copy(glowCol);
    this.glow.uGlow.value = glow;
  }
}

export class SkidMarks {
  constructor(scene, n = 2400) {
    this.n = n; this.i = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.5), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), n);
    this.mesh.frustumCulled = false;
    const d = new THREE.Object3D(); d.scale.setScalar(0); d.updateMatrix();
    for (let k = 0; k < n; k++) this.mesh.setMatrixAt(k, d.matrix);
    this.d = new THREE.Object3D();
    scene.add(this.mesh);
  }
  // durchgehende Spur: Segment vom letzten Punkt zum aktuellen
  track(id, x, y, z, on) {
    this.last ||= {};
    const l = this.last[id];
    if (!on) { this.last[id] = null; return; }
    if (l) {
      const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz);
      if (d < 0.25) return;
      if (d < 3) {
        const dd = this.d;
        dd.position.set((x + l.x) / 2, y + 0.03, (z + l.z) / 2);
        dd.rotation.set(-Math.PI / 2, 0, Math.atan2(dx, dz));
        dd.scale.set(1, (d + 0.05) / 0.5, 1);
        dd.updateMatrix();
        this.mesh.setMatrixAt(this.i = (this.i + 1) % this.n, dd.matrix);
        this.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    this.last[id] = { x, z };
  }
  add(x, y, z, heading) {
    const d = this.d;
    d.position.set(x, y + 0.03, z);
    d.rotation.set(-Math.PI / 2, 0, heading);
    d.scale.setScalar(1);
    d.updateMatrix();
    this.mesh.setMatrixAt(this.i = (this.i + 1) % this.n, d.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Lichtkegel unter Laternen (nachts) + ein paar echte Punktlichter in Spielernähe
export class LampGlow {
  constructor(scene, lamps) {
    this.lamps = lamps;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0xffb347, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), lamps.length);
    const d = new THREE.Object3D();
    lamps.forEach((l, i) => { d.position.set(l.hx, l.y - 5 + 0.05, l.hz); d.rotation.set(-Math.PI / 2, 0, 0); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix); });
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.points = [];
    for (let i = 0; i < 4; i++) { const p = new THREE.PointLight(0xffb347, 18, 14, 1.6); p.visible = false; scene.add(p); this.points.push(p); }
    this.t = 0;
  }
  update(dt, x, z, night) {
    this.mesh.visible = night;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    if (!night) { for (const p of this.points) p.visible = false; return; }
    const near = this.lamps.map((l) => ({ l, d: (l.hx - x) ** 2 + (l.hz - z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, this.points.length);
    near.forEach((n, i) => { this.points[i].position.set(n.l.hx, n.l.y - 0.2, n.l.hz); this.points[i].visible = true; });
  }
}

// Wasser: leichtes Wellen-Schimmern im Shader
export const waterTime = { value: 0 };
MATERIALS.water.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = waterTime;
  sh.vertexShader = 'uniform float uTime;\nvarying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp = modelMatrix * vec4(transformed, 1.0);
    transformed.y += sin(wp.z * 0.6 - uTime * 2.2) * 0.07 + cos(wp.x * 0.9 + uTime * 1.1) * 0.03;
    vWPos = wp.xyz;`);
  sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vWPos;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
    // Fluss fließt in +z-Richtung: wandernde Strömungsstreifen + Schaumpixel (8 Pixel pro Meter)
    vec3 q = floor(vWPos * 16.0) / 16.0;
    float flow = q.z - uTime * 2.2;
    float wave = fract(flow * 0.18 + sin(q.x * 0.9 + q.z * 0.05) * 0.35);
    float stripe = step(0.9, wave) * 0.16 + step(0.97, wave) * 0.12;
    vec2 cell = floor(vec2(q.x * 2.0, flow * 2.0));
    float sp = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    float foam = step(0.988, sp) * 0.4;
    float dark = step(0.5, fract(flow * 0.07 + q.x * 0.03)) * 0.04;
    gl_FragColor.rgb += vec3(stripe + foam) - dark;`);
};

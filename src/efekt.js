// Toz, taş, duman ve lastik izi.
import * as THREE from 'three';
import { duman } from './doku.js';
const N = 420, IZ = 900;
export class Efekt {
  constructor(sahne, arazi) {
    this.A = arazi;
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.b = new Float32Array(N); this.v = new Float32Array(N * 3); this.om = new Float32Array(N); this.o0 = new Float32Array(N); this.tur = new Uint8Array(N); this.i = 0; this.kalan = {};
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('boy', new THREE.BufferAttribute(this.b, 1));
    this.olcek = { value: 600 };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: duman() }, olcek: this.olcek }, vertexShader: 'attribute vec4 color; attribute float boy; uniform float olcek; varying vec4 c; void main(){ c=color; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=c.a>0.?min(boy*olcek/-q.z,260.):0.; }', fragmentShader: 'uniform sampler2D t; varying vec4 c; void main(){ float a=texture2D(t,gl_PointCoord).a*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb,a);\n#include <colorspace_fragment>\n}' });
    const k = this.nokta = new THREE.Points(g, m); k.frustumCulled = false; sahne.add(k);
    // Lastik izi: halka tampon dörtgenler
    const ig = this.ig = new THREE.BufferGeometry(); this.ip = new Float32Array(IZ * 12); this.ic = new Float32Array(IZ * 16); const ix = []; for (let i = 0; i < IZ; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    ig.setAttribute('position', new THREE.BufferAttribute(this.ip, 3).setUsage(THREE.DynamicDrawUsage)); ig.setAttribute('color', new THREE.BufferAttribute(this.ic, 4).setUsage(THREE.DynamicDrawUsage)); ig.setIndex(ix);
    const im = this.izler = new THREE.Mesh(ig, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); im.frustumCulled = false; sahne.add(im); this.ii = 0; this.son = [null, null, null, null]; this.oran = 1;
  }
  ekle(x, y, z, vx, vy, vz, boy, omur, renk, a, tur) { const i = this.i = (this.i + 1) % N; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.b[i] = boy; this.om[i] = this.o0[i] = omur; this.c.set([renk[0], renk[1], renk[2], a], i * 4); this.tur[i] = tur; }
  guncelle(dt, f, m) {
    for (let i = 0; i < N; i++) if (this.om[i] > 0) { const t = this.om[i] -= dt, k = i * 3; this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt; if (this.tur[i]) this.v[k + 1] -= 9.8 * dt; else { const s = 1 - dt * 2.2; this.v[k] *= s; this.v[k + 1] *= s; this.v[k + 2] *= s; this.b[i] += dt * 1.1; this.c[i * 4 + 3] *= 1 - dt * 1.8 / this.o0[i]; } if (t <= 0) this.c[i * 4 + 3] = 0; }
    const sy = Math.sin(f.yon), cy = Math.cos(f.yon), hz = Math.abs(f.hiz);
    for (let i = 0; i < 2; i++) {
      const y = f.yuzey[i], t = f.temas[i], N1 = f.N[i], ro = f.rho[i], yer = N1 > 40 && !f.dustu; const r = (q) => (Math.random() - .5) * q;
      if (yer && y !== 'asfalt') { // toz ve arkadan fırlayan toprak
        const g = (Math.min(1, hz / 22) * .35 + Math.max(0, ro - .55) * .5) * (y === 'cim' ? .35 : 1) * this.oran; this.say('t' + i, g * dt * 60, () => this.ekle(t[0] + r(.2), t[1] + .08, t[2] + r(.2), f.vx * .25 + r(1), .5 + Math.random() * .9, f.vz * .25 + r(1), .35 + Math.random() * .3, .9 + Math.random() * .8, [.42, .32, .215], .30, 0));
        if (i === 1 && ro > .8 && f.w[1] * m.arkaR > hz) this.say('k', ro * dt * 45 * this.oran, () => this.ekle(t[0] + r(.12), t[1] + .1, t[2] + r(.12), -sy * (2 + ro * 2.5) + r(2) + f.vx * .5, 2 + Math.random() * 4, -cy * (2 + ro * 2.5) + r(2) + f.vz * .5, .045 + Math.random() * .06, .9, y === 'cim' ? [.10, .10, .04] : [.16, .10, .055], 1, 1));
      } else if (yer && ro > 1.35 && (hz > 2 || Math.abs(f.w[i]) > 8)) this.say('d' + i, dt * 40 * Math.min(2, ro - 1) * this.oran, () => this.ekle(t[0], t[1] + .1, t[2], r(1) + f.vx * .15, .5, r(1) + f.vz * .15, .4, 1.5, [.72, .72, .74], .22, 0));
      const iz = yer && (y === 'asfalt' ? Math.min(.6, Math.max(0, ro - 1.05) * .7) : y === 'toprak' ? .20 + Math.min(.25, ro * .12) : .10);
      if (iz > .03) for (const yn of m.dort ? [-m.iz / 2, m.iz / 2] : [0]) {
        const px = t[0] + cy * yn, pz = t[2] - sy * yn; this.izBirak(i + (yn > 0 ? 2 : 0), px, yn ? this.A.yukseklik(px, pz) : t[1], pz, m.lastikEn * (y === 'asfalt' ? .8 : 1), sy, cy, iz, y === 'asfalt');
      } else this.son[i] = this.son[i + 2] = null;
    }
    if (f.dustu && hz > 1.5) { const as = f.yuzey[1] === 'asfalt'; this.say('c', dt * 50 * this.oran, () => as ? this.ekle(f.x, f.y - .2, f.z, f.vx * .6 + (Math.random() - .5) * 4, 1 + Math.random() * 2.5, f.vz * .6 + (Math.random() - .5) * 4, .035, .5, [4, 2, .5], 1, 1) : this.ekle(f.x, f.y - .1, f.z, f.vx * .3, 1.2, f.vz * .3, .6, 1.3, [.42, .32, .215], .3, 0)); }
    for (const a of ['position', 'color', 'boy']) this.g.attributes[a].needsUpdate = true;
  }
  izBirak(no, x, h, z, w, sy, cy, iz, asfalt) {
    const s = this.son[no], q = [x + cy * w, h + .022, z - sy * w, x - cy * w, h + .022, z + sy * w]; if (!s) { this.son[no] = q; return; }
    const u = (s[0] - q[0]) ** 2 + (s[2] - q[2]) ** 2; if (u < .16) return; this.son[no] = q; if (u > 9) return;
    const k = this.ii = (this.ii + 1) % IZ, rr = asfalt ? [.01, .01, .012] : [.09, .055, .03]; this.ip.set([...s, ...q], k * 12); for (let j = 0; j < 4; j++) this.ic.set([...rr, iz], k * 16 + j * 4);
    const pa = this.ig.attributes.position, ca = this.ig.attributes.color; pa.addUpdateRange(k * 12, 12); ca.addUpdateRange(k * 16, 16); pa.needsUpdate = ca.needsUpdate = true;
  }
  say(ad, n, fn) { let k = (this.kalan[ad] || 0) + n; while (k >= 1) { fn(); k--; } this.kalan[ad] = k; }
  sil() { this.om.fill(0); this.c.fill(0); this.ic.fill(0); this.ig.attributes.color.clearUpdateRanges(); this.ig.attributes.color.needsUpdate = true; this.son = [null, null, null, null]; }
}

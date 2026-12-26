// Deneme alanının yükseklik, yüzey ve engel verisi. Three.js'e bağlı değildir.
export const X0 = -290, Z0 = -210, EN = 580, BOY = 420;
const H = .5, NX = EN / H + 1, NZ = BOY / H + 1;           // yükseklik ızgarası (0.5 m)
export const PAD = { x: 10, z: -84, w: 96, d: 52 };
// yon: tırmanış yönü. inis: aşağı inen rampa
export const RAMPALAR = [
  { x: -16, z: -84, yon: Math.PI / 2, boy: 7, en: 4.2, h: 1.55 },
  { x: 7, z: -84, yon: Math.PI / 2, boy: 9, en: 5.0, h: 1.55, inis: true },
];
const YOL = [[-180, -128], [-60, -128], [60, -128], [180, -128], [222, -102], [214, -55], [176, -22], [168, 26], [202, 72], [192, 124], [132, 142], [40, 132], [-60, 144], [-150, 132], [-208, 92], [-200, 30], [-226, -30], [-222, -98]];
const PIST = [[-100, -22], [-50, -24], [0, -24], [45, -20], [62, 0], [45, 16], [0, 14], [-45, 17], [-62, 34], [-45, 51], [0, 48], [50, 50], [96, 40], [122, 60], [106, 86], [50, 92], [0, 88], [-60, 92], [-115, 84], [-137, 48], [-130, 4]];
const TUMSEK = [ // pistteki atlayışlar: [x, z, tür, ölçüler]
  [-58, -24, 'masa', 9, 9, 2.0], [2, -24, 'ikili', 6.5, 9, 1.5], [18, 15, 'dalga', 6, 5.6, .42], [-24, 16, 'masa', 7, 5, 1.3],
  [0, 48, 'masa', 10, 13, 2.6], [54, 91, 'dalga', 7, 6.6, .55], [-30, 90, 'uclu', 7, 8, 1.7], [-90, 88, 'masa', 6, 4, 1.1],
];
const yum = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

function kapaliEgri(n, adim) { // Catmull-Rom -> eşit aralıklı noktalar
  const ham = [], K = n.length;
  for (let i = 0; i < K; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(q => n[(i + q + K) % K]); for (let j = 0; j < 40; j++) { const t = j / 40, f = (q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); ham.push([f(0), f(1)]); } }
  let top = 0; const L = [0]; for (let i = 0; i < ham.length; i++) { const a = ham[i], b = ham[(i + 1) % ham.length]; top += Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(top); }
  const N = Math.round(top / adim), o = []; let k = 0; adim = top / N;
  for (let i = 0; i < N; i++) { const s = i * adim; while (L[k + 1] < s) k++; const t = (s - L[k]) / (L[k + 1] - L[k]), a = ham[k], b = ham[(k + 1) % ham.length]; o.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, s }); }
  for (let i = 0; i < N; i++) { const a = o[(i + N - 1) % N], b = o[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z), p = o[i]; p.fx = (b.x - a.x) / l; p.fz = (b.z - a.z) / l; p.lx = p.fz; p.lz = -p.fx; }
  const w = Math.round(3 / adim); for (let i = 0; i < N; i++) { const a = o[(i + N - w) % N], b = o[(i + w) % N]; o[i].k = (a.fz * b.fx - a.fx * b.fz) / (2 * w * adim); } // + sola viraj
  o.adim = adim; o.boy = top; return o;
}

export class Arazi {
  constructor() {
    this.h = new Float32Array(NX * NZ); this.dY = new Float32Array(NX * NZ).fill(99); this.dP = new Float32Array(NX * NZ).fill(99);
    this.yol = kapaliEgri(YOL, 1); this.pist = kapaliEgri(PIST, .5);
    const sP = new Float32Array(NX * NZ), lP = new Float32Array(NX * NZ), kP = new Float32Array(NX * NZ);
    const damga = (e, R, d, yaz) => { for (const p of e) { const i0 = Math.max(0, Math.ceil((p.x - R - X0) / H)), i1 = Math.min(NX - 1, (p.x + R - X0) / H), j0 = Math.max(0, Math.ceil((p.z - R - Z0) / H)), j1 = Math.min(NZ - 1, (p.z + R - Z0) / H); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + i * H - p.x, dz = Z0 + j * H - p.z, u = Math.sqrt(dx * dx + dz * dz), k = j * NX + i; if (u < d[k]) { d[k] = u; if (yaz) { sP[k] = p.s + dx * p.fx + dz * p.fz; lP[k] = dx * p.lx + dz * p.lz; kP[k] = p.k; } } } } };
    damga(this.yol, 14, this.dY); damga(this.pist, 13, this.dP, true);
    const T = TUMSEK.map(([x, z, tur, a, b, h]) => { let en = 1e9, s = 0; for (const p of this.pist) { const u = (p.x - x) ** 2 + (p.z - z) ** 2; if (u < en) { en = u; s = p.s; } } return { s, tur, a, b, h }; });
    const tepe = (u, a, h) => (u < 0 || u > a ? 0 : h * (u / a) ** 1.45); // dudağa doğru dikleşen rampa
    const tumsek = (s) => { let y = 0; for (const t of T) { let u = s - t.s; if (u > this.pist.boy / 2) u -= this.pist.boy; if (u < -this.pist.boy / 2) u += this.pist.boy; const { a, b, h } = t;
      if (t.tur === 'masa') { if (u >= 0 && u <= a) y = Math.max(y, tepe(u, a, h)); else if (u > a && u < a + b) y = Math.max(y, h * .97); else if (u >= a + b && u < a * 2.3 + b) y = Math.max(y, h * .97 * (1 - yum((u - a - b) / (a * 1.3)))); }
      else if (t.tur === 'dalga') { if (u > 0 && u < a * b) y = Math.max(y, h * .5 * (1 - Math.cos(u / b * Math.PI * 2))); }
      else for (let i = 0; i < (t.tur === 'uclu' ? 3 : 2); i++) { const v = u - i * (a + b); if (v >= 0 && v <= a) y = Math.max(y, tepe(v, a, h)); else if (v > a && v < a * 1.9) y = Math.max(y, h * (1 - yum((v - a) / (a * .9)))); } } return y; };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * H, z = Z0 + j * H, d = this.dP[k]; let y = this.taban(x, z);
      const kY = yum((this.dY[k] - 5.5) / 8) * yum((d - 6) / 6) * yum((this.padUzak(x, z) - 1) / 8);
      y += kY * (Math.sin(x * .11 + z * .07) * .16 + Math.sin(z * .19 - x * .05) * .12);
      if (d < 13) { // tümsek + viraj banketi
        const l = lP[k], g = 1 - yum((Math.abs(l) - 4.6) / 3.2); let q = tumsek(sP[k]) * g;
        const kv = Math.max(-1, Math.min(1, kP[k] * 16)), dis = -l * Math.sign(kv); if (Math.abs(kv) > .3) { const g2 = yum((Math.abs(kv) - .3) / .6); q += g2 * 1.15 * yum((dis + .3) / 5.2) * (1 - yum((dis - 6.2) / 3.4)); }
        q += Math.sin(x * 2.1) * Math.sin(z * 1.7) * .018 * g; y += q;
      }
      this.h[k] = y;
    }
    this.engel = new Map(); this.cit = [];
    const N = 150; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** .2; this.cit.push([c * q * 258, s * q * 178]); }
    const y0 = this.yol[Math.round(70 / this.yol.adim)], p0 = this.pist[Math.round(20 / this.pist.adim)];
    this.kapiYol = { ...y0, w: 6 }; this.kapiPist = { ...p0, w: 6.2 };
    this.basla = { x: this.yol[40].x, z: this.yol[40].z, yon: Math.atan2(this.yol[40].fx, this.yol[40].fz) };
    this.baslaPist = { x: this.pist[14].x, z: this.pist[14].z, yon: Math.atan2(this.pist[14].fx, this.pist[14].fz) };
    this.baslaRampa = { x: -42, z: -84, yon: Math.PI / 2 };
  }
  taban(x, z) { const k = Math.max(0, Math.max(Math.abs(x) / 262, Math.abs(z) / 182) - 1); return 1.1 * Math.sin(x * .011 + 1) * Math.cos(z * .013) + (k * k * 190 / (1 + k * 5) + k * 6) * (1 + .75 * Math.sin(x * .017 + z * .011) * Math.cos(z * .021 - x * .006)) + Math.min(1, k * 6) * (Math.sin(x * .045) * Math.sin(z * .05) * 1.6); }
  oku(d, x, z) { let u = (x - X0) / H, v = (z - Z0) / H; if (!(u > 0 && v > 0 && u < NX - 1 && v < NZ - 1)) return null; const i = u | 0, j = v | 0, k = j * NX + i; u -= i; v -= j; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + NX] * (1 - u) + d[k + NX + 1] * u) * v; }
  zeminYuk(x, z) { return this.oku(this.h, x, z) ?? this.taban(x, z); }
  rampaProfil(r, t) { return r.inis ? r.h * (1 - t) ** 1.0 : r.h * t ** 1.35; }
  yukseklik(x, z) {
    let y = this.zeminYuk(x, z);
    for (const r of RAMPALAR) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 60) continue; const s = Math.sin(r.yon), c = Math.cos(r.yon), a = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(a) <= r.boy / 2 && Math.abs(l) <= r.en / 2) y = Math.max(y, this.zeminYuk(r.x, r.z) + this.rampaProfil(r, a / r.boy + .5) + .012); else void 0; }
    if (this.yolUzak(x, z) < 4.6 || this.padUzak(x, z) <= 0) y += .04; // asfalt kaplama kalınlığı
    return y;
  }
  yolUzak(x, z) { return this.oku(this.dY, x, z) ?? 99; }
  pistUzak(x, z) { return this.oku(this.dP, x, z) ?? 99; }
  padUzak(x, z) { return Math.max(Math.abs(x - PAD.x) - PAD.w / 2, Math.abs(z - PAD.z) - PAD.d / 2); }
  harman(x, z) { // 0 çim, 1 toprak
    const p = 1 - yum((this.pistUzak(x, z) - 5) / 4), y = 1 - yum((this.yolUzak(x, z) - 4.8) / 2.2), a = 1 - yum((this.padUzak(x, z) - .3) / 3);
    return Math.max(p, y * .85, a * .85);
  }
  yuzey(x, z) { if (this.yolUzak(x, z) < 4.6 || this.padUzak(x, z) <= 0) return 'asfalt'; return this.harman(x, z) > .5 ? 'toprak' : 'cim'; }
  pistVar(x, z, P) { for (let i = 0; i <= P; i += 4) for (let j = 0; j <= P; j += 4) if (this.pistUzak(x + i, z + j) < 12) return true; return false; }
  harmanDokusu(THREE) {
    const d = new Uint8Array(EN * BOY * 4);
    for (let j = 0; j < BOY; j++) for (let i = 0; i < EN; i++) { const x = X0 + i + .5, z = Z0 + j + .5, k = (j * EN + i) * 4; d[k] = this.harman(x, z) * 255; d[k + 1] = (1 - yum((this.pistUzak(x, z) - .8) / 3)) * 255; d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, EN, BOY); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  engelEkle(e) { e.y = this.zeminYuk(e.x, e.z); const R = e.r + .5; for (let i = Math.floor((e.x - R) / 8); i <= (e.x + R) / 8; i++) for (let j = Math.floor((e.z - R) / 8); j <= (e.z + R) / 8; j++) { const k = i * 4096 + j; if (!this.engel.has(k)) this.engel.set(k, []); this.engel.get(k).push(e); } }
  engelBul(x, z, y) {
    // Çit: süper elips sınırı
    const u = Math.abs(x) / 257, v = Math.abs(z) / 177; if (u ** 5 + v ** 5 > 1) { const nx = Math.sign(x) * u ** 4 / 257, nz = Math.sign(z) * v ** 4 / 177, l = Math.hypot(nx, nz); const e = { x: x + nx / l * .75, z: z + nz / l * .75, r: .45 }; return e; }
    const l = this.engel.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (!l) return null;
    for (const e of l) if ((x - e.x) ** 2 + (z - e.z) ** 2 < (e.r + .35) ** 2 && y - .7 < e.y + e.h) return e;
    return null;
  }
  lastikYerleri() { const o = []; for (const [e, ad, d, es] of [[this.yol, 3, 7.4, .014], [this.pist, 5, 8.6, .045]]) for (let i = 0; i < e.length; i += ad) { const p = e[i]; if (Math.abs(p.k) < es) continue; const s = -Math.sign(p.k), x = p.x + p.lx * s * d, z = p.z + p.lz * s * d; if (this.yolUzak(x, z) > 6.6 && this.pistUzak(x, z) > 7.4 && this.padUzak(x, z) > 2) o.push([x, z]); } return o; }
  kazikYerleri() { const o = []; for (let i = 0; i < this.pist.length; i += 16) for (const s of [-1, 1]) { const p = this.pist[i], x = p.x + p.lx * s * 6.6, z = p.z + p.lz * s * 6.6; if (this.pistUzak(x, z) > 6) o.push([x, z]); } return o; }
  koniYerleri() { const o = []; for (let i = 0; i < 9; i++) o.push([-30 + i * 9, -101 + (i % 2) * .6]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; o.push([40 + Math.cos(a) * 9, -74 + Math.sin(a) * 9]); } return o; }
}

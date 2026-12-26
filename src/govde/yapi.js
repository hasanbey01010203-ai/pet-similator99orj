// Gövde tarifleri için parça takımı. Ölçüler metre; arka aks z=0, ön aks z=dingil,
// +Z ileri, +Y yukarı, +X sol. Bütün parçalar düğüm başına tek geometride birleşir (az çizim çağrısı).
import * as THREE from 'three';

export const MAT = {
  krom: ['#e8e8ea', .10, 1], celik: ['#b9bcc0', .32, 1], alu: ['#a9adb2', .42, .95], aluMat: ['#8f9398', .6, .8],
  dokum: ['#777b80', .62, .75], siyahMetal: ['#1b1c1f', .42, .6], siyah: ['#141416', .55, .05], plastik: ['#1c1d20', .7, 0],
  lastik: ['#17171a', .92, 0], koltuk: ['#17171a', .82, 0], altin: ['#b98a35', .30, 1], bakir: ['#7d5a44', .45, .9],
  turuncu: ['#ff7a12', .25, 0], kirmiziCam: ['#b01010', .2, 0, .25], far: ['#f4f6ff', .08, .1, .55], cam: ['#20242a', .06, .3],
};
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export const egri = (n) => {
  if (n.length === 1) return () => n[0];
  const c = new THREE.CatmullRomCurve3(n.map(V), false, 'centripetal'), t = new THREE.Vector3();
  if (n.length === 2) return (u) => [0, 1, 2].map(i => n[0][i] + (n[1][i] - n[0][i]) * u);
  return (u) => { c.getPoint(u, t); return [t.x, t.y, t.z]; };
};

/** fn(u,v) -> [x,y,z] yüzeyi. kapali: v yönünde kapanır (dikişsiz). */
export function izgara(nu, nv, fn, { kapali = false, kapak = false } = {}) {
  const pos = [], uv = [], ix = [], sv = kapali ? nv : nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j < sv; j++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, 1 - j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * sv + j, b = i * sv + (j + 1) % sv, c = a + sv, d = b + sv;
    ix.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  if (kapak) for (const uc of [0, nu]) {
    const bas = pos.length / 3; let x = 0, y = 0, z = 0;
    for (let j = 0; j < sv; j++) { const k = (uc * sv + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); uv.push(0, 0); x += pos[k]; y += pos[k + 1]; z += pos[k + 2]; }
    pos.push(x / sv, y / sv, z / sv); uv.push(0, 0);
    for (let j = 0; j < sv; j++) { const a = bas + j, b = bas + (j + 1) % sv; uc ? ix.push(bas + sv, a, b) : ix.push(bas + sv, b, a); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

/** Kesitlerden gövde. Kesit: {p:[x,y,z], w, ht, hb, e, a}. a: kesit düzleminin eğimi (derece). */
export function loft(k, { n = 24, ara = 6, kapak = true } = {}) {
  const P = egri(k.map(s => s.p));
  const al = (ad, u, d) => {
    const t = u * (k.length - 1), i = Math.min(Math.floor(t), k.length - 2), f = t - i, o = (j) => { const s = k[Math.max(0, Math.min(k.length - 1, j))]; return s[ad] ?? d(s); };
    const a = o(i - 1), b = o(i), c = o(i + 1), e = o(i + 2);
    const v = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f * f * f);
    return ad === 'a' ? v : Math.max(v, .0008);
  };
  // egri() eşit parametreli olsun diye konumu da kesit sırasına göre oku
  const konum = (u) => { const t = u * (k.length - 1), i = Math.min(Math.floor(t), k.length - 2), f = t - i;
    const o = (j) => k[Math.max(0, Math.min(k.length - 1, j))].p; const a = o(i - 1), b = o(i), c = o(i + 1), e = o(i + 2);
    return [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * f * f * f)); };
  void P;
  return izgara((k.length - 1) * ara, n, (u, v) => {
    const p = konum(u), w = al('w', u), ht = al('ht', u, s => s.h ?? s.w), hb = al('hb', u, s => s.h ?? s.ht ?? s.w), e = al('e', u, () => 2), a = al('a', u, () => 0) * Math.PI / 180;
    const t = v * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const x = Math.sign(c) * Math.abs(c) ** (2 / e) * w, h = Math.sign(s) * Math.abs(s) ** (2 / e) * (s > 0 ? ht : hb);
    return [p[0] + x, p[1] + h * Math.cos(a), p[2] + h * Math.sin(a)];
  }, { kapali: true, kapak });
}

/** Üst ve alt kenar eğrisi arasında bombeli panel (önden arkaya yazılır). */
export function panel(ust, alt, { n = 14, m = 6, sis = 0, pay = 0 } = {}) {
  const U = egri(ust), A = egri(alt);
  return izgara(n, m, (u, v) => { const a = U(u), b = A(u); const x = a[0] + (b[0] - a[0]) * v; return [x + sis * 4 * v * (1 - v) + pay, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]; });
}

/** Çamurluk gibi ince sac: yol [y,z] noktaları, gen(u) yarı genişlik, bom kenar düşüşü. */
export function sac(yol, gen, bom, { n = 24, m = 10, us = 2 } = {}) {
  const Y = egri(yol.map(p => [0, p[0], p[1]]));
  return izgara(n, m, (u, v) => {
    const p = Y(u), q = Y(Math.min(1, u + .01)), o = Y(Math.max(0, u - .01));
    let ty = q[1] - o[1], tz = q[2] - o[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
    const s = v * 2 - 1, d = -(typeof bom === 'function' ? bom(u) : bom) * Math.abs(s) ** us;
    // normal = teğete dik; yukarı bakan
    const ny = Math.abs(tz) > 1e-3 ? Math.abs(tz) : 1, nz = tz > 0 ? -ty : ty;
    return [s * gen(u), p[1] + ny * d, p[2] + nz * d];
  });
}
/** Teker etrafında yay çamurluk. Açılar derece, 0 = ileri, 90 = üst. */
export function yayCamurluk(mz, my, r, a0, a1, w, bom) {
  return izgara(30, 10, (u, v) => { const a = (a0 + (a1 - a0) * u) * Math.PI / 180, s = v * 2 - 1, R = r - bom * s * s - (Math.abs(s) > .9 ? .006 : 0); return [s * w, my + Math.sin(a) * R, mz + Math.cos(a) * R]; });
}
export function boru(n, r, { k = 10, ara = 8, kapali = false } = {}) {
  const c = new THREE.CatmullRomCurve3(n.map(V), kapali, 'centripetal');
  if (n.length === 2) return cubuk(n[0], n[1], r, r, k);
  return new THREE.TubeGeometry(c, (n.length - 1) * ara, r, k, kapali);
}
export function cubuk(a, b, r1, r2 = r1, k = 12) {
  const A = V(a), B = V(b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r1, d.length(), k);
  g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  return g;
}
/** Köşeleri kırık kutu. boy:[x,y,z], yer:[x,y,z], don:[x,y,z] derece */
export function kutu(boy, yer, don = [0, 0, 0], kirik = .15) {
  const [x, y, z] = boy.map(q => q / 2), k = Math.min(x, y, z) * kirik * 2, g = new THREE.BufferGeometry();
  // yuvarlatılmış kutu: küreyi kutuya doğru it
  const s = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = s.attributes.position, nr = s.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)].map((q, j) => { const L = [x, y, z][j]; return Math.abs(q) > .4 ? Math.sign(q) * L : Math.sign(q) * (L - k); });
    const ic = c.map((q, j) => { const L = [x, y, z][j] - k; return Math.max(-L, Math.min(L, q)); });
    const d = new THREE.Vector3(c[0] - ic[0], c[1] - ic[1], c[2] - ic[2]); if (d.length() < 1e-9) d.fromBufferAttribute(nr, i); d.normalize();
    p.setXYZ(i, ic[0] + d.x * k, ic[1] + d.y * k, ic[2] + d.z * k); nr.setXYZ(i, d.x, d.y, d.z);
  }
  void g;
  s.applyMatrix4(new THREE.Matrix4().compose(V(yer), new THREE.Quaternion().setFromEuler(new THREE.Euler(...don.map(q => q * Math.PI / 180))), new THREE.Vector3(1, 1, 1)));
  return s;
}
/** X ekseni etrafında torna. profil: [x, yarıçap][] ; yer: [x,y,z] */
export function torna(profil, yer = [0, 0, 0], k = 28) {
  const g = new THREE.LatheGeometry(profil.map(p => new THREE.Vector2(Math.max(p[1], 1e-4), p[0])), k);
  g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)); g.translate(...yer); return g;
}
/** İki nokta arasındaki eksende torna. profil: [oran 0..1, yarıçap][] */
export function tornaAra(a, b, profil, k = 22) {
  const A = V(a), d = V(b).sub(A), L = d.length();
  const g = new THREE.LatheGeometry(profil.map(p => new THREE.Vector2(Math.max(p[1], 1e-4), p[0] * L)), k);
  g.applyMatrix4(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  return g;
}
export const kure = (r, yer, s = [1, 1, 1], k = 20) => { const g = new THREE.SphereGeometry(r, k, Math.ceil(k * .7)); g.scale(...s); g.translate(...yer); return g; };
export function yay(a, b, r, tel, tur) { // helezon yay
  const A = V(a), d = V(b).sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const n = []; for (let i = 0; i <= tur * 10; i++) { const t = i / 10 * Math.PI * 2; n.push(new THREE.Vector3(Math.cos(t) * r, L * i / (tur * 10), Math.sin(t) * r).applyQuaternion(q).add(A)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(n), tur * 10, tel, 5);
}

export class Yapi {
  constructor() { this.dugum = {}; this.cikartmalar = []; }
  /** ayna: true -> x'e göre eşi de eklenir */
  ekle(ad, g, mat, { ayna = false } = {}) {
    const [renk, r, m, e = 0] = typeof mat === 'string' ? MAT[mat] : mat;
    const c = new THREE.Color(renk), n = g.attributes.position.count;
    const yap = (q) => {
      const col = new Float32Array(n * 3), oz = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; oz[i * 3] = r; oz[i * 3 + 1] = m; oz[i * 3 + 2] = e; }
      q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('oz', new THREE.BufferAttribute(oz, 3));
      (this.dugum[ad] ||= []).push(q);
    };
    if (ayna) { const q = aynala(g); yap(q); }
    yap(g); return this;
  }
  cikartma(ad, g, tuval, { ayna = false, r = .35 } = {}) {
    if (ayna) { const q = aynala(g), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); this.cikartmalar.push({ ad, g: q, tuval, r }); }
    this.cikartmalar.push({ ad, g, tuval, r }); return this;
  }
}
function aynala(g) {
  const q = g.clone(); q.scale(-1, 1, 1);
  const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  return q;
}
export function birlestir(liste) {
  let nv = 0, ni = 0; for (const g of liste) { nv += g.attributes.position.count; ni += g.index.count; }
  const ad = { position: 3, normal: 3, color: 3, oz: 3 }, o = {}, ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  for (const k in ad) o[k] = new Float32Array(nv * 3);
  let bv = 0, bi = 0;
  for (const g of liste) {
    for (const k in ad) o[k].set(g.attributes[k].array, bv * 3);
    for (let i = 0; i < g.index.count; i++) ix[bi + i] = g.index.array[i] + bv;
    bv += g.attributes.position.count; bi += g.index.count;
  }
  const r = new THREE.BufferGeometry();
  for (const k in ad) r.setAttribute(k, new THREE.BufferAttribute(o[k], 3));
  r.setIndex(new THREE.BufferAttribute(ix, 1)); return r;
}

/** Telli teker. Teker kendi düğümünün merkezinde (0,0,0) kurulur, X etrafında döner. */
export function telliTeker(y, ad, o) {
  const { r, en, jr, jen, jant = 'krom', gobek = 'alu', gr = .05, gen = .06, tel = 36, telMat = 'celik', disli = false, taraf } = o;
  const h = r - jr + .008, rc = r - h / 2;
  y.ekle(ad, izgara(48, 14, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI * 2; const cc = Math.cos(t), ss = Math.sin(t); const R = rc + Math.sign(cc) * Math.abs(cc) ** .85 * h / 2 - (disli && cc > .5 ? .006 : 0); return [Math.sign(ss) * Math.abs(ss) ** .8 * en, Math.sin(a) * R, Math.cos(a) * R]; }, { kapali: true }), 'lastik');
  if (disli) { // motokros dişleri
    const adet = Math.round(r * 2 * Math.PI / .052);
    for (let i = 0; i < adet; i++) for (const s of i % 2 ? [-.42, .42] : [-.86, 0, .86]) {
      const a = (i / adet) * 360, ya = Math.abs(s) > .6 ? 28 * Math.sign(s) : 0, R = r - .008 - s * s * h * .22;
      const g = new THREE.BoxGeometry(en * .42, .020, .026); g.rotateZ(-ya * Math.PI / 180); g.translate(s * en * .86, R, 0); g.rotateX(a * Math.PI / 180); y.ekle(ad, g, 'lastik');
    }
  } else for (const s of [-.35, 0, .35]) // yol lastiği kanalları
    y.ekle(ad, torna([[s * en - .0022, r - s * s * h * .3 + .0004], [s * en + .0022, r - s * s * h * .3 + .0004]], [0, 0, 0], 48), ['#050506', 1, 0]);
  y.ekle(ad, torna([[-jen, jr + .012], [-jen, jr + .004], [-jen * .8, jr - .004], [-jen * .35, jr - .012], [jen * .35, jr - .012], [jen * .8, jr - .004], [jen, jr + .004], [jen, jr + .012]], [0, 0, 0], 48), jant);
  y.ekle(ad, torna([[-gen, .012], [-gen, gr], [-gen * .82, gr], [-gen * .75, gr * .62], [gen * .75, gr * .62], [gen * .82, gr], [gen, gr], [gen, .012]], [0, 0, 0], 24), gobek);
  for (let i = 0; i < tel; i++) {
    const s = i % 2 ? 1 : -1, a = i / tel * Math.PI * 2, b = a + (i % 4 < 2 ? .42 : -.42);
    y.ekle(ad, cubuk([s * gen * .8, Math.sin(b) * gr * .92, Math.cos(b) * gr * .92], [s * .004, Math.sin(a) * (jr - .01), Math.cos(a) * (jr - .01)], .0017, .0017, 4), telMat);
  }
  if (o.disk) { const d = o.disk; diskEkle(y, ad, d.r, d.x, d.gobek || gr); }
  if (o.zincirDisli) { const z = o.zincirDisli, pr = [[z.x - .003, .035], [z.x - .003, z.r], [z.x + .003, z.r], [z.x + .003, .035]]; y.ekle(ad, torna(pr, [0, 0, 0], 40), z.mat || 'celik'); }
  void taraf;
}
export function diskEkle(y, ad, r, x, gr) {
  y.ekle(ad, torna([[x - .002, r * .76], [x - .002, r], [x + .002, r], [x + .002, r * .76], [x - .002, r * .76]], [0, 0, 0], 48), 'celik');
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, q = r * (i % 2 ? .84 : .92); const g = new THREE.CylinderGeometry(.005, .005, .0052, 6); g.rotateZ(Math.PI / 2); g.translate(x, Math.sin(a) * q, Math.cos(a) * q); y.ekle(ad, g, ['#151517', .8, .2]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; y.ekle(ad, cubuk([x, Math.sin(a - .25) * gr * .8, Math.cos(a - .25) * gr * .8], [x, Math.sin(a) * r * .79, Math.cos(a) * r * .79], .007, .005, 5), 'siyahMetal'); }
}
export function yaziTuvali(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); ciz(g, w, h); return c; }

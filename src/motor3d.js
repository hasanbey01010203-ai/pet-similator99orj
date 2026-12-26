// Gövde tarifini ekrana koyar: düğümler, teker dönüşü, süspansiyon, direksiyon.
import * as THREE from 'three';
import { GOVDE } from './govde/index.js';
import { birlestir } from './govde/yapi.js';
import { AKSESUARLAR } from './aksesuar.js';

let ortak = null;
/** Bütün motor ve sürücü parçalarının tek malzemesi; pürüz/metal/ışıma köşe verisinden okunur. */
export function ortakMalzeme() {
  if (ortak) return ortak;
  ortak = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1 });
  ortak.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 oz; varying vec3 vOz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOz = oz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOz;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vOz.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vOz.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vOz.z;');
  };
  return ortak;
}

export class Motor3D {
  constructor(m, aniso = 4, takili = {}) {
    this.m = m; this.kok = new THREE.Group();
    const y = GOVDE[m.govde](m), o = this.olcu = y.olcu; this.dort = y.dort;
    for (const a of AKSESUARLAR) if (takili[a.id]) a.ekle(y, o, m);
    const D = {}; for (const a of ['sasi', 'egzoz', 'gidon', 'catal', 'on', 'arka', 'salincak', 'amort', 'kol']) D[a] = new THREE.Group();
    this.D = D;
    const aci = m.catalAcisi * Math.PI / 180;
    // Direksiyon ekseni: yerel Y, geriye yatık
    const ana = this.direksiyonAna = new THREE.Group(); ana.position.set(...o.direksiyon); ana.rotation.x = -aci;
    ana.add(D.gidon); D.gidon.add(D.catal);
    this.kok.add(D.sasi, D.egzoz, D.salincak, D.amort, ana);
    D.salincak.position.set(...o.pivot); D.amort.position.set(...y.amort.alt);
    this.amort = y.amort;
    ana.updateMatrix();
    const ters = ana.matrix.clone().invert();
    const kaydir = (v) => new THREE.Matrix4().makeTranslation(-v[0], -v[1], -v[2]);
    const donus = { gidon: ters, catal: ters, salincak: kaydir(o.pivot), amort: kaydir(y.amort.alt) };
    const mat = ortakMalzeme(), koy = {};
    for (const ad in y.dugum) {
      const g = birlestir(y.dugum[ad]); if (donus[ad]) g.applyMatrix4(donus[ad]);
      g.computeBoundingSphere();
      const k = new THREE.Mesh(g, mat); k.castShadow = true; k.receiveShadow = true; D[ad].add(k); koy[ad] = k;
    }
    this.dokular = []; this.cikMat = [];
    for (const c of y.cikartmalar) {
      if (donus[c.ad]) c.g.applyMatrix4(donus[c.ad]);
      let t = this.dokular.find(q => q.image === c.tuval);
      if (!t) { t = new THREE.CanvasTexture(c.tuval); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; this.dokular.push(t); }
      const mm = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: c.r, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
      this.cikMat.push(mm);
      const k = new THREE.Mesh(c.g, mm); k.receiveShadow = true; D[c.ad].add(k);
    }
    // Tekerler
    const oa = new THREE.Vector3(0, m.onR, m.dingil).applyMatrix4(ters); D.on.position.copy(oa); D.catal.add(D.on);
    if (y.dort) this.dortKur(y.dort);
    D.arka.position.set(0, m.arkaR - o.pivot[1], -o.pivot[2]); D.salincak.add(D.arka);
    this.kolBoy = Math.hypot(o.pivot[2], m.arkaR - o.pivot[1]); this.kolAci = Math.asin((o.pivot[1] - m.arkaR) / this.kolBoy);
    this.cosAci = Math.cos(aci);
    this.elcik = [1, -1].map(s => { const e = new THREE.Object3D(); e.position.set(o.elcik[0] * s, o.elcik[1], o.elcik[2]).applyMatrix4(ters); D.gidon.add(e); return e; });
    this.v = new THREE.Vector3(); this.u = new THREE.Vector3();
    this.gc = [m.sag * m.stroke[0], m.sag * m.stroke[1]];
  }
  dortKur(d) { // ön tekerler ayrı ayrı döner ve kendi kollarında oynar
    this.yanlar = [1, -1].map((s) => {
      const kol = new THREE.Group(), kolG = s > 0 ? this.D.kol : this.D.kol.clone(), dir = new THREE.Group(), don = s > 0 ? this.D.on : this.D.on.clone();
      kol.position.set(d.kol[0] * s, d.kol[1], d.kol[2]); kolG.scale.x = s; kol.add(kolG);
      don.position.set(0, 0, 0); dir.add(don); if (s < 0) don.scale.x = -1; this.kok.add(kol, dir); return { s, kol, dir, don };
    });
  }
  /** c: süspansiyon çökmeleri, don: teker açıları, dir: direksiyon açısı */
  guncelle(c, donOn, donArka, dir) {
    const m = this.m, D = this.D;
    const sc = [m.sag * m.stroke[0], m.sag * m.stroke[1]];
    D.catal.position.y = (c[0] - sc[0]) / this.cosAci;
    const a = Math.asin(Math.max(-.9, Math.min(.9, (this.olcu.pivot[1] - m.arkaR - (c[1] - sc[1])) / this.kolBoy))) - this.kolAci;
    D.salincak.rotation.x = -a;
    D.on.rotation.x = donOn; D.arka.rotation.x = donArka + a;
    D.gidon.rotation.y = dir;
    if (this.dort) {
      D.catal.position.y = 0; const dy = c[0] - sc[0], d = this.dort, u = d.on - d.kol[0], ac = Math.asin(Math.max(-.8, Math.min(.8, dy / u)));
      for (const q of this.yanlar) { q.kol.rotation.z = ac * q.s; q.dir.position.set(q.s * (d.kol[0] + u * Math.cos(ac)), m.onR + dy, m.dingil); q.dir.rotation.y = dir; q.don.rotation.x = donOn; }
    }
    // Amortisör iki uç arasında uzar kısalır
    const am = this.amort, p = this.olcu.pivot, sn = Math.sin(-a), cs = Math.cos(-a);
    const dy = am.alt[1] - p[1], dz = am.alt[2] - p[2];
    const ay = p[1] + dy * cs - dz * sn, az = p[2] + dy * sn + dz * cs;
    D.amort.position.set(0, ay, az);
    const u0 = this.u.set(0, am.ust[1] - am.alt[1], am.ust[2] - am.alt[2]), L0 = u0.length(), ac0 = Math.atan2(u0.z, u0.y);
    const ly = am.ust[1] - ay, lz = am.ust[2] - az;
    D.amort.rotation.x = Math.atan2(lz, ly) - ac0; D.amort.scale.y = Math.hypot(ly, lz) / L0;
  }
  sil() { this.kok.traverse(k => k.geometry && k.geometry.dispose()); this.dokular.forEach(t => t.dispose()); this.cikMat.forEach(t => t.dispose()); this.kok.removeFromParent(); }
}

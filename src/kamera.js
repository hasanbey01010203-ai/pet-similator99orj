import * as THREE from 'three';
const V = () => new THREE.Vector3();
export const KAMERALAR = ['Takip', 'Yakın', 'Sürücü gözü', 'Yan'];
export class Kamera {
  constructor() { this.k = new THREE.PerspectiveCamera(62, 1, .12, 1600); this.tur = 0; this.yon = 0; this.mes = 4; this.p = V(); this.h = V(); this.sar = 0; this.titre = 0; this.yuk = 0; this.a = V(); this.b = V(); this.yat = 0; this.eg = 0; }
  otur(f) { this.yon = f.yon; this.yuk = f.y; this.p.set(f.x - Math.sin(f.yon) * 4, f.y + 1.2, f.z - Math.cos(f.yon) * 4); this.h.set(f.x, f.y, f.z); this.yat = 0; this.eg = 0; this.ilk = true; }
  sars(s) { this.titre = Math.min(1, this.titre + s); }
  guncelle(dt, f, g, arazi, kask) { // g: ara değerlenmiş konum
    const k = this.k, hz = Math.hypot(f.vx, f.vz), y = (a, b, h) => a + (b - a) * (1 - Math.exp(-dt * h)), fark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    // Kamera, motorun burnu ile gittiği yönün karışımına bakar: kayarken motorun yanı görünür
    let hed = g.yon; if (hz > 3) hed = g.yon + fark(g.yon, Math.atan2(f.vx, f.vz)) * .55; if (f.dustu) hed = this.yon; this.yon += fark(this.yon, hed) * (1 - Math.exp(-dt * (f.havada > .1 ? 2.5 : 6)));
    this.titre = y(this.titre, 0, 7); const t = performance.now() / 1000, tt = this.titre * .10 + (f.N[0] + f.N[1] > 50 && f.yuzey[1] !== 'asfalt' ? Math.min(hz, 25) * .00035 : Math.min(hz, 60) * .00006), sx = Math.sin(t * 47) * tt, sy = Math.sin(t * 61 + 1) * tt; const s = Math.sin(this.yon), c = Math.cos(this.yon);
    this.yat = y(this.yat, g.yatis, 7); this.eg = y(this.eg, g.egim, 9);
    let fov = 60 + Math.min(18, hz * .42);
    if (this.tur === 2 && !f.dustu) { k.position.copy(kask); k.rotation.set(this.eg * .55 - .06 + sy, g.yon + Math.PI + (f.direksiyon * .25), this.yat * .62, 'YXZ'); k.position.x += sx; fov += 12; }
    else if (this.tur === 3 && !f.dustu) { this.a.set(g.x + c * 3.6 + s * .7, g.y + .25, g.z - s * 3.6 + c * .7); this.a.y = Math.max(this.a.y, arazi.yukseklik(this.a.x, this.a.z) + .35); k.position.copy(this.a); k.lookAt(g.x + s * .6, g.y + .1, g.z + c * .6); fov = 58; }
    else {
      const yk = this.tur === 1, m = (yk ? 2.7 : 3.75) + hz * (yk ? .012 : .022), h = yk ? .72 : 1.05; this.mes = y(this.mes, m, 4); this.yuk = this.ilk ? g.y : y(this.yuk, g.y, f.havada > .1 ? 7 : 11);
      this.a.set(g.x - s * this.mes, this.yuk + h, g.z - c * this.mes); const zem = Math.max(arazi.yukseklik(this.a.x, this.a.z), arazi.yukseklik(g.x - s * this.mes * .5, g.z - c * this.mes * .5)) + .45; if (this.a.y < zem) this.a.y = zem;
      this.p.y = this.ilk ? this.a.y : y(this.p.y, this.a.y, 14); k.position.set(this.a.x + sx, this.p.y + sy, this.a.z);
      this.b.set(g.x + s * 1.6, this.yuk + (yk ? .30 : .42), g.z + c * 1.6); this.h.copy(this.b); k.lookAt(this.h); k.rotateZ(this.yat * .16); this.ilk = false;
    }
    if (k.aspect < 1) fov += 14; if (Math.abs(k.fov - fov) > .03) { k.fov = this.sabit ? fov : y(k.fov, fov, 5); k.updateProjectionMatrix(); }
  }
}

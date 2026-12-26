// Sürücü: eklemli gövde. Eller elciklere, ayaklar ayaklıklara ters kinematikle bağlanır.
import * as THREE from 'three';
import { Yapi, birlestir, loft, kure, kutu, izgara, torna, cubuk } from './govde/yapi.js';
import { ortakMalzeme } from './motor3d.js';

const UST = .285, ALT = .265, UYLUK = .435, BALDIR = .435;
const KIYAFET = {
  mx: { ust: ['#d9dde2', .8, 0], kol: ['#c3161c', .8, 0], alt: ['#20232a', .8, 0], diz: ['#c3161c', .7, 0], bot: ['#e8eaee', .45, 0], botAlt: ['#1a1b1f', .7, 0], eldiven: ['#15161a', .8, 0], kask: ['#eef0f3', .2, 0], kask2: ['#c3161c', .25, 0] },
  yol: { ust: ['#3b2a20', .55, 0], kol: ['#3b2a20', .55, 0], alt: ['#2c405e', .9, 0], diz: ['#2c405e', .9, 0], bot: ['#33241a', .6, 0], botAlt: ['#141416', .8, 0], eldiven: ['#1c1613', .7, 0], kask: ['#d9a514', .18, 0], kask2: ['#17181b', .3, 0] },
};
const parca = (yap) => { const y = new Yapi(); yap((g, m, o) => y.ekle('a', g, m, o)); const g = birlestir(y.dugum.a); const k = new THREE.Mesh(g, ortakMalzeme()); k.castShadow = true; return k; };

export class Surucu {
  constructor(tur) {
    const K = KIYAFET[tur]; this.kok = new THREE.Group(); this.tur = tur;
    // Gövde: kalça (0,0,0), boyun (0,.50,0). +Z göğüs yönü
    this.govde = parca((e) => {
      e(loft([
        { p: [0, .07, -.01], w: .155, ht: .115, hb: .110, a: 90, e: 2.4 }, { p: [0, .16, 0], w: .150, ht: .108, hb: .098, a: 90, e: 2.4 },
        { p: [0, .30, .008], w: .172, ht: .122, hb: .105, a: 90, e: 2.5 }, { p: [0, .41, .004], w: .185, ht: .112, hb: .108, a: 90, e: 2.5 },
        { p: [0, .475, -.005], w: .125, ht: .082, hb: .086, a: 90, e: 2.2 }, { p: [0, .525, .004], w: .062, ht: .060, hb: .062, a: 90, e: 2 }], { n: 26 }), K.ust);
      if (tur === 'mx') { e(kutu([.25, .24, .05], [0, .33, .118], [-4, 0, 0], .45), ['#24262c', .5, 0]); e(kutu([.24, .28, .05], [0, .31, -.090], [4, 0, 0], .45), ['#24262c', .5, 0]); e(torna([[-.075, .07], [-.02, .085], [.02, .085], [.075, .07]]).rotateZ(Math.PI / 2).scale(1, .5, 1).translate(0, .52, .004), ['#24262c', .6, 0]); }
      else { e(loft([{ p: [0, .47, 0], w: .085, ht: .075, hb: .075, a: 90 }, { p: [0, .53, .004], w: .074, ht: .070, hb: .072, a: 90 }], { kapak: false }), ['#2a1d16', .6, 0]); }
      e(kure(.085, [.175, .425, 0], [1, .95, .95], 14), K.kol, { ayna: true });
    });
    this.kalca = parca((e) => {
      e(loft([{ p: [0, -.075, .02], w: .10, ht: .10, hb: .10, a: 90, e: 2.4 }, { p: [0, -.02, 0], w: .158, ht: .125, hb: .125, a: 90, e: 2.4 }, { p: [0, .06, -.008], w: .160, ht: .118, hb: .115, a: 90, e: 2.4 }, { p: [0, .11, -.004], w: .152, ht: .11, hb: .104, a: 90, e: 2.4 }]), K.alt);
      e(torna([[-.014, .150], [.014, .150]]).rotateZ(Math.PI / 2).scale(1.03, 1, .74).translate(0, .10, -.004), ['#141416', .6, 0]);
    });
    this.kafa = parca((e) => this.kask(e, K, tur)); this.kafa.scale.setScalar(.94);
    const kol = (r1, r2, L, mat, ek) => parca((e) => { // kemik: başlangıç (0,0,0), +Z boyunca
      e(loft([{ p: [0, 0, -.02], w: r1 * .7, h: r1 * .7 }, { p: [0, 0, .02], w: r1, h: r1 }, { p: [0, 0, L * .35], w: r1 * 1.04, h: r1 * 1.08 }, { p: [0, 0, L * .8], w: r2 * 1.02, h: r2 * 1.02 }, { p: [0, 0, L + .015], w: r2, h: r2 }, { p: [0, 0, L + .04], w: r2 * .5, h: r2 * .5 }], { n: 16, ara: 3 }), mat);
      if (ek) ek(e);
    });
    this.ustKol = [0, 1].map(() => kol(.058, .046, UST, K.kol));
    this.altKol = [0, 1].map(() => kol(.047, .034, ALT - .03, K.kol, (e) => {
      e(kure(.046, [0, 0, .0], [1, 1, 1], 12), tur === 'mx' ? ['#24262c', .5, 0] : K.kol);
      e(kutu([.085, .050, .075], [0, 0, ALT + .012], [0, 0, 0], .5), K.eldiven); e(kutu([.080, .034, .055], [0, -.026, ALT + .044], [30, 0, 0], .5), K.eldiven);
      e(kutu([.022, .024, .06], [-.03, -.02, ALT + .012], [15, 0, 0], .5), K.eldiven);
    }));
    this.uyluk = [0, 1].map(() => kol(.090, .066, UYLUK, K.alt));
    this.baldir = [0, 1].map(() => kol(.066, .048, BALDIR - .05, tur === 'mx' ? K.diz : K.alt, (e) => {
      e(kure(.066, [0, 0, 0], [1, 1, 1], 12), K.diz);
      // Bot: kemik boyunca aşağı, ayak ucu +Y yönünde
      const b0 = tur === 'mx' ? .12 : .24;
      e(loft([{ p: [0, .004, b0], w: .074, h: .078, e: 2.3 }, { p: [0, .002, b0 + .1], w: .068, h: .073, e: 2.3 }, { p: [0, 0, BALDIR - .02], w: .052, h: .058, e: 2.3 }, { p: [0, 0, BALDIR + .02], w: .044, h: .056, e: 2.4 }], { n: 16, ara: 3 }), K.bot);
      if (tur === 'mx') for (const q of [.16, .23, .30]) e(kutu([.146, .018, .02], [0, .01, q], [0, 0, 0], .3), K.botAlt);
    }));
    // Ayak: bilek (0,0,0), burun +Z
    this.ayak = [0, 1].map(() => parca((e) => {
      e(loft([{ p: [0, -.010, -.078], w: .030, h: .030 }, { p: [0, -.004, -.045], w: .043, h: .050 }, { p: [0, -.006, .03], w: .046, h: .052 }, { p: [0, -.022, .10], w: .049, h: .036 }, { p: [0, -.032, .165], w: .042, h: .026 }, { p: [0, -.036, .190], w: .02, h: .012 }].map(q => ({ ...q, e: 2.6 })), { n: 16, ara: 3 }), K.bot);
      e(kutu([.092, .018, .275], [0, -.060, .055], [0, 0, 0], .4), K.botAlt);
    }));
    this.kok.add(...this.ayak, this.govde, this.kalca, this.kafa, ...this.ustKol, ...this.altKol, ...this.uyluk, ...this.baldir);
    this.poz = { ayakta: 0, on: 0, yan: 0, bacak: [0, 0], egil: 0, basY: 0 };
    this.t = Array.from({ length: 12 }, () => new THREE.Vector3()); this.q = new THREE.Quaternion(); this.mt = new THREE.Matrix4();
    this.havada = null;
  }
  kask(e, K, tur) { // kafa: boyun (0,0,0), kask merkezi (0,.13,.02)
    const C = [0, .135, .015];
    e(loft([{ p: [0, -.03, -.005], w: .055, h: .055, a: 90 }, { p: [0, .06, .0], w: .056, h: .058, a: 90 }], { ara: 2 }), ['#1a1a1c', .9, 0]);
    // Kabuk: yüz açıklığı bırakılmış küre
    const kab = (r, acik) => izgara(28, 32, (u, v) => {
      const f = u * Math.PI * .80, t = v * Math.PI * 2, s = Math.sin(f);
      let x = s * Math.sin(t) * .125, y = Math.cos(f) * .138, z = s * Math.cos(t) * .155;
      if (acik && z > .05 && y < .058 && y > -.052) z = Math.min(z, .092 - Math.abs(y) * .1);
      return [C[0] + x * r, C[1] + y * r, C[2] - .008 + z * r];
    }, { kapali: true });
    e(kab(1, true), K.kask);
    e(kure(.108, [C[0], C[1], C[2] + .004], [1, 1.05, 1.1], 18), ['#141416', .9, 0]);
    const vizor = (h0, h1, r, gen) => izgara(18, 6, (u, v) => { const t = (u - .5) * gen, h = h0 + (h1 - h0) * v; const q = Math.sqrt(Math.max(.1, 1 - (h / .15) ** 2)); return [Math.sin(t) * .127 * r * q, C[1] + h, C[2] - .008 + Math.cos(t) * .157 * r * q]; });
    if (tur === 'mx') {
      e(loft([{ p: [0, .045, .10], w: .090, h: .035, e: 2.6 }, { p: [0, .048, .16], w: .070, h: .034, e: 2.6 }, { p: [0, .052, .205], w: .040, h: .026, e: 2.4 }], { n: 18 }), K.kask); // çene
      e(kutu([.05, .022, .012], [0, .053, .216], [0, 0, 0], .4), ['#141416', .7, 0]);
      e(vizor(-.046, .050, .97, 2.0), ['#24262c', .6, 0]); e(vizor(-.032, .038, 1.0, 1.55), ['#3a5fa8', .06, .7]); // gözlük
      e(torna([[-.02, .1275], [.02, .1275]], [0, 0, 0], 30).rotateZ(Math.PI / 2).scale(1, 1, 1.24).translate(0, C[1] + .008, C[2] - .008), K.kask2);
      e(izgara(10, 10, (u, v) => { const s = v * 2 - 1; return [s * (.112 - .02 * u), .238 + .022 * Math.sin(u * 1.6) - s * s * .030, .075 + u * .185]; }), K.kask2); // siperlik
      e(kutu([.012, .012, .20], [0, .268, .02], [8, 0, 0], .4), K.kask2);
    } else {
      e(loft([{ p: [0, .055, .085], w: .100, h: .038, e: 2.6 }, { p: [0, .060, .130], w: .078, h: .036, e: 2.5 }, { p: [0, .064, .160], w: .040, h: .028, e: 2.3 }], { n: 18 }), K.kask);
      e(vizor(-.050, .062, 1.02, 2.5), ['#15181d', .05, .5]);
      e(torna([[-.012, .1262], [.012, .1262]], [0, 0, 0], 30).scale(1, 1.1, 1.24).translate(0, C[1], C[2] - .008), K.kask2);
    }
  }
  kemik(k, a, b, yukari) { // a -> b, yerel +Z; yerel +Y "yukari"ya yakın
    this.mt.lookAt(b, a, yukari); k.quaternion.setFromRotationMatrix(this.mt); k.position.copy(a);
  }
  eklem(a, c, L1, L2, yon, cikis) { // iki kemikli ters kinematik: orta eklem noktası
    const d = this.t[10].copy(c).sub(a); let L = d.length(); const en = (L1 + L2) * .998;
    if (L > en) { c.copy(a).addScaledVector(d, en / L); L = en; }
    d.divideScalar(d.length() || 1).normalize(); if (L < 1e-3) return cikis.copy(a);
    const x = (L1 * L1 - L2 * L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    const p = this.t[11].copy(yon).addScaledVector(d, -yon.dot(d)).normalize();
    return cikis.copy(a).addScaledVector(d, x).addScaledVector(p, h);
  }
  /** Motorun yerel uzayında poz verir (kok, motorun köküne bağlıdır). */
  guncelle(m3, dt, h) {
    const o = m3.olcu, P = this.poz, y = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
    P.ayakta = y(P.ayakta, h.ayakta, 7); P.on = y(P.on, h.on, 6); P.yan = y(P.yan, h.yan, 6); P.egil = y(P.egil, h.egil, 5); P.basY = y(P.basY, h.bas || 0, 6);
    P.bacak[0] = y(P.bacak[0], h.bacak[0], 7); P.bacak[1] = y(P.bacak[1], h.bacak[1], 7);
    const t = this.t, A = P.ayakta;
    const kal = t[0].set(P.yan * .10, o.oturma[1] + .085 + (o.ayakta[1] - o.oturma[1]) * A + (h.zipla || 0), o.oturma[2] + (o.ayakta[2] - o.oturma[2]) * A + P.on * .20);
    const eg = (o.govdeAci + A * 22 + P.on * 14 + P.egil * 38) * Math.PI / 180, ya = -P.yan * .22;
    this.govde.position.copy(kal); this.govde.rotation.set(eg, 0, ya, 'ZXY');
    this.kalca.position.copy(kal); this.kalca.rotation.set(eg * .55, 0, ya * .5, 'ZXY');
    this.govde.updateMatrix();
    this.kafa.position.set(0, .50, .012).applyMatrix4(this.govde.matrix); this.kafa.rotation.set(eg * .22 - P.egil * .15, P.basY, -(h.yatis || 0) * .55, 'YXZ');
    m3.D.gidon.updateMatrix(); m3.direksiyonAna.updateMatrix();
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      // Kol
      const om = t[1].set(.185 * s, .425, 0).applyMatrix4(this.govde.matrix);
      const el = t[2].copy(m3.elcik[i].position).applyMatrix4(m3.D.gidon.matrix).applyMatrix4(m3.direksiyonAna.matrix);
      const bl = t[3].copy(el); bl.y += .018; bl.z -= .045;
      const dr = this.eklem(om, bl, UST, ALT, t[4].set(s * (1.0 + A * .5), -.55 + A * .5, -.25), t[5]);
      this.kemik(this.ustKol[i], om, dr, t[6].set(0, 1, 0)); this.kemik(this.altKol[i], dr, bl, t[6].set(0, 1, .2));
      // Bacak
      const kb = t[1].set(.095 * s, -.02, .02).applyMatrix4(this.kalca.matrix.compose(this.kalca.position, this.kalca.quaternion, this.kalca.scale));
      const b = P.bacak[i], ay = t[2].set((o.ayaklik[0] + b * .26) * s, o.ayaklik[1] + .072 - b * (o.ayaklik[1] - .09), o.ayaklik[2] - .03 + b * (h.dur ? .02 : .52));
      const dz = this.eklem(kb, ay, UYLUK, BALDIR, t[4].set(s * (.30 + b * .3), .35, 1), t[5]);
      this.kemik(this.uyluk[i], kb, dz, t[6].set(0, 0, 1)); this.kemik(this.baldir[i], dz, ay, t[6].set(s * .18, .25, 1));
      this.ayak[i].position.copy(ay); this.ayak[i].rotation.set(.12 - b * .1 + A * .1, s * .14, 0);
    }
  }
  /** Düşünce: gevşek, yuvarlanan poz. kok artık sahnede serbesttir. */
  savrul(zaman) {
    const g = Math.max(0, 1 - zaman * .55), sal = (f, k) => Math.sin(zaman * f + k) * g;
    const t = this.t;
    this.kalca.position.set(0, 0, 0); this.kalca.rotation.set(0, 0, 0); this.govde.position.set(0, 0, 0); this.govde.rotation.set(.25 + sal(6, 0) * .3, 0, sal(5, 1) * .2);
    this.govde.updateMatrix(); this.kafa.position.set(0, .50, .012).applyMatrix4(this.govde.matrix); this.kafa.rotation.set(.2 + sal(7, 2) * .2, 0, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const om = t[1].set(.185 * s, .425, 0).applyMatrix4(this.govde.matrix), el = t[2].set(s * (.55 + sal(8, i) * .15), .45 + sal(6, i * 2) * .3, .14);
      const d = this.eklem(om, el, UST, ALT, t[4].set(0, -1, -.5), t[5]); this.kemik(this.ustKol[i], om, d, t[6].set(0, 0, 1)); this.kemik(this.altKol[i], d, el, t[6].set(0, 0, 1));
      const kb = t[1].set(.095 * s, -.03, 0), ay = t[2].set(s * (.22 + sal(5, i) * .1), -.72 + sal(7, i) * .08, .12 + sal(6, i * 3) * .3);
      const z = this.eklem(kb, ay, UYLUK, BALDIR, t[4].set(s * .3, 0, 1), t[5]); this.kemik(this.uyluk[i], kb, z, t[6].set(0, 0, 1)); this.kemik(this.baldir[i], z, ay, t[6].set(0, 0, 1)); this.ayak[i].position.copy(ay); this.ayak[i].rotation.set(.9, 0, 0);
    }
  }
  sil() { this.kok.traverse(k => k.geometry && k.geometry.dispose()); this.kok.removeFromParent(); }
}

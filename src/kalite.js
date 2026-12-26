// Görüntü kademeleri ve kendiliğinden ayar.
export const KADEMELER = [
  { ad: 'En düşük', oran: .65, golge: 0, ot: 0, toz: .4, uzak: 380 },
  { ad: 'Düşük', oran: .85, golge: 512, ot: 0, toz: .6, uzak: 550 },
  { ad: 'Orta', oran: 1.1, golge: 1024, ot: 20, toz: .8, uzak: 900 },
  { ad: 'Yüksek', oran: 1.5, golge: 2048, ot: 34, toz: 1, uzak: 1300 },
  { ad: 'En yüksek', oran: 2, golge: 2048, ot: 44, toz: 1, uzak: 1600 },
];
export const TELEFON = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;
export class Kalite {
  constructor(uygula) { this.uygula = uygula; this.secim = 'oto'; this.k = TELEFON ? 2 : 4; this.sifirla(); }
  sifirla() { this.t = 0; this.n = 0; this.uzun = 0; this.kotu = 0; this.iyi = 0; }
  sec(s) { this.secim = s; if (s !== 'oto') this.k = +s; this.sifirla(); this.uygula(KADEMELER[this.k]); }
  kare(dt) {
    if (dt > .25) return; this.t += dt; this.n++; if (this.t < 1) return; const fps = this.fps = this.n / this.t; this.t = 0; this.n = 0;
    if (this.secim !== 'oto') return; const alt = TELEFON ? 42 : 52;
    // 30'un altı hemen, hedefin altı iki saniye üst üste olunca bir kademe iner
    if (fps < alt) { this.kotu += fps < 30 ? 2 : 1; this.iyi = 0; } else { this.kotu = 0; this.iyi++; }
    if (this.kotu >= 2 && this.k > 0) { this.k--; this.kotu = -1; this.uygula(KADEMELER[this.k], true); }
  }
}

// Motosiklet fiziği. Three.js'e bağlı değildir, Node'da test edilir.
// Eksenler: +Y yukarı, yon=0 iken +Z ileri, +X sol.
// yon: sola pozitif, yatis: sola pozitif, egim: burun yukarı pozitif.
import { egriOku } from './motorlar.js';

export const ADIM = 1 / 120;
const G = 9.81;
const sikistir = (x, a, b) => (x < a ? a : x > b ? b : x);
const yumusak = (a, b, x) => { const t = sikistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// kp: tepe tutuşun geldiği boyuna kayma, ap: tepe yanal kayma (tan), kayma: tam kayarken kalan tutuş
export const YUZEY = {
  asfalt: { kp: 0.10, ap: 0.13, kayma: 0.80, direnc: 0.015, toz: 0 },
  toprak: { kp: 0.26, ap: 0.26, kayma: 0.88, direnc: 0.035, toz: 1 },
  cim: { kp: 0.20, ap: 0.22, kayma: 0.78, direnc: 0.055, toz: 0.35 },
};

// Lastik eğrisi: 1'de tepe yapar, sonra "kayma" değerine iner
function lastik(rho, kayma) {
  if (rho < 1) return 1.5 * rho - 0.5 * rho * rho * rho;
  return kayma + (1 - kayma) * Math.exp(-(rho - 1) * 0.7);
}

export class Fizik {
  constructor(motor, dunya) {
    this.d = dunya;
    this.motorSec(motor);
    this.girdi = { gaz: 0, onFren: 0, arkaFren: 0, yon: 0, govde: 0 };
    this.yardim = 1;        // 1: tam, 0.5: az, 0: kapalı
    this.otomatik = true;
    this.koy(0, 0, 0);
  }

  motorSec(m) {
    this.m = m;
    this.Ip = m.kutle * 0.26;     // yunuslama ataleti
    this.Iz = m.kutle * 0.17;     // sapma ataleti
    this.Iw = m.dort ? [0.9, 1.3] : m.arazi ? [0.62, 0.72] : [0.38, 0.48];
    this.a = m.dingil - m.agirlikZ;
    this.b = m.agirlikZ;
    this.sagC = [m.sag * m.stroke[0], m.sag * m.stroke[1]];
  }

  koy(x, z, yon) {
    const m = this.m;
    this.x = x; this.z = z; this.yon = yon;
    this.y = this.d.yukseklik(x, z) + m.agirlikY + 0.02;
    this.vx = this.vy = this.vz = 0;
    this.yonHiz = 0; this.yatis = 0; this.yatisHiz = 0;
    const s = Math.sin(yon), c = Math.cos(yon);
    this.egim = Math.atan2(this.d.yukseklik(x + s * .7, z + c * .7) - this.d.yukseklik(x - s * .7, z - c * .7), 1.4);
    this.egimHiz = 0;
    this.w = [0, 0];               // teker dönüş hızları [ön, arka]
    this.wOnceki = [0, 0];
    this.c = [...this.sagC];       // süspansiyon çökmesi
    this.cHiz = [0, 0];
    this.N = [0, 0];
    this.vites = 1; this.vitesZaman = 0; this.vitesBekle = 0;
    this.devir = m.rolanti; this.yuk = 0;
    this.direksiyon = 0; this.kivrim = 0;
    this.hiz = 0; this.yanHiz = 0; this.ivmeYan = 0; this.ivmeIleri = 0;
    this.kaymaX = [0, 0]; this.kaymaY = [0, 0]; this.rho = [0, 0];
    this.yuzey = ['asfalt', 'asfalt'];
    this.temas = [[x, 0, z], [x, 0, z]];
    this.havada = 0; this.dustu = 0; this.onKayma = 0; this.zeminEgim = 0; this.banket = 0;
    this.havaBas = null; this.kesiciT = 0;
    this.kaldirma = 0; this.kaldirmaAra = 0; this.patlat = 0; this.onYerde = 9; this.yanEgim = 0;
    this.olaylar = [];
    this.guvenli = [x, z, yon]; this.guvenliT = 0;
  }

  dus(neden) {
    if (this.dustu) return;
    this.dustu = 1e-3; this.kaldirma = 0;
    this.dusmeYonu = this.yatis >= 0 ? 1 : -1;
    this.olaylar.push({ tur: 'dusme', neden, hiz: Math.hypot(this.vx, this.vy, this.vz) });
  }

  vitesDegistir(yon) {
    const m = this.m;
    const y = this.vites + yon;
    if (m.oran.length < 2 || y < 1 || y > m.oran.length || this.vitesZaman > 0) return;
    // Motoru patlatacak küçültmeye izin verme
    if (yon < 0 && Math.abs(this.w[1]) * m.oran[y - 1] > m.maxOmega * 1.04) return;
    this.vites = y; this.vitesZaman = m.vitesSuresi; this.vitesBekle = 0.55;
    this.olaylar.push({ tur: 'vites' });
  }

  /** Tekerin oturduğu yükseklik: teker çemberinde 5 noktadan en yükseği. */
  tekerZemin(x, z, fx, fz, r) {
    let en = -1e9;
    for (let i = -2; i <= 2; i++) {
      const o = i * 0.36 * r;
      const h = this.d.yukseklik(x + fx * o, z + fz * o) + Math.sqrt(r * r - o * o) - r;
      if (h > en) en = h;
    }
    return en;
  }

  adim() {
    const dt = ADIM, m = this.m, g = this.girdi;
    if (this.dustu) { this.dusmusAdim(dt); return; }
    const sy = Math.sin(this.yon), cy = Math.cos(this.yon);
    const sp = Math.sin(this.egim), cp = Math.cos(this.egim);
    const sr = Math.sin(this.yatis), cr = Math.cos(this.yatis);
    // Gövde eksenleri
    const fx = sy * cp, fy = sp, fz = cy * cp;                    // ileri
    const ux0 = -sy * sp, uy0 = cp, uz0 = -cy * sp;                // yatmamış yukarı
    const lx = cy, lz = -sy;                                      // yatay sol
    const ux = ux0 * cr + lx * sr, uy = uy0 * cr, uz = uz0 * cr + lz * sr;
    const R = [m.onR, m.arkaR], kol = [this.a, -this.b];

    let Fx = 0, Fy = -m.kutle * G, Fz = 0, Tegim = 0;
    const sabitR = m.lastikEn;
    const n = [null, null], ileri = [null, null], sol = [null, null], cp3 = [null, null];
    let yerde = 0;

    // --- Süspansiyon ---
    for (let i = 0; i < 2; i++) {
      const yh = R[i] - m.agirlikY - this.sagC[i];
      const hx = this.x + fx * kol[i] + ux * yh, hy = this.y + fy * kol[i] + uy * yh, hz = this.z + fz * kol[i] + uz * yh;
      const tx = hx - ux * R[i] * .9, tz = hz - uz * R[i] * .9;
      let zemin;
      if (m.dort) { // sol ve sağ tekerin ortalaması; farkı gövdeyi yana eğer
        const q = m.iz / 2, a = this.tekerZemin(tx + lx * q, tz + lz * q, sy, cy, R[i]), b = this.tekerZemin(tx - lx * q, tz - lz * q, sy, cy, R[i]);
        zemin = (a + b) / 2; this.yanEgim += (Math.atan2(sikistir(b - a, -.7, .7), m.iz) - this.yanEgim) * .25;
      } else zemin = this.tekerZemin(tx, tz, sy, cy, R[i]);
      const dip = (R[i] - sabitR) * Math.max(uy, .2) + sabitR;
      let c = (zemin + dip - hy) / Math.max(uy, 0.35);
      // Dik duvara (rampanın yanı/arkası) çarpma
      if (c > m.stroke[i] + R[i] * 0.55 && c - this.c[i] > 0.2) {
        const v = Math.hypot(this.vx, this.vz);
        if (v > 5) { this.vx *= -.25; this.vz *= -.25; this.dus('duvar'); return; }
        this.x -= this.vx * dt * 2; this.z -= this.vz * dt * 2; this.vx *= -.3; this.vz *= -.3;
        c = m.stroke[i];
      }
      const eski = this.c[i];
      if (c <= 0 || uy < 0.05) { this.c[i] = Math.max(0, eski - dt * 3); this.cHiz[i] = 0; this.N[i] = 0; this.kaymaX[i] = this.kaymaY[i] = this.rho[i] = 0; continue; }
      const cv = sikistir((c - eski) / dt, -6, 9);
      this.cHiz[i] = cv;
      const S = m.stroke[i];
      let N = m.yay[i] * c + m.sonumK[i] * (cv > 0 ? 0.9 : 1.7) * cv;
      const tk = c - S * 0.86;
      if (tk > 0) N += (m.yay[i] * (S / 0.3) * 16 * tk + m.sonumK[i] * 2.0 * Math.max(cv, 0)) * (cv > 0 ? 1 : 0.3); // takoz darbeyi yutar, geri fırlatmaz
      N = sikistir(N, 0, m.kutle * G * 9);
      this.c[i] = c;
      this.N[i] = N;
      if (N <= 0) continue;
      yerde++;
      const e = 0.22;
      // İki yandan küçük olanı seç: rampa ucundaki uçurum normali bozmasın
      const h0 = this.d.yukseklik(tx, tz);
      const kucuk = (p, q) => (Math.abs(p - q) < .5 ? (p + q) / 2 : Math.abs(p) < Math.abs(q) ? p : q);
      const gx = kucuk((this.d.yukseklik(tx + e, tz) - h0) / e, (h0 - this.d.yukseklik(tx - e, tz)) / e);
      const gz = kucuk((this.d.yukseklik(tx, tz + e) - h0) / e, (h0 - this.d.yukseklik(tx, tz - e)) / e);
      const nl = 1 / Math.sqrt(gx * gx + gz * gz + 1);
      const nx = -gx * nl, ny = nl, nz = -gz * nl;
      n[i] = [nx, ny, nz];
      const k = sy * nx + cy * nz;
      let ax = sy - nx * k, ay = -ny * k, az = cy - nz * k;
      const al = 1 / Math.hypot(ax, ay, az); ax *= al; ay *= al; az *= al;
      ileri[i] = [ax, ay, az];
      sol[i] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
      cp3[i] = [hx + ux * (c - R[i]) - this.x, hy + uy * (c - R[i]) - this.y, hz + uz * (c - R[i]) - this.z];
      this.temas[i] = [tx, zemin, tz];
      this.yuzey[i] = this.d.yuzey(tx, tz);
      Fx += nx * N; Fy += ny * N; Fz += nz * N;
      const px = cp3[i];
      // tork · sol eksen (yatay sol = lx,0,lz)
      Tegim += lx * (px[1] * nz * N - px[2] * ny * N) + lz * (px[0] * ny * N - px[1] * nx * N);
    }
    const yerOn = n[0] !== null, yerArka = n[1] !== null;
    const ref = yerArka ? 1 : 0;
    const vYatay = Math.hypot(this.vx, this.vz);
    let v = this.vx * sy + this.vz * cy, vyan = this.vx * lx + this.vz * lz;
    this.onYerde = yerOn ? this.onYerde + dt : 0;   // yatık inişte yardım kısa süre tolerans tanır
    if (yerde) {
      const f = ileri[ref], s = sol[ref];
      v = this.vx * f[0] + this.vy * f[1] + this.vz * f[2];
      vyan = this.vx * s[0] + this.vy * s[1] + this.vz * s[2];
      this.zeminEgim = Math.asin(sikistir(f[1], -1, 1));
      this.banket = Math.atan2(n[ref][0] * lx + n[ref][2] * lz, n[ref][1]);
    }
    this.hiz = v; this.yanHiz = vyan;
    const yard = this.yardim;

    // --- Motor, debriyaj, vites ---
    const oran = m.oran[this.vites - 1];
    let gaz = g.gaz;
    // Ön kaldırma yardımı: gövdeyi geriye atınca bilerek kaldırmaya izin verir
    const goreli = this.egim - this.zeminEgim;
    if (yard > 0 && yerArka && !yerOn) {
      const hedef = Math.abs(this.yatis - this.banket) > .42 ? 0 : 0.16 + Math.max(0, -g.govde) * 0.42;
      const kis = sikistir(1 - (goreli + this.egimHiz * 0.30 - hedef) * 5, 0, 1);
      gaz *= 1 - yard * (1 - kis);
    }
    // Yatıkken ön hafiflerse gazı kıs: ön lastik dönüşü kaçırmasın
    if (yard > 0 && yerArka && !m.dort && g.govde > -.3) {
      const yt = sikistir((Math.abs(this.yatis - this.banket) - .2) / .3, 0, 1);
      gaz *= 1 - yard * yt * sikistir(1 - this.N[0] / (m.kutle * G * .24), 0, .9);
    }
    const yz1 = YUZEY[this.yuzey[1]];
    const sx1 = this.kaymaX[1];
    if (yard > 0 && yerArka && sx1 > 0) {
      const sinir = yz1.toz ? 2.0 : 1.05;     // toprakta biraz patinaj hızlandırır
      gaz *= 1 - yard * sikistir((sx1 - sinir) / 1.3, 0, .95);
    }
    let tekerDevri = Math.abs(this.w[1]) * oran * 30 / Math.PI;
    let Tmotor = 0, bagli = true;
    if (this.vitesZaman > 0) {
      this.vitesZaman -= dt; bagli = false;
      this.devir += (Math.max(tekerDevri, m.rolanti) - this.devir) * sikistir(dt * 16, 0, 1);
    } else if (m.tip === 'benzin' && tekerDevri < m.kalkis * (0.45 + 0.55 * g.gaz)) {
      // Debriyaj kaydırarak kalkış
      bagli = false;
      const hedef = g.gaz > 0.03 ? Math.max(m.rolanti, m.kalkis * (0.45 + 0.55 * g.gaz)) : Math.max(m.rolanti, tekerDevri);
      this.devir += (hedef - this.devir) * sikistir(dt * 7, 0, 1);
      if (g.gaz > 0.03) Tmotor = m.torkMax * egriOku(m.egri, this.devir / m.kesici) * gaz;
      else if (tekerDevri > m.rolanti * .9) Tmotor = -m.torkMax * m.motorFreni * .4;
    } else {
      this.devir += (tekerDevri - this.devir) * sikistir(dt * 30, 0, 1);
      const o = tekerDevri / m.kesici;
      if (m.tip === 'elektrik') gaz *= sikistir((1.012 - o) / 0.03, 0, 1);
      else if (o >= 1) this.kesiciT = 0.045;
      if (this.kesiciT > 0) { this.kesiciT -= dt; gaz = 0; }
      Tmotor = m.torkMax * egriOku(m.egri, Math.min(o, 1)) * gaz
        - m.torkMax * m.motorFreni * (1 - gaz) * Math.min(1, o * 1.6);
      if (o > 1.02) Tmotor -= m.torkMax * (o - 1.02) * 6;
    }
    // Zayıf motorda debriyaj vurarak ön kaldırma: gövde geride + tam gaz + düşük hız
    if (m.tip === 'benzin' && g.govde < -.6 && g.gaz > .7 && this.vites <= 2 && v < 9 && yerArka) {
      if (this.patlat < .9) { this.patlat += dt; if (Tmotor > 0) Tmotor *= 1.75; }
    } else if (g.gaz < .3) this.patlat = 0;
    this.yuk += (gaz - this.yuk) * sikistir(dt * 18, 0, 1);
    if (this.vitesBekle > 0) this.vitesBekle -= dt;
    if (this.otomatik && m.oran.length > 1 && this.vitesZaman <= 0 && this.vitesBekle <= 0 && yerArka && !(this.kaldirma > .25 && this.devir < m.kesici * .93)) {
      const d = Math.abs(v) / m.arkaR * oran * 30 / Math.PI;
      const yukari = m.gucDevri * (0.62 + 0.42 * g.gaz);
      if (d > yukari && this.vites < m.oran.length && g.gaz > .02) this.vitesDegistir(1);
      else if (this.vites > 1) {
        const alt = d * m.oran[this.vites - 2] / oran;
        if (alt < m.gucDevri * (0.46 + 0.42 * g.gaz)) this.vitesDegistir(-1);
      }
    }

    // --- Lastikler: boyuna ---
    const frenG = [m.onFren, m.arkaFren], lever = [g.onFren, g.arkaFren];
    const FxT = [0, 0];
    let tekerTepki = 0, Fyr = 0;
    const tanY = m.dort ? 0 : Math.tan(sikistir(this.yatis - this.banket, -1.1, 1.1));
    for (let i = 0; i < 2; i++) {
      const yz = YUZEY[this.yuzey[i]], mu = m.tutus[this.yuzey[i]], r = R[i], N = this.N[i];
      const I = this.Iw[i] + (i === 1 && bagli ? m.atalet * oran * oran : 0);
      const Td = i === 1 ? Tmotor * oran * 0.9 : 0;
      const vr = Math.max(Math.abs(v), 2.5);
      const kamber = 0.55 / mu;
      const yanV = i === 1 ? vyan - this.b * this.yonHiz : 0;
      const sY = i === 1 ? -(yanV / vr) / yz.ap + kamber * tanY : 0;
      let Tb = lever[i] * frenG[i] * m.kutle * G * r;
      if (yard > 0 && N > 0) {
        // ABS ve arka teker kalkma koruması
        let sinir = mu * N * r * (0.97 - 0.25 * Math.min(1, Math.abs(tanY)));
        if (i === 0 && !yerArka) sinir *= sikistir(1 + goreli * 6 + this.egimHiz * .6, 0, 1);
        const abs = Math.min(Tb, Math.max(sinir, 0) + I * 4);
        Tb += (abs - Tb) * Math.min(1, yard * 1.5) * (i === 1 && g.kilit ? 0 : 1);
      }
      const kuvvet = (w) => {
        const sX = (w * r - v) / vr / yz.kp;
        const rho = Math.hypot(sX, sY);
        this.kaymaX[i] = sX; this.kaymaY[i] = sY; this.rho[i] = rho;
        if (rho < 1e-6) return [0, 0];
        const k = mu * N * lastik(rho, yz.kayma) / rho;
        return [k * sX, k * sY];
      };
      const once = this.w[i];
      let F = N > 0 ? kuvvet(once) : [0, 0];
      const K = N > 0 && this.rho[i] < 1.5 ? mu * N * 1.5 / (yz.kp * vr) * r : 0;
      const payda = I + dt * K * r;
      let w = once + dt * (Td - F[0] * r) / payda;
      const dB = dt * (Tb + (N > 0 ? 0 : 0.6)) / payda;
      w = Math.abs(w) < dB ? 0 : w - Math.sign(w) * dB;
      this.w[i] = w;
      if (N > 0) F = kuvvet(w);
      FxT[i] = F[0] - Math.sign(v) * Math.min(1, Math.abs(v)) * yz.direnc * N;
      if (i === 1) Fyr = F[1];
      tekerTepki += this.Iw[i] * (w - once) / dt;
    }

    // --- Yatış ve dönüş isteği ---
    const vk = Math.max(Math.abs(v), 0.5);
    const muOn = yerde ? m.tutus[this.yuzey[ref]] : 1;
    const enYatis = Math.min(m.yatis * Math.PI / 180, Math.atan(muOn * (0.90 + 0.22 * (1 - yard))));
    const gir = -g.yon;
    const enK = Math.tan(m.gidonAcisi * Math.PI / 180) / m.dingil * 0.62;
    const tavan = Math.tan(Math.min(enYatis + Math.max(0, this.banket * Math.sign(gir)), 1.1));
    const hedefK = gir * Math.min(enK, G * tavan / (vk * vk));
    let hedefYatis = Math.atan(vk * vk * hedefK / G);
    const cev = m.ceviklik / (1 + vYatay * 0.012);
    if (!yerde) hedefYatis = gir * 0.45;
    let cevik = yerde ? cev : 3.2;
    if (m.dort && yerde) { cevik = 13; hedefYatis = this.yanEgim - this.ivmeYan * .007; }
    let yIvme = cevik * cevik * (hedefYatis - this.yatis) - 1.9 * cevik * this.yatisHiz;
    // Ön havadayken denge zamanla zorlaşır; oyuncu yönle toparlar
    if (this.kaldirma > 1.5) {
      const z = this.kaldirma, zor = Math.min(1, (z - 1.5) / 9) * (m.dort ? 30 : 16);
      yIvme += (Math.sin(z * 1.3) + .6 * Math.sin(z * 2.3 + 1)) * zor;
    }
    this.kivrim += (hedefK - this.kivrim) * sikistir(dt * 9, 0, 1);

    let Mz = 0, Fyf = 0;
    if (yerde) {
      const dus = yumusak(2.0, 5.0, vk);
      const kY = G * Math.tan(this.yatis) / (vk * vk);
      const kk = this.kivrim * (1 - dus) + sikistir(m.dort ? this.kivrim : kY, -enK, enK) * dus;
      let istek = v * kk;
      const beta = Math.atan2(vyan, Math.max(Math.abs(v), 3));   // gövde kayma açısı
      const izin = (YUZEY[this.yuzey[ref]].toz ? (m.dort ? 0.45 : 0.30) : 0.09) + 0.25 * (1 - yard);
      if (Math.abs(beta) > izin) istek += (beta - Math.sign(beta) * izin) * 7 * dus;
      // Sürücü gidonu istenen dönüş için kırar; arka kayınca kendiliğinden ters gidon çıkar
      const yz = YUZEY[this.yuzey[0]], mu = m.tutus[this.yuzey[0]], N = this.N[0];
      const vr = Math.max(Math.abs(v), 2.5);
      const yanOn = (vyan + this.a * this.yonHiz) / vr;
      if (yerOn) {
        const ist = (this.b * Fyr + this.Iz * 9 * (istek - this.yonHiz)) / this.a;
        const bos = Math.sqrt(Math.max((mu * N) ** 2 - FxT[0] ** 2, (mu * N * .15) ** 2));
        const u = sikistir(ist / bos, -.995, .995);
        const s = 2 * Math.sin(Math.asin(u) / 3);
        const kamber = 0.55 / mu * tanY;
        let del = Math.atan(yanOn + (s - kamber) * yz.ap);
        const enD = m.gidonAcisi * Math.PI / 180;
        if (Math.abs(del) > enD) {
          del = Math.sign(del) * enD;
          const s2 = (Math.tan(del) - yanOn) / yz.ap + kamber, a2 = Math.abs(s2);
          Fyf = a2 < 1e-6 ? 0 : bos * lastik(a2, yz.kayma) * s2 / a2;
        } else Fyf = u * bos;
        const gorsel = Math.atan(this.kivrim * m.dingil) * (1 - dus) + del * dus;
        this.direksiyon += (gorsel - this.direksiyon) * sikistir(dt * 14, 0, 1);
        // Ön lastik istenen kuvveti veremiyorsa ön kayar
        const acik = Math.abs(ist) / Math.max(bos, 1);
        const yatik = Math.abs(this.yatis - this.banket);
        if (acik > 1.12 && yatik > 0.28 && vk > 4) this.onKayma += dt * (acik - 1) * (2.2 * (1 - yard) + (g.onFren > .4 ? .45 : .06) * yard) * (1 - yard * sikistir(1.2 - this.onYerde, 0, 1));
        else this.onKayma = Math.max(0, this.onKayma - dt * 1.5);
        if (this.onKayma > 0.30) { this.dus('on'); return; }
      } else this.direksiyon += (Math.atan(this.kivrim * m.dingil) * .3 - this.direksiyon) * dt * 6;
      Mz = (this.a * Fyf - this.b * Fyr) + (yerOn ? 0 : this.Iz * 5 * (istek - this.yonHiz));
      this.yonHiz += Mz / this.Iz * dt;
      this.yonHiz += (v * this.kivrim - this.yonHiz) * (1 - dus) * sikistir(dt * 25, 0, 1);
      if (dus < 1) { // çok yavaşken yana kaymayı öldür
        const s = sol[ref], k = vyan * (1 - dus) * sikistir(dt * 25, 0, 1);
        this.vx -= s[0] * k; this.vy -= s[1] * k; this.vz -= s[2] * k;
      }
      // Tutuş yetmiyorsa motor içeri yatmaya devam eder
      const eksik = Math.tan(this.yatis) - this.ivmeYan / G;
      if (!m.dort && vk > 5 && (this.rho[1] > 1.2 || this.onKayma > 0.05) && eksik * this.yatis > 0)
        yIvme += eksik * G / m.agirlikY * (0.65 - 0.5 * yard);
      if (yard < 1 && this.rho[1] > 2.5 && Math.abs(beta) > 0.85) { this.dus('arka'); return; }
    } else {
      this.direksiyon += (gir * 0.25 - this.direksiyon) * dt * 5;
      this.yonHiz += (gir * 0.7 - this.yonHiz) * dt * 1.6;
    }
    this.yatisHiz = sikistir(this.yatisHiz + yIvme * dt, -3.4, 3.4);
    this.yatis += this.yatisHiz * dt;

    // --- Lastik kuvvetlerini gövdeye uygula ---
    const FyT = [Fyf, Fyr];
    let yanTop = 0, ilTop = 0;
    for (let i = 0; i < 2; i++) {
      if (!n[i]) continue;
      const f = ileri[i], s = sol[i];
      const qx = f[0] * FxT[i] + s[0] * FyT[i], qy = f[1] * FxT[i] + s[1] * FyT[i], qz = f[2] * FxT[i] + s[2] * FyT[i];
      Fx += qx; Fy += qy; Fz += qz;
      yanTop += FyT[i]; ilTop += FxT[i];
      const p = cp3[i];
      // Yanal kuvvet yunuslama yapmaz (yatışla dengelenir); yalnız boyuna kuvvet
      const bx = f[0] * FxT[i], by = f[1] * FxT[i], bz = f[2] * FxT[i];
      Tegim += lx * (p[1] * bz - p[2] * by) + lz * (p[0] * by - p[1] * bx);
    }
    const V = Math.hypot(this.vx, this.vy, this.vz);
    const hd = 0.5 * 1.2 * m.cda * V * (this.egil || 1);
    Fx -= hd * this.vx; Fy -= hd * this.vy; Fz -= hd * this.vz;

    // --- Yunuslama ---
    let Tb = -(Tegim - tekerTepki);
    const Ntop = this.N[0] + this.N[1];
    // Sürücü ağırlığını kaydırır. Tam gazda ön hafifleyince kendiliğinden öne yüklenir
    let kay = -g.govde * (g.govde < 0 ? 46 : 26) / m.kutle;
    if (yard > 0 && Math.abs(g.govde) < .1 && yerArka) kay -= yard * 24 / m.kutle * g.gaz * sikistir(1.6 - this.N[0] / (m.kutle * G * .18), 0, 1);
    Tb += kay * Math.min(Ntop, m.kutle * G * 2) * sikistir(1.2 - Math.abs(goreli) * 1.5, 0, 1);
    if (yard > 0 && yerArka && !yerOn) { // denge noktasına yaklaşınca sürücü arka frene dokunur
      const as = goreli + this.egimHiz * .25 - (Math.abs(this.yatis - this.banket) > .42 ? 0 : 0.20 + Math.max(0, -g.govde) * 0.42);
      if (as > 0) Tb -= yard * this.Ip * Math.min(as * 45, 26);
    }
    if (!yerde) {
      // Sürücü havada gövdesiyle motoru çevirir; dönüş hızı sınırlı
      const etki = yumusak(.06, .3, this.havada);
      if (g.govde) Tb += this.Ip * Math.abs(g.govde) * etki * sikistir((-g.govde * 3.3 - this.egimHiz) * 3, -7, 7);
      // Havada burnu uçuş yönüne çeviren hafif yardım
      const ucus = Math.atan2(this.vy, Math.max(vYatay, 3));
      Tb += yard * (1 - Math.abs(g.govde)) * this.Ip * ((ucus * .75 - this.egim) * 5 - this.egimHiz * 2.6);
      Tb -= this.Ip * this.egimHiz * .35;
    }
    this.egimHiz = sikistir(this.egimHiz + Tb / this.Ip * dt, -7, 7);
    this.egim += this.egimHiz * dt;
    this.yon += this.yonHiz * dt;

    // --- Konum ---
    const im = dt / m.kutle;
    this.vx += Fx * im; this.vy += Fy * im; this.vz += Fz * im;
    this.ivmeYan += (yanTop / m.kutle - this.ivmeYan) * dt * 14;
    this.ivmeIleri += (ilTop / m.kutle - this.ivmeIleri) * dt * 10;
    if (yerde) {
      const bos = g.gaz < 0.02;
      if (vYatay < 0.35 && bos && !g.geri) { // dururken yokuşta kayma: ayak yerde
        this.vx *= .8; this.vz *= .8; this.yonHiz *= .8; this.w[0] = this.w[1] = 0;
      }
      if (g.geri && v > -1.3 && v < 0.4) { // ayakla geri itme
        this.vx -= sy * 2.6 * dt; this.vz -= cy * 2.6 * dt;
        this.w[0] = v / R[0]; this.w[1] = v / R[1];
      }
    }
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;

    // --- Havada kalma, iniş ---
    if (!yerde) {
      if (!this.havaBas) this.havaBas = { x: this.x, z: this.z, t: 0, vy: 0 };
      this.havada += dt; this.havaBas.t += dt; this.havaBas.vy = this.vy;
    } else {
      if (this.havaBas) {
        const h = this.havaBas; this.havaBas = null;
        const yol = Math.hypot(this.x - h.x, this.z - h.z);
        const nn = n[ref];
        const carp = -(this.vx * nn[0] + h.vy * nn[1] + this.vz * nn[2]);
        this.olaylar.push({ tur: 'inis', sure: h.t, yol, siddet: Math.max(0, carp) });
        const aci = this.egim - this.zeminEgim;
        if (h.t > .25 && (carp > 13 + m.stroke[0] * 12 || aci > 1.05 || aci < -0.8 || Math.abs(this.yatis - this.banket) > .95)) { this.dus('inis'); return; }
      }
      this.havada = 0;
    }
    // Ön teker havada sayacı (kısa sekmeleri affeder)
    if (yerArka && !yerOn && goreli > .10 && v > 1.5) { this.kaldirma += dt; this.kaldirmaAra = 0; }
    else if (this.kaldirma > 0 && (this.kaldirmaAra += dt) > .18) {
      if (this.kaldirma > .8) this.olaylar.push({ tur: 'kaldirma', sure: this.kaldirma });
      this.kaldirma = 0;
    }
    // Devrilme sınırları
    if (yerArka && !yerOn && goreli > 1.25) { this.dus('arkaya'); return; }
    if (yerOn && !yerArka && goreli < -1.05) { this.dus('one'); return; }
    if (yerde && Math.abs(this.yatis - this.banket) > 1.22) { this.dus('yan'); return; }
    if (uy < 0.15 && this.y < this.d.yukseklik(this.x, this.z) + 0.55) { this.dus('ters'); return; }

    this.engelBak();
    // Kaldırma noktası
    this.guvenliT += dt;
    if (this.guvenliT > 1 && yerOn && yerArka && Math.abs(this.yatis) < .3 && Math.abs(this.zeminEgim) < .15 && Math.abs(this.banket) < .2) {
      this.guvenliT = 0; this.guvenli = [this.x, this.z, this.yon];
    }
  }

  engelBak() {
    const e = this.d.engelBul && this.d.engelBul(this.x, this.z, this.y);
    if (!e) return;
    const dx = this.x - e.x, dz = this.z - e.z, L = Math.hypot(dx, dz) || 1e-3;
    const nx = dx / L, nz = dz / L, vn = this.vx * nx + this.vz * nz;
    this.x = e.x + nx * (e.r + .35); this.z = e.z + nz * (e.r + .35);
    if (vn < 0) {
      this.vx -= nx * vn * 1.35; this.vz -= nz * vn * 1.35;
      this.olaylar.push({ tur: 'carpma', siddet: -vn });
      if (-vn > 5) this.dus('engel');
    }
  }

  dusmusAdim(dt) {
    this.dustu += dt;
    const h = this.d.yukseklik(this.x, this.z) + 0.30;
    this.vy -= G * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    const hed = this.dusmeYonu * 1.42;
    if (this.y < h) {
      if (this.vy < -3) this.olaylar.push({ tur: 'carpma', siddet: -this.vy });
      this.y = h; this.vy = Math.max(0, -this.vy * .25);
      const v = Math.hypot(this.vx, this.vz), k = v > 0 ? Math.max(0, v - 6.2 * dt) / v : 0;
      this.vx *= k; this.vz *= k;
      this.yatis += (hed - this.yatis) * dt * 9;
      const c = Math.cos(this.yon), s = Math.sin(this.yon);
      const zem = Math.atan2(this.d.yukseklik(this.x + s * .6, this.z + c * .6) - this.d.yukseklik(this.x - s * .6, this.z - c * .6), 1.2);
      const tam = Math.round((this.egim - zem) / (2 * Math.PI)) * 2 * Math.PI;
      this.egim += (zem + tam - this.egim) * dt * 8;
      this.yonHiz *= 1 - dt * 1.4; this.egimHiz = 0;
    } else { this.yatis += this.dusmeYonu * dt * 2.5; this.egim += this.egimHiz * dt; }
    this.yon += this.yonHiz * dt;
    this.hiz = Math.hypot(this.vx, this.vz);
    this.engelBakDus();
    this.w[0] *= 1 - dt; this.w[1] *= 1 - dt * 2;
    this.devir += (this.m.rolanti - this.devir) * dt * 3; this.yuk = 0;
    this.c[0] += (0.02 - this.c[0]) * dt * 5; this.c[1] += (0.02 - this.c[1]) * dt * 5;
    this.N[0] = this.N[1] = 0; this.rho[0] = this.rho[1] = 0;
  }

  engelBakDus() {
    const e = this.d.engelBul && this.d.engelBul(this.x, this.z, this.y);
    if (!e) return;
    const dx = this.x - e.x, dz = this.z - e.z, L = Math.hypot(dx, dz) || 1e-3;
    const vn = (this.vx * dx + this.vz * dz) / L;
    if (vn < 0) { this.vx -= dx / L * vn * 1.3; this.vz -= dz / L * vn * 1.3; }
  }

  kaldir() {
    const [x, z, y] = this.guvenli;
    this.koy(x, z, y);
  }
}

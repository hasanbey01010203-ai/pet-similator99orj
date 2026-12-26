// Sesler kodla üretilir: motor sesi her devir için önceden hesaplanan kusursuz döngülerdir,
// oyunda yalnız hız ve ses düzeyi değişir (telefonda işlemci yemez).
const KADEME = [1200, 2000, 3200, 4800, 6800, 9200];
export class Ses {
  constructor() { this.ctx = null; this.duzey = .8; }
  baslat() { // yalnız kullanıcı dokunuşundan çağrılır
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = this.ctx = new A({ latencyHint: 'interactive' }); this.ana = c.createGain(); this.ana.gain.value = this.duzey; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.ana.connect(k); k.connect(c.destination);
      const n = this.gurultu = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const kat = (tip, f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = tip; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.ana); s.start(0, Math.random()); return { b, g }; };
      this.ruzgar = kat('bandpass', 500, .5); this.zemin = kat('lowpass', 260, .7); this.toz = kat('bandpass', 1500, .6); this.cig = kat('bandpass', 1050, 9); this.cig2 = kat('bandpass', 1620, 12);
      if (this.bekleyen) this.motorSec(this.bekleyen);
    }
    this.ctx.resume();
  }
  duraklat() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  devam() { if (this.ctx) this.ctx.resume(); }
  sesAyar(v) { this.duzey = v; if (this.ana) this.ana.gain.value = v; }
  motorSec(m) {
    this.bekleyen = m; if (!this.ctx) return; const c = this.ctx;
    if (this.motor) { for (const s of this.motor.kaynak) { s.stop(); s.disconnect(); } this.motor.cikis.disconnect(); }
    const cikis = c.createGain(); cikis.connect(this.ana); this.motor = { m, cikis, kaynak: [], kat: [] };
    const calan = (buf, hedef) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(hedef); s.start(); this.motor.kaynak.push(s); return { s, g }; };
    if (m.tip === 'benzin') { const lp = this.motor.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.connect(cikis); for (const d of KADEME) if (d < m.kesici * 1.15) this.motor.kat.push({ d, yuk: calan(this.tekSilindir(m, d, 1), lp), bos: calan(this.tekSilindir(m, d, 0), lp) }); }
    else { this.motor.inv = calan(this.elektrik(m, 0), cikis); this.motor.dis = calan(this.elektrik(m, 1), cikis); }
  }
  /** Tek silindir 4 zamanlı: iki turda bir patlama -> egzoz borusu yankısı -> gövde tınısı. */
  tekSilindir(m, devir, yuk) {
    const c = this.ctx, sr = c.sampleRate, P = Math.round(sr * 120 / devir), adet = Math.max(6, Math.round(sr * .9 / P)), L = P * adet, kay = new Float32Array(L), o = new Float32Array(L), S = m.ses; let t = 1234 + devir + yuk; const r = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
    for (let i = 0; i < adet; i++) { // patlama + emme + mekanik tıkırtı
      const g = 1 + (r() - .5) * (yuk ? .16 : .42), kz = Math.floor((r() - .5) * P * (yuk ? .008 : .025)), un = Math.min(P * .30, sr * .0065), ekle = (bas, uz, fn) => { for (let k = 0; k < uz; k++) kay[(i * P + bas + k + L) % L] += fn(k / uz); };
      ekle(kz, un, (x) => g * (yuk ? 1 : .42) * Math.sin(Math.PI * Math.min(1, x * 3.2)) * Math.exp(-x * 4.5) * (1 + (r() - .5) * .9 * S.sertlik)); ekle(kz + un * .8 | 0, un * 1.6, (x) => -g * .30 * Math.sin(Math.PI * x)); if (yuk) ekle(P * .52 | 0, P * .16, (x) => (r() - .5) * .22 * Math.sin(Math.PI * x)); for (const q of [.12, .37, .62, .87]) ekle(P * q | 0, sr * .0012, (x) => (r() - .5) * .30 * (1 - x));
    }
    // Boru: geri dönen basınç dalgası; döngü kusursuz olsun diye üç tur çevrilir
    const D = Math.max(8, Math.round(sr * 2 * S.boru / 480)), hat = new Float32Array(D); let hi = 0, lp = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, dc = 0; const w = 2 * Math.PI * S.govdeHz / sr, w2 = 2 * Math.PI * 760 / sr;
    for (let tur = 0; tur < 3; tur++) for (let i = 0; i < L; i++) { const g = hat[hi]; lp += (g - lp) * .42; const x = kay[i] - lp * .58; hat[hi] = x; hi = (hi + 1) % D; const q = x - g * .4; b1 += (q - b1 - b2 * .5) * w; b2 += b1 * w; a1 += (q - a1 * .35 - a2) * w2; a2 += a1 * w2; dc += (q - dc) * .002; if (tur === 2) o[i] = Math.tanh((q - dc) * .75 + b2 * .55 + a2 * .30); }
    let en = 0; for (const v of o) en = Math.max(en, Math.abs(v)); const b = c.createBuffer(1, L, sr), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = o[i] / en; return b;
  }
  /** Elektrik motoru: kutup ve dişli mertebeleri. 6000 devir için üretilir, hızla çalınır. */
  elektrik(m, disli) {
    const c = this.ctx, sr = c.sampleRate, P = Math.round(sr / 100), L = P * 40, b = c.createBuffer(1, L, sr), d = b.getChannelData(0), k = m.ses.kutup, z = m.ses.disli, ton = disli ? [[z, 1], [z * 2, .35], [z - 1, .25], [z + 1, .25], [z * 3, .10]] : [[k, .8], [k * 2, .30], [k * 6, .5], [k * 6 + 1, .2], [k * 12, .16], [1, .3]]; let en = 0;
    for (let i = 0; i < L; i++) { const f = i / P * Math.PI * 2; let v = 0; ton.forEach(([n, g], q) => { v += Math.sin(f * n + q * 1.7) * g; }); d[i] = v * (1 + .12 * Math.sin(f / 8)); en = Math.max(en, Math.abs(d[i])); } for (let i = 0; i < L; i++) d[i] /= en; return b;
  }
  guncelle(f) {
    if (!this.ctx || !this.motor || this.ctx.state !== 'running') return; const c = this.ctx, T = c.currentTime, ay = (p, v, k = .03) => p.setTargetAtTime(v, T, k), M = this.motor, m = M.m, hz = Math.abs(f.hiz), y = f.dustu ? 0 : f.yuk;
    if (m.tip === 'benzin') {
      const d = Math.max(f.devir, m.rolanti * .9), k = M.kat; let i = 0; while (i < k.length - 1 && k[i + 1].d < d) i++; const u = i < k.length - 1 ? Math.min(1, Math.max(0, Math.log(d / k[i].d) / Math.log(k[i + 1].d / k[i].d))) : 0;
      const yk = Math.min(1, y * 1.15), g = .30 + .34 * yk + .14 * d / m.kesici;
      k.forEach((q, j) => { const a = j === i ? Math.cos(u * 1.571) : j === i + 1 ? Math.sin(u * 1.571) : 0; for (const [s, w] of [[q.yuk, Math.sqrt(yk)], [q.bos, Math.sqrt(1 - yk)]]) { ay(s.s.playbackRate, d / q.d, .02); ay(s.g.gain, a * w * g, .025); } }); ay(M.lp.frequency, 1100 + 4200 * yk + d * .28);
    } else { const o = f.devir / m.kesici, hiz = Math.max(.02, f.devir / 6000); ay(M.inv.s.playbackRate, hiz, .02); ay(M.dis.s.playbackRate, hiz, .02); const v = Math.min(1, f.devir / 500); ay(M.inv.g.gain, v * (.05 + .20 * y) * (1 - o * .45)); ay(M.dis.g.gain, v * (.035 + .10 * y + .05 * o)); }
    ay(this.ruzgar.g.gain, Math.min(.42, (hz / 45) ** 2 * .42), .1); ay(this.ruzgar.b.frequency, 280 + hz * 17, .1);
    const yer = f.N[0] + f.N[1] > 60, top = f.yuzey[1] !== 'asfalt'; ay(this.zemin.g.gain, yer ? Math.min(.35, hz / 28 * (top ? .42 : .16)) : 0, .04); ay(this.zemin.b.frequency, top ? 240 + hz * 6 : 380 + hz * 14, .1);
    const ro = Math.max(f.rho[1], f.rho[0] * .8); ay(this.toz.g.gain, yer && top && (hz > 1 || Math.abs(f.w[1]) > 5) ? Math.min(.22, Math.max(0, ro - .6) * .15 + hz * .002) : 0, .05);
    const cg = yer && !top && (hz > 2 || Math.abs(f.w[1]) > 10) ? Math.min(.24, Math.max(0, ro - 1.1) * .26) : 0; ay(this.cig.g.gain, cg, .04); ay(this.cig2.g.gain, cg * .6, .04); ay(this.cig.b.frequency, 900 + hz * 7 + Math.random() * 30, .05);
    if (f.dustu && hz > 1) { ay(this.toz.g.gain, .25, .02); ay(this.zemin.g.gain, .3, .02); }
  }
  vur(siddet, tip = 'gum') {
    if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, T = c.currentTime, g = c.createGain(), s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.gurultu; const [f, q, u, v] = { gum: [150, 1, .22, .9], tik: [2400, 2, .035, .22], metal: [1900, 7, .4, .7], koni: [700, 2, .12, .5] }[tip];
    b.type = tip === 'gum' ? 'lowpass' : 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(Math.min(1, siddet) * v, T); g.gain.exponentialRampToValueAtTime(.0008, T + u); s.connect(b); b.connect(g); g.connect(this.ana); s.start(T, Math.random()); s.stop(T + u + .02);
  }
  para() { if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, T = c.currentTime; [988, 1319].forEach((h, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(.0001, T + i * .09); g.gain.exponentialRampToValueAtTime(.22, T + i * .09 + .01); g.gain.exponentialRampToValueAtTime(.0005, T + i * .09 + .32); o.connect(g); g.connect(this.ana); o.start(T + i * .09); o.stop(T + i * .09 + .35); }); }
  korna(ac) { if (!this.ctx) return; if (ac && !this.kr) { const c = this.ctx, g = c.createGain(); g.gain.value = .10; g.connect(this.ana); this.kr = [g, ...[415, 520].map(f => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(); return o; })]; } else if (!ac && this.kr) { this.kr[1].stop(); this.kr[2].stop(); this.kr[0].disconnect(); this.kr = null; } }
}

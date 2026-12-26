import { MOTORLAR, motorHazirla } from '../src/motorlar.js';
import { Fizik, ADIM } from '../src/fizik.js';
let hata = 0;
const bak = (ad, d, a, b, br = '') => { const ok = d >= a && d <= b; if (!ok) hata++; console.log(`${ok ? 'ok  ' : 'HATA'} ${ad}: ${Number(d).toFixed(2)}${br}  [${a}..${b}]`); };
const duz = (y = 'asfalt') => ({ yukseklik: () => 0, yuzey: () => y });
const kur = (id, d = duz()) => new Fizik(motorHazirla(MOTORLAR.find(m => m.id === id)), d);
const sur = (f, sn, g = {}, her) => { Object.assign(f.girdi, { gaz: 0, onFren: 0, arkaFren: 0, yon: 0, govde: 0 }, g); for (let i = 0; i < sn * 120; i++) { f.adim(); if (her && her(f, i / 120) === false) return i / 120; if (!Number.isFinite(f.x + f.y + f.egim + f.yon + f.w[1])) throw Error('NaN ' + i); } return sn; };
const B = { cg125: { son: [98, 112], h60: [5, 11] }, varg: { son: [112, 126], h60: [1.6, 3.2] } };
for (const m of MOTORLAR) {
  console.log('== ' + m.ad); const b = B[m.id] || { son: [m.hiz * .93, m.hiz * 1.05], h60: [1.2, 12] };
  let f = kur(m.id); sur(f, 2); bak('dururken ön çökme %', f.c[0] / f.m.stroke[0] * 100, 22, 42); bak('durağan hız', Math.abs(f.hiz), 0, .02);
  f = kur(m.id); bak('0-60', sur(f, 20, { gaz: 1 }, f => f.hiz < 60 / 3.6), ...b.h60, ' sn');
  sur(f, 70, { gaz: 1 }); bak('son hız', f.hiz * 3.6, ...b.son, ' km/sa'); bak('düşmedi', f.dustu, 0, 0);
  f.vx = 0; f.koy(0, 0, 0); sur(f, 30, { gaz: 1 }, f => f.hiz < 80 / 3.6); let x = f.z; sur(f, 12, { onFren: 1, arkaFren: 1 }, f => f.hiz > .3); bak('80-0 fren', f.z - x, 24, 48, ' m'); bak('frende düşmedi', f.dustu, 0, 0);
  for (const y of ['asfalt', 'toprak', 'cim']) {
    f = kur(m.id, duz(y)); sur(f, 15, { gaz: 1 }, f => f.hiz < 50 / 3.6);
    let enB = 0, enY = 0; sur(f, 6, { gaz: .35, yon: 1 }, f => { enB = Math.max(enB, Math.abs(Math.atan2(f.yanHiz, f.hiz))); enY = Math.max(enY, Math.abs(f.yatis)); });
    bak(y + ' tam viraj düşme', f.dustu, 0, 0); bak(y + ' yatış', enY * 57.3, f.m.dort ? 0 : 15, f.m.dort ? 15 : 56, '°'); bak(y + ' kayma', enB * 57.3, 0, 45, '°'); bak(y + ' sağa dönüş', -f.yonHiz * 57.3, 5, 140, '°/sn');
    console.log('     hız', (f.hiz * 3.6).toFixed(1), 'gidon°', (f.direksiyon * 57.3).toFixed(1), 'yanal g', (f.ivmeYan / 9.81).toFixed(2));
    f = kur(m.id, duz(y)); sur(f, 5, { gaz: 1 }); sur(f, 4, { gaz: 1, yon: .6 }); bak(y + ' tam gaz viraj', f.dustu, 0, 0);
    console.log('     kayma°', (Math.atan2(f.yanHiz, f.hiz) * 57.3).toFixed(1), 'rho', f.rho.map(a => a.toFixed(2)).join());
    // slalom
    f.koy(0, 0, 0); sur(f, 5, { gaz: .7 }); for (let i = 0; i < 8; i++) sur(f, .8, { gaz: .3, yon: i % 2 ? 1 : -1 }); bak(y + ' slalom', f.dustu, 0, 0);
  }
  f = kur(m.id); let en = 0; sur(f, 1.2, { gaz: 1, govde: -1 }); sur(f, 3, { gaz: 1, govde: -1 }, f => { en = Math.max(en, f.egim); }); bak('ön kaldırma °', en * 57.3, 12, 62); { const k = kur(m.id); let u = 0; sur(k, 25, { gaz: 1, govde: -1 }, q => { u = Math.max(u, q.kaldirma); }); bak('en uzun kaldırma', u, 1.5, 25, ' sn'); bak('uzun kaldırmada düşme', k.dustu, 0, 0); } bak('kaldırırken düşme', f.dustu, 0, 0);
  // Rampa
  const r = { yukseklik: (x, z) => z > 40 && z < 48 ? 2.2 * ((z - 40) / 8) ** 1.5 : 0, yuzey: () => 'toprak' };
  f = kur(m.id, r); let uc = 0; let en2 = 0; sur(f, 9, { gaz: .9 }, f => { if (f.z > 47) f.girdi.gaz = 0; if (f.z > 49 && f.z < 57) f.girdi.gaz = 0; en2 = Math.max(en2, f.y); uc = Math.max(uc, f.havada); return f.z < 110; });
  bak('rampa düşme', f.dustu, 0, 0); bak('rampa havada', uc, .4, 2.5, ' sn'); console.log('     en yüksek', en2.toFixed(1), 'düştü', f.dustu, 'hız', (f.hiz * 3.6).toFixed(0), f.olaylar.filter(o => o.tur != 'vites').map(o => JSON.stringify(o)).slice(0, 4).join());
  // Yardımsız
  f = kur(m.id); f.yardim = 0; sur(f, 4, { gaz: 1 }); console.log('     yardımsız tam gaz düşme:', f.olaylar.find(o => o.tur == 'dusme')?.neden || 'yok');
}
process.exitCode = hata ? 1 : 0; console.log(hata ? hata + ' HATA' : 'hepsi tamam');

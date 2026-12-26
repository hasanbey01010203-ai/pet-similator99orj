// Basit bir pilot bütün parkuru dolaşır: pist geçilebilir mi, saçma düşme var mı?
import { MOTORLAR, motorHazirla } from '../src/motorlar.js';
import { Fizik } from '../src/fizik.js';
import { Arazi } from '../src/arazi.js';
const t0 = Date.now(), A = new Arazi(); console.log('arazi', Date.now() - t0, 'ms', 'yol', A.yol.boy.toFixed(0), 'm, pist', A.pist.boy.toFixed(0), 'm');
let hata = 0;
for (const satir of MOTORLAR) for (const [ad, e, bas, enV, yanal] of [['yol', A.yol, A.basla, 30, 5], ['pist', A.pist, A.baslaPist, satir.id === 'cg125' ? 9 : 12.5, 3.6]]) {
  const bakis = ad === 'yol' ? .95 : .55, f = new Fizik(motorHazirla(satir), A); f.koy(bas.x, bas.z, bas.yon); const dus = []; let yol = 0, son = null, sapma = 0, t = 0; const bs = performance.now();
  for (; t < 300 && yol < e.boy; t += 1 / 120) {
    let en = 1e9, k = 0; for (let i = 0; i < e.length; i += son === null ? 1 : 1) { const u = (e[i].x - f.x) ** 2 + (e[i].z - f.z) ** 2; const uz = son === null ? 0 : Math.min((i - son + e.length) % e.length, (son - i + e.length) % e.length) * e.adim; if (u < en && uz < 25) { en = u; k = i; } }
    if (son !== null) { let d = k - son; if (d < -e.length / 2) d += e.length; if (d > e.length / 2) d -= e.length; yol += d * e.adim; } son = k; sapma = Math.max(sapma, Math.sqrt(en));
    const v = Math.max(f.hiz, 1), h = e[(k + Math.round((3 + v * bakis) / e.adim)) % e.length]; const ac = Math.atan2(h.x - f.x, h.z - f.z) - f.yon, a = Math.atan2(Math.sin(ac), Math.cos(ac));
    let hed = enV; for (let q = 0; q < 6 + v * 1.6; q += 2) { const p = e[(k + Math.round(q / e.adim)) % e.length]; hed = Math.min(hed, Math.sqrt(yanal / Math.max(Math.abs(p.k), .005) + 2 * 3 * q)); }
    const kap = 2 * Math.sin(a) / (3 + v * bakis), enK = Math.min(Math.tan(.75) / f.m.dingil * .62, 7 / (v * v));
    f.girdi.yon = Math.max(-1, Math.min(1, -kap / enK)); f.girdi.gaz = Math.max(0, Math.min(1, (hed - v) * .4)); f.girdi.onFren = f.girdi.arkaFren = Math.max(0, Math.min(.8, (v - hed - .5) * .25));
    f.adim(); for (const o of f.olaylar) if (o.tur === 'dusme') dus.push(`${o.neden}@${f.x.toFixed(0)},${f.z.toFixed(0)} ${(o.hiz * 3.6).toFixed(0)}km/sa`); f.olaylar.length = 0; if (f.dustu > 2) f.kaldir();
    if (!Number.isFinite(f.x)) throw Error('NaN');
  }
  const ok = yol >= e.boy && dus.length === 0; if (!ok) hata++;
  console.log(`${ok ? 'ok  ' : 'HATA'} ${satir.ad} ${ad}: tur ${t.toFixed(1)} sn, en çok sapma ${sapma.toFixed(1)} m, düşme ${dus.length} ${dus.slice(0, 5).join(' | ')} (${((performance.now() - bs) / t / 120 * 1000).toFixed(0)} µs/adım)`);
}
process.exitCode = hata ? 1 : 0;

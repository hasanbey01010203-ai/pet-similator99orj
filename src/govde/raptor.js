// Yamaha Raptor 700R gövde tarifi: dört balon lastik, sivri burun, geniş çamurluklar,
// çift far, ön salıncaklar, yüksek sağ egzoz.
import { Yapi, loft, panel, izgara, boru, cubuk, kutu, torna, tornaAra, yay, yaziTuvali } from './yapi.js';

function balon(y, ad, r, w, jr, xs) {
  for (const x of xs) {
    const h = r - jr + .01, rc = r - h / 2, s0 = Math.sign(x) || 1;
    y.ekle(ad, izgara(40, 16, (u, v) => { const a = u * 6.28319, t = v * 6.28319, c = Math.cos(t), s = Math.sin(t), R = rc + Math.sign(c) * Math.abs(c) ** .62 * h / 2; return [x + Math.sign(s) * Math.abs(s) ** .6 * w, Math.sin(a) * R, Math.cos(a) * R]; }, { kapali: true }), 'lastik');
    const n = 22; for (let i = 0; i < n; i++) for (const k of i % 2 ? [-.36, .36] : [-.80, 0, .80]) y.ekle(ad, kutu([w * .56, .022, .034], [x + k * w * .92, r - .002 - k * k * .016, 0], [0, Math.sign(k) * 24, -k * 20], .25).rotateX(i / n * 6.28319), 'lastik');
    y.ekle(ad, torna([[-w * .82, jr + .012], [-w * .8, jr - .006], [-w * .2, jr - .022], [w * .3, jr - .022], [w * .8, jr - .006], [w * .82, jr + .012]], [x, 0, 0], 32), 'alu');
    y.ekle(ad, torna([[s0 * w * .20, jr - .02], [s0 * w * .30, .075], [s0 * w * .52, .05], [s0 * w * .56, .001]], [x, 0, 0], 28), 'alu');
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .4; y.ekle(ad, cubuk([x + s0 * w * .25, Math.sin(a) * .062, Math.cos(a) * .062], [x + s0 * w * .62, Math.sin(a) * .062, Math.cos(a) * .062], .010, .010, 6), 'krom'); y.ekle(ad, cubuk([x + s0 * w * .245, Math.sin(a + .78) * .092, Math.cos(a + .78) * .092], [x + s0 * w * .315, Math.sin(a + .78) * .092, Math.cos(a + .78) * .092], .016, .016, 10), 'siyah'); }
  }
}

export function raptor(m) {
  const y = new Yapi(), L = m.dingil, rF = m.onR, rR = m.arkaR, mavi = [m.renk, .32, 0], beyaz = ['#e6e8ea', .4, 0], sasi = 'siyahMetal', IO = .47, IA = .435;
  balon(y, 'on', rF, .088, .135, [0]); balon(y, 'arka', rR, .125, .120, [-IA, IA]);
  y.ekle('arka', cubuk([-IA, 0, 0], [IA, 0, 0], .021), 'celik'); y.ekle('arka', torna([[-.004, .03], [-.004, .115], [.004, .115], [.004, .03]], [.07, 0, 0], 36), 'celik'); y.ekle('arka', torna([[-.003, .03], [-.003, .10], [.003, .10], [.003, .03]], [-.10, 0, 0], 36), 'celik');
  // Şasi boruları, ön tampon, basamaklar
  y.ekle('sasi', boru([[.10, .30, 1.36], [.115, .235, 1.10], [.12, .225, .70], [.12, .29, .42]], .017), sasi, { ayna: true });
  y.ekle('sasi', boru([[.10, .31, 1.36], [.11, .56, 1.20], [.09, .74, .98], [.10, .70, .55], [.11, .66, .10]], .016), sasi, { ayna: true });
  y.ekle('sasi', boru([[.11, .28, .42], [.11, .50, .36], [.10, .68, .28]], .015), sasi, { ayna: true });
  y.ekle('sasi', boru([[.11, .33, 1.37], [.12, .40, 1.56], [.11, .57, 1.60], [.09, .63, 1.50]], .015), 'aluMat', { ayna: true });
  y.ekle('sasi', cubuk([-.12, .41, 1.565], [.12, .41, 1.565], .013), 'aluMat'); y.ekle('sasi', cubuk([-.11, .565, 1.60], [.11, .565, 1.60], .013), 'aluMat');
  y.ekle('sasi', boru([[.12, .29, .92], [.40, .28, .88], [.42, .27, .50], [.12, .29, .46]], .014), 'aluMat', { ayna: true });
  y.ekle('sasi', izgara(6, 6, (u, v) => [.13 + u * .27, .275, .50 + v * .37]), 'plastik', { ayna: true });
  y.ekle('sasi', kutu([.13, .02, .055], [.255, .30, .70]), 'celik', { ayna: true });
  y.ekle('sasi', panel([[0, .27, 1.38], [0, .215, 1.05], [0, .215, .5]], [[.115, .29, 1.36], [.12, .225, 1.05], [.12, .235, .5]]), 'alu', { ayna: true });
  // Motor: su soğutmalı tek silindir
  y.ekle('sasi', loft([{ p: [0, .36, .46], w: .09, h: .07, e: 3 }, { p: [0, .37, .58], w: .125, h: .11, e: 3.4 }, { p: [0, .36, .76], w: .125, h: .115, e: 3.4 }, { p: [0, .35, .90], w: .09, h: .07, e: 3 }], { n: 24 }), 'aluMat');
  y.ekle('sasi', torna([[0, .092], [.028, .088], [.038, .06], [.038, .001]], [.115, .36, .74]), 'alu'); y.ekle('sasi', torna([[0, .10], [-.028, .096], [-.038, .066], [-.038, .001]], [-.115, .37, .68]), 'alu');
  for (let i = 0; i < 6; i++) y.ekle('sasi', kutu([.15, .014, .16], [0, .47 + i * .026, .74 + i * .005], [10, 0, 0], .3), 'dokum'); y.ekle('sasi', kutu([.16, .07, .17], [0, .645, .775], [10, 0, 0], .3), 'siyahMetal');
  y.ekle('sasi', kutu([.30, .24, .045], [0, .46, 1.13], [-12, 0, 0], .15), 'siyahMetal'); for (let i = 0; i < 9; i++) y.ekle('sasi', kutu([.28, .005, .05], [0, .37 + i * .023, 1.14 - i * .004], [-12, 0, 0]), 'aluMat');
  // Egzoz: sağ üst arka
  y.ekle('egzoz', boru([[-.05, .62, .85], [-.12, .60, .92], [-.17, .55, .80], [-.16, .56, .45], [-.17, .60, .20]], .021, { k: 12 }), 'celik');
  y.ekle('egzoz', tornaAra([-.17, .60, .22], [-.19, .67, -.28], [[0, .022], [.12, .056], [.85, .060], [.93, .048], [1, .026], [1, .016], [.96, .001]], 26), 'alu'); y.ekle('egzoz', tornaAra([-.172, .606, .17], [-.176, .618, .08], [[0, .0585], [1, .0598]], 26), 'siyahMetal');
  // Burun, depo, sele
  y.ekle('sasi', loft([{ p: [0, .640, 1.575], w: .055, ht: .025, hb: .030, e: 2.6 }, { p: [0, .690, 1.46], w: .115, ht: .055, hb: .065, e: 2.8 }, { p: [0, .765, 1.27], w: .130, ht: .060, hb: .085, e: 3 }, { p: [0, .830, 1.06], w: .105, ht: .055, hb: .09, e: 2.8 }, { p: [0, .850, .90], w: .115, ht: .045, hb: .10, e: 2.8 }, { p: [0, .815, .74], w: .105, ht: .035, hb: .09, e: 2.8 }], { n: 26 }), mavi);
  y.ekle('sasi', loft([{ p: [0, .848, .83], w: .06, ht: .012, hb: .03, e: 2.8 }, { p: [0, .820, .70], w: .095, ht: .030, hb: .05, e: 3 }, { p: [0, .785, .45], w: .125, ht: .035, hb: .05, e: 3.2 }, { p: [0, .795, .20], w: .140, ht: .040, hb: .05, e: 3.2 }, { p: [0, .825, .02], w: .120, ht: .025, hb: .04, e: 3 }], { n: 26 }), 'koltuk');
  y.ekle('sasi', torna([[0, .001], [0, .035], [.022, .033], [.022, .001]], [0, 0, 0], 18).rotateZ(Math.PI / 2).translate(0, .885, .93), 'siyah');
  // Çamurluklar
  const camur = (z0, z1, x0, x1, tepe, arka) => izgara(18, 10, (u, v) => { const z = z0 + (z1 - z0) * u, s = Math.sin(u * Math.PI), q = v; return [x0 + (x1 - x0 * 1) * q * (.72 + .28 * s), tepe - .10 * (1 - s) * q - .035 * q * q - .05 * (1 - s) + arka * u, z]; });
  y.ekle('sasi', camur(1.60, .96, .09, .50, .735, .035), mavi, { ayna: true }); y.ekle('sasi', camur(.34, -.36, .11, .50, .755, .035), mavi, { ayna: true });
  y.ekle('sasi', izgara(6, 8, (u, v) => [(v * 2 - 1) * .13, .805 + .01 * u, .06 - u * .40]), mavi);
  y.cikartma('sasi', camur(.34, -.36, .11, .50, .757, .035), yaziTuvali(512, 384, (g, w, h) => { g.fillStyle = '#eceef0'; g.beginPath(); g.moveTo(w * .1, h); g.lineTo(w * .5, h); g.lineTo(w * .95, h * .3); g.lineTo(w * .7, h * .3); g.fill(); g.fillStyle = '#15161a'; g.font = 'italic 900 74px Arial, sans-serif'; g.fillText('700R', w * .28, h * .30); }), { ayna: true });
  y.ekle('sasi', panel([[.112, .845, 1.02], [.128, .815, .86], [.120, .770, .62]], [[.125, .62, 1.06], [.150, .59, .88], [.125, .68, .62]], { sis: .015 }), beyaz, { ayna: true });
  y.cikartma('sasi', panel([[.127, .80, 1.02], [.145, .785, .86], [.133, .755, .68]], [[.132, .66, 1.03], [.155, .64, .88], [.136, .69, .68]], { sis: .008, pay: .008 }), yaziTuvali(512, 220, (g) => { g.fillStyle = m.renk; g.font = 'italic 900 104px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RAPTOR', 256, 110, 470); }), { ayna: true });
  for (const s of [-1, 1]) { y.ekle('sasi', tornaAra([s * .185, .665, 1.46], [s * .195, .650, 1.585], [[0, .03], [.4, .062], [.9, .070], [1, .066]], 22), 'siyah'); y.ekle('sasi', tornaAra([s * .195, .651, 1.575], [s * .1965, .648, 1.60], [[0, .064], [.6, .05], [1, .001]], 22), 'far'); }
  y.ekle('sasi', kutu([.14, .045, .03], [0, .765, -.36], [0, 0, 0], .3), 'kirmiziCam'); y.ekle('sasi', boru([[.10, .69, -.10], [.11, .72, -.36], [.07, .73, -.44], [0, .73, -.45]], .013), 'aluMat', { ayna: true });
  // Arka salıncak, amortisör
  y.ekle('salincak', loft([{ p: [.09, .325, .47], w: .02, h: .035, e: 3.5 }, { p: [.075, .30, .25], w: .02, h: .04, e: 3.5 }, { p: [.05, rR, .03], w: .03, h: .045, e: 3 }], { n: 14 }), 'alu', { ayna: true }); y.ekle('salincak', torna([[-.09, .001], [-.09, .05], [.09, .05], [.09, .001]], [0, rR, 0], 20), 'alu'); y.ekle('salincak', boru([[.07, .40, .56], [.07, rR + .11, 0]], .007), ['#b08a3c', .4, .9]);
  y.amort = { ust: [0, .66, .36], alt: [0, .33, .24] }; y.ekle('amort', yay([0, .64, .353], [0, .40, .265], .036, .007, 6), mavi); y.ekle('amort', cubuk([0, .33, .24], [0, .66, .36], .016), 'celik');
  // Ön salıncak kolu + amortisör (sol; sağ taraf aynalanır). Merkez: kolun iç mafsalı
  const kx = .11, ky = .30; const k = (g) => g.translate(-kx, -ky, -L);
  y.ekle('kol', k(boru([[kx, .285, L + .10], [.26, .255, L + .05], [IO - .09, .225, L]], .013)), 'aluMat'); y.ekle('kol', k(boru([[kx, .285, L - .12], [.26, .255, L - .06], [IO - .09, .225, L]], .013)), 'aluMat'); y.ekle('kol', k(boru([[kx, .41, L + .07], [IO - .10, .345, L]], .011)), 'aluMat'); y.ekle('kol', k(boru([[kx, .41, L - .10], [IO - .10, .345, L]], .011)), 'aluMat');
  y.ekle('kol', k(kutu([.05, .15, .06], [IO - .085, .285, L], [0, 0, 0], .3)), 'dokum'); y.ekle('kol', k(cubuk([IO - .10, .285, L], [IO, .28, L], .022)), 'celik');
  y.ekle('kol', k(cubuk([.31, .26, L + .01], [.14, .655, L - .03], .013)), 'celik'); y.ekle('kol', k(yay([.285, .32, L], [.155, .625, L - .025], .030, .0065, 7)), mavi);
  // Gidon
  y.ekle('gidon', cubuk([0, .55, 1.17], [0, .945, .945], .019), sasi); y.ekle('gidon', kutu([.08, .055, .05], [0, .955, .94], [-30, 0, 0], .3), 'alu');
  y.ekle('gidon', boru([[0, .98, .935], [.07, .982, .930], [.15, 1.035, .895], [.24, 1.045, .865], [.385, 1.035, .795]], .0135), sasi, { ayna: true }); y.ekle('gidon', kutu([.19, .045, .055], [0, 1.02, .915], [-20, 0, 0], .4), mavi);
  y.ekle('gidon', cubuk([.285, 1.045, .843], [.395, 1.034, .790], .0175), 'siyah', { ayna: true }); y.ekle('gidon', boru([[.25, 1.04, .885], [.30, 1.03, .895], [.39, 1.015, .845]], .0055), 'alu', { ayna: true }); y.ekle('gidon', kutu([.05, .045, .045], [.245, 1.045, .865], [0, 24, 0], .3), 'siyahMetal', { ayna: true });

  y.dort = { on: IO, kol: [kx, ky, L] };
  y.olcu = { direksiyon: [0, .80, 1.03], pivot: [0, .325, .47], elcik: [.342, 1.045, .820], ayaklik: [.255, .312, .70], oturma: [0, .825, .33], ayakta: [0, 1.02, .36], govdeAci: 16, kask: 'mx', jant: [.135, .120], jantX: [[.074], [IA + .105, -IA - .105]], led: [0, .745, 1.50, 'sasi'], canta: [0, .90, -.16], bayrak: [.40, .74, -.28], cicek: [.137, .81, .80, .11] };
  return y;
}

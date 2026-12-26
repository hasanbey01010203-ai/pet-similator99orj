// Stark VARG MX gövde tarifi: karbon batarya kasası, ince kırmızı-beyaz plastikler, düz sele,
// ters çatal, telefon ekranlı gidon, egzozsuz sade alt takım.
import { Yapi, loft, panel, sac, boru, cubuk, kutu, torna, tornaAra, yay, telliTeker, yaziTuvali, diskEkle } from './yapi.js';

export function varg(m) {
  const y = new Yapi(), L = m.dingil, rF = m.onR, rR = m.arkaR;
  const kir = [m.renk, .48, 0], beyaz = ['#e4e6e8', .48, 0], koyu = ['#22242a', .5, .1], karbon = ['#202227', .34, .35];
  const tan = Math.tan(m.catalAcisi * Math.PI / 180), eks = (h) => L - .030 - (h - rF) * tan, cz = (h) => eks(h) + .034;

  telliTeker(y, 'on', { r: rF, en: .044, jr: .268, jen: .024, jant: 'siyahMetal', gobek: 'siyahMetal', gr: .030, gen: .048, disli: true, tel: 36 });
  telliTeker(y, 'arka', { r: rR, en: .056, jr: .243, jen: .030, jant: 'siyahMetal', gobek: 'siyahMetal', gr: .036, gen: .052, disli: true, tel: 36, zincirDisli: { r: .104, x: .066, mat: 'siyahMetal' } });
  diskEkle(y, 'on', .130, .062, .032); diskEkle(y, 'arka', .110, -.066, .036);

  // --- Çelik iskelet ---
  const sasi = 'siyahMetal';
  y.ekle('sasi', cubuk([0, .895, eks(.895)], [0, 1.045, eks(1.045)], .031), sasi);
  y.ekle('sasi', boru([[.02, 1.00, eks(1.0) - .01], [.075, .975, 1.00], [.092, .92, .78], [.090, .80, .605], [.085, .62, .555], [.082, .42, .555]], .017), sasi, { ayna: true });
  y.ekle('sasi', boru([[.02, .90, eks(.90) - .01], [.060, .78, 1.10], [.078, .52, 1.045], [.075, .375, .96], [.075, .335, .78], [.080, .36, .58]], .015), sasi, { ayna: true });
  y.ekle('sasi', panel([[.0, .345, .99], [.0, .305, .80], [.0, .33, .58]], [[.10, .375, .985], [.105, .335, .80], [.095, .36, .58]]), karbon, { ayna: true });
  // arka karbon alt iskelet
  y.ekle('sasi', boru([[.075, .90, .62], [.070, .905, .35], [.058, .925, .02]], .012), karbon, { ayna: true });
  y.ekle('sasi', boru([[.080, .64, .56], [.074, .76, .32], [.058, .90, .04]], .011), karbon, { ayna: true });

  // --- Batarya kasası: petek dokulu, kaburgalı ---
  const bat = (h) => .845 + (h - .42) * .28;
  y.ekle('sasi', loft([
    { p: [0, .400, bat(.42) - .01], w: .086, ht: .150, hb: .140, a: 90, e: 5 },
    { p: [0, .445, bat(.45) - .02], w: .106, ht: .185, hb: .215, a: 90, e: 5.5 },
    { p: [0, .66, bat(.66) - .02], w: .112, ht: .185, hb: .235, a: 90, e: 5.5 },
    { p: [0, .84, bat(.80) - .02], w: .106, ht: .150, hb: .235, a: 90, e: 5 },
    { p: [0, .925, bat(.86)], w: .080, ht: .105, hb: .200, a: 90, e: 4 },
  ], { n: 32, ara: 5 }), karbon);
  for (let i = 0; i < 10; i++) { const h = .47 + i * .036; y.ekle('sasi', kutu([.2235 - Math.abs(i - 5) * .0012, .010, .33], [0, h, bat(h) - .040], [-3, 0, 0], .4), ['#33363d', .4, .5]); }
  for (const q of [-.10, 0, .10]) y.ekle('sasi', kutu([.226, .33, .012], [0, .635, bat(.635) - .04 + q], [14, 0, 0], .4), ['#33363d', .4, .5]);
  y.cikartma('sasi', panel([[.1155, .545, .98], [.1155, .545, .76]], [[.1155, .465, .965], [.1155, .465, .745]], { sis: .001 }),
    yaziTuvali(256, 96, (g) => { g.fillStyle = '#d6d9de'; g.font = '800 46px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7.2 kWh', 128, 48); }), { ayna: true });

  // --- Elektrik motoru + karter ---
  const mz = .665, my = .425;
  y.ekle('sasi', torna([[-.102, .001], [-.102, .062], [-.094, .082], [-.078, .092], [.078, .092], [.094, .082], [.102, .062], [.102, .001]], [0, my, mz], 36), 'aluMat');
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; y.ekle('sasi', kutu([.15, .010, .005], [0, my + Math.sin(a) * .094, mz + Math.cos(a) * .094], [-a * 57.3 + 0, 0, 0]), 'dokum'); }
  y.ekle('sasi', torna([[0, .070], [.010, .068], [.013, .055], [.013, .001]], [.100, my, mz], 30), 'siyahMetal');
  y.ekle('sasi', torna([[0, .070], [-.010, .068], [-.013, .055], [-.013, .001]], [-.100, my, mz], 30), 'siyahMetal');
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; y.ekle('sasi', torna([[-.110, .001], [-.110, .005], [.110, .005], [.110, .001]], [0, my + Math.sin(a) * .061, mz + Math.cos(a) * .061], 6), 'altin'); }
  y.ekle('sasi', kutu([.15, .11, .12], [0, my - .005, .575], [0, 0, 0], .3), 'dokum');
  y.ekle('sasi', torna([[0, .030], [.012, .030], [.012, .001]], [.060, my - .012, .575], 16), 'celik');
  y.ekle('sasi', boru([[.05, my + .085, mz + .03], [.095, .56, .72], [.09, .66, .74]], .009), ['#e06a12', .5, 0]);

  // Bataryanın arkasındaki iç kapak ve çamurluk içi
  y.ekle('sasi', loft([
    { p: [0, .905, .60], w: .072, ht: .02, hb: .12, e: 4 }, { p: [0, .890, .45], w: .078, ht: .03, hb: .24, e: 4 },
    { p: [0, .900, .30], w: .074, ht: .03, hb: .15, e: 4 }, { p: [0, .925, .10], w: .066, ht: .02, hb: .055, e: 4 }], { n: 20 }), 'plastik');
  // --- Sele: öne kadar düz ---
  y.ekle('sasi', loft([
    { p: [0, 1.000, 1.030], w: .034, ht: .012, hb: .020, e: 2.6 },
    { p: [0, .992, .960], w: .058, ht: .026, hb: .034, e: 2.8 },
    { p: [0, .972, .800], w: .070, ht: .030, hb: .040, e: 3 },
    { p: [0, .950, .600], w: .080, ht: .030, hb: .040, e: 3.2 },
    { p: [0, .946, .400], w: .090, ht: .030, hb: .040, e: 3.4 },
    { p: [0, .955, .180], w: .086, ht: .030, hb: .034, e: 3.2 },
    { p: [0, .968, .040], w: .060, ht: .018, hb: .022, e: 2.8 },
  ], { n: 26 }), 'koltuk');
  for (let i = 0; i < 6; i++) y.ekle('sasi', kutu([.112, .006, .010], [0, [.9785, .9755, .974, .9755, .9785, .983][i], .62 - i * .085], [0, 0, 0], .45), ['#8f1217', .8, 0]);

  // --- Yan plastikler ---
  const sU = [[.070, .985, 1.120], [.135, .985, 1.000], [.128, .945, .820], [.092, .900, .640]];
  const sA = [[.115, .800, 1.130], [.150, .690, 1.010], [.118, .760, .800], [.090, .850, .640]];
  y.ekle('sasi', panel(sU, sA, { n: 22, m: 10, sis: .012 }), kir, { ayna: true });
  y.ekle('sasi', panel([[.074, .982, 1.118], [.112, .800, 1.128]], [[.060, .960, 1.05], [.085, .800, 1.06]]), koyu, { ayna: true });
  y.cikartma('sasi', panel(sU, sA, { n: 22, m: 10, sis: .012, pay: .0015 }), yaziTuvali(1024, 512, (g, w, h) => {
    g.fillStyle = '#f3f4f6'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * .30, h); g.lineTo(w * .60, h * .52); g.lineTo(w, h * .62); g.lineTo(w, h * .50); g.lineTo(w * .56, h * .36); g.lineTo(0, h * .80); g.fill();
    g.fillStyle = '#15161a'; g.beginPath(); g.moveTo(w * .30, h); g.lineTo(w * .40, h); g.lineTo(w * .64, h * .60); g.lineTo(w * .60, h * .52); g.fill();
    g.save(); g.translate(w * .36, h * .30); g.rotate(.10); g.fillStyle = '#fff'; g.font = 'italic 900 128px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STARK', 0, 0, 440); g.restore();
  }), { ayna: true });
  // yan numara panelleri
  const nU = [[.088, .915, .560], [.112, .925, .380], [.098, .945, .120], [.070, .962, -.020]], nA = [[.088, .790, .520], [.122, .705, .370], [.112, .790, .130], [.076, .900, -.030]];
  y.ekle('sasi', panel(nU, nA, { n: 20, m: 8, sis: .010 }), beyaz, { ayna: true });
  y.cikartma('sasi', panel(nU, nA, { n: 20, m: 8, sis: .010, pay: .0015 }), yaziTuvali(512, 320, (g, w, h) => {
    g.fillStyle = m.renk; g.beginPath(); g.moveTo(w * .66, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * .82, h); g.fill();
    g.fillStyle = '#15161a'; g.font = 'italic 900 88px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VARG', w * .37, h * .44, 250);
  }), { ayna: true });
  // arka çamurluk
  y.ekle('sasi', sac([[.930, .10], [.952, -.02], [.985, -.18], [1.012, -.36], [1.005, -.47]], (u) => .092 - .034 * u - .02 * Math.max(0, u - .85) * 6, (u) => .040 - .016 * u, { us: 2.6 }), kir);
  y.ekle('sasi', kutu([.10, .012, .20], [0, .925, -.02], [6, 0, 0]), koyu);

  // --- Salıncak, zincir, amortisör ---
  y.ekle('salincak', loft([
    { p: [.082, .405, .545], w: .020, ht: .050, hb: .046, e: 4 }, { p: [.092, .395, .38], w: .019, ht: .050, hb: .042, e: 4 },
    { p: [.096, .365, .16], w: .016, ht: .038, hb: .034, e: 4 }, { p: [.094, rR, -.045], w: .014, ht: .030, hb: .030, e: 4 },
  ], { n: 18 }), 'alu', { ayna: true });
  y.ekle('salincak', kutu([.17, .055, .06], [0, .402, .44], [0, 0, 0], .3), 'alu');
  y.ekle('salincak', cubuk([-.112, rR, 0], [.112, rR, 0], .012), 'celik');
  y.ekle('salincak', kutu([.012, .030, .060], [.110, rR, -.005]), kir, { ayna: true });
  const zx = .066;
  y.ekle('salincak', boru([[zx, my + .018, .575], [zx, rR + .104, .0]], .007, { k: 6 }), ['#b08a3c', .4, .9]);
  y.ekle('salincak', boru([[zx, my - .042, .575], [zx, .33, .30], [zx, rR - .104, .0]], .007, { k: 6 }), ['#b08a3c', .4, .9]);
  y.ekle('salincak', kutu([.035, .055, .10], [zx, .285, .115], [6, 0, 0], .3), 'plastik');
  y.ekle('salincak', kutu([.032, .060, .075], [-.066, rR + .070, .085], [35, 0, 0], .3), 'siyahMetal');
  y.amort = { ust: [0, .80, .50], alt: [0, .42, .40] };
  y.ekle('amort', yay([0, .775, .493], [0, .50, .421], .031, .0062, 7), kir);
  y.ekle('amort', cubuk([0, .42, .40], [0, .80, .50], .014), 'celik');
  y.ekle('amort', cubuk([0, .70, .473], [0, .81, .503], .024), 'siyahMetal');
  y.ekle('amort', cubuk([-.045, .70, .44], [-.045, .82, .46], .021), 'altin');

  // --- Ayaklıklar (fren gidonda; sağda ayak freni) ---
  y.ekle('sasi', cubuk([.085, .405, .52], [.125, .400, .52], .012), 'celik', { ayna: true });
  y.ekle('sasi', kutu([.100, .012, .052], [.180, .404, .52], [0, 0, 4]), 'celik', { ayna: true });
  for (let i = 0; i < 5; i++) for (const z of [-.02, .02]) y.ekle('sasi', kutu([.006, .012, .010], [.140 + i * .02, .413, .52 + z]), 'celik', { ayna: true });
  y.ekle('sasi', boru([[-.10, .385, .535], [-.13, .365, .60], [-.128, .395, .70]], .007), 'alu');
  y.ekle('sasi', kutu([.035, .010, .03], [-.135, .402, .705]), 'alu');

  // --- Ön takım: kayan kısım (ters çatalın ince alt borusu) ---
  y.ekle('catal', cubuk([.098, rF + .02, cz(rF + .02)], [.098, .76, cz(.76)], .0235), 'krom', { ayna: true });
  y.ekle('catal', kutu([.045, .105, .060], [.098, rF + .012, L - .008], [-26, 0, 0], .3), 'alu', { ayna: true });
  y.ekle('catal', cubuk([-.115, rF, L], [.115, rF, L], .011), 'celik');
  y.ekle('catal', panel([[.125, .70, cz(.70) + .040], [.130, .55, cz(.55) + .045], [.128, .375, cz(.375) + .046]], [[.128, .70, cz(.70) - .030], [.131, .55, cz(.55) - .034], [.129, .385, cz(.385) - .042]], { sis: .010 }), beyaz, { ayna: true });
  y.ekle('catal', kutu([.034, .085, .055], [.070, rF + .075, L - .135], [-26, 0, 0], .3), 'siyahMetal');
  // --- Ön takım: gidonla dönen kısım ---
  y.ekle('gidon', cubuk([.098, .66, cz(.66)], [.098, 1.075, cz(1.075)], .0285), ['#25262a', .22, .8], { ayna: true });
  y.ekle('gidon', cubuk([.098, .655, cz(.655)], [.098, .672, cz(.672)], .031), 'altin', { ayna: true });
  y.ekle('gidon', cubuk([.098, 1.07, cz(1.07)], [.098, 1.088, cz(1.088)], .024), 'altin', { ayna: true });
  for (const h of [.90, 1.045]) y.ekle('gidon', kutu([.265, .036, .085], [0, h, cz(h) - .014], [-26, 0, 0], .3), 'siyahMetal');
  // ön çamurluk
  y.ekle('gidon', sac([[.800, 1.075], [.855, 1.18], [.905, 1.33], [.922, 1.50], [.905, 1.69], [.855, 1.875]], (u) => .046 + .050 * Math.sin(Math.min(1, u * 1.35 + .1) * Math.PI * .5) - .035 * Math.max(0, u - .72) * 3, (u) => .046 - .020 * u, { n: 32, us: 2.4 }), kir);
  y.ekle('gidon', sac([[.912, 1.36], [.9265, 1.50], [.911, 1.66]], () => .024, .003, { n: 12 }), beyaz);
  // ön numara plakası
  const pz = (h) => cz(h) + .062 - (h - 1.05) * .10;
  y.ekle('gidon', panel([[0, 1.262, pz(1.262) + .010], [0, 1.10, pz(1.10) + .022], [0, .952, pz(.952) + .012]], [[.088, 1.248, pz(1.248) - .026], [.105, 1.10, pz(1.10) - .026], [.070, .965, pz(.965) - .018]], { n: 14, m: 8 }), beyaz, { ayna: true });
  y.cikartma('gidon', panel([[.066, 1.205, pz(1.205) + .0065], [0, 1.205, pz(1.205) + .0225], [-.066, 1.205, pz(1.205) + .0065]], [[.066, 1.03, pz(1.03) + .010], [0, 1.03, pz(1.03) + .0255], [-.066, 1.03, pz(1.03) + .010]]),
    yaziTuvali(256, 320, (g) => { g.fillStyle = '#15161a'; g.font = 'italic 900 230px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(256, 0); g.scale(-1, 1); g.fillText('7', 128, 175); }));
  // gidon borusu, ped, elcik
  y.ekle('gidon', kutu([.07, .075, .045], [0, 1.09, eks(1.09) + .01], [-15, 0, 0], .3), 'siyahMetal');
  y.ekle('gidon', boru([[0, 1.135, eks(1.12) + .015], [.075, 1.138, eks(1.12) + .013], [.165, 1.205, 1.060], [.255, 1.222, 1.030], [.402, 1.228, .968]], .0140), koyu, { ayna: true });
  y.ekle('gidon', kutu([.20, .040, .050], [0, 1.190, 1.078], [-10, 0, 0], .4), kir);
  y.ekle('gidon', cubuk([.295, 1.2235, 1.013], [.408, 1.228, .965], .0175), 'siyah', { ayna: true });
  y.ekle('gidon', boru([[.262, 1.215, 1.045], [.31, 1.205, 1.060], [.405, 1.203, 1.012]], .0055), kir, { ayna: true });
  y.ekle('gidon', kutu([.04, .032, .04], [.245, 1.215, 1.045], [0, 22, 0], .3), 'siyahMetal', { ayna: true });
  // telefon ekranı
  y.ekle('gidon', kutu([.080, .012, .125], [0, 1.222, 1.110], [38, 0, 0], .3), 'siyah');
  y.ekle('gidon', kutu([.070, .003, .112], [0, 1.2275, 1.1055], [38, 0, 0], .2), ['#1d6fd8', .15, 0, .8]);
  y.ekle('gidon', boru([[.10, 1.19, 1.06], [.125, 1.10, 1.17], [.125, .90, cz(.90) + .035], [.115, .72, cz(.72) + .02]], .0045), 'siyah');

  y.olcu = {
    direksiyon: [0, 1.0, eks(1.0)], pivot: [0, .402, .56],
    elcik: [.350, 1.232, .990], ayaklik: [.180, .418, .52], oturma: [0, .985, .52], ayakta: [0, 1.235, .46], govdeAci: 22,
    kask: 'mx', far: null, jant: [.272, .247], jantX: [[.026], [.032]], led: [0, .985, cz(.985) + .105, 'gidon'], canta: [0, 1.055, -.12], bayrak: [.055, .955, -.05], cicek: [.146, .790, 1.045, .075],
  };
  return y;
}

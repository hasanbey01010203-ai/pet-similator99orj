// Honda CG 125 gövde tarifi: kırmızı depo, düz uzun koltuk, hava soğutmalı dik silindir,
// krom çamurluklar, kapalı zincir muhafazası, çift amortisör, sağda alçak krom egzoz.
import { Yapi, loft, panel, yayCamurluk, boru, cubuk, kutu, torna, tornaAra, kure, yay, telliTeker, yaziTuvali } from './yapi.js';

export function cg125(m) {
  const y = new Yapi(), L = m.dingil, rF = m.onR, rR = m.arkaR;
  const kaput = [m.renk, .22, .08];
  const tan = Math.tan(m.catalAcisi * Math.PI / 180);
  const eks = (h) => L - .05 - (h - rF) * tan;           // direksiyon ekseninin z'si
  const dik = .055;                                       // çatal ayaklarının eksenin önüne kaçıklığı
  const cz = (h) => eks(h) + dik;

  // --- Tekerler ---
  telliTeker(y, 'on', { r: rF, en: .036, jr: .232, jen: .026, gr: .062, gen: .055, gobek: 'aluMat' });
  telliTeker(y, 'arka', { r: rR, en: .042, jr: .222, jen: .029, gr: .075, gen: .06, gobek: 'aluMat' });
  y.ekle('on', torna([[-.062, .01], [-.062, .055], [-.05, .066]]), 'aluMat');
  y.ekle('arka', torna([[-.068, .01], [-.068, .062], [-.055, .078]]), 'aluMat');

  // --- Şasi ---
  const sasi = 'siyahMetal';
  y.ekle('sasi', cubuk([0, .74, eks(.74)], [0, .885, eks(.885)], .026), sasi);
  y.ekle('sasi', boru([[0, .83, eks(.83)], [0, .79, .70], [0, .735, .48]], .021), sasi);
  y.ekle('sasi', boru([[0, .765, eks(.765)], [0, .60, .905], [0, .43, .815], [0, .335, .775]], .017), sasi);
  y.ekle('sasi', boru([[.03, .735, .50], [.095, .725, .34], [.10, .715, .10], [.095, .705, -.17]], .013), sasi, { ayna: true });
  y.ekle('sasi', boru([[.05, .73, .46], [.075, .55, .435], [.07, .36, .43], [.05, .27, .45]], .014), sasi, { ayna: true });
  y.ekle('sasi', boru([[.075, .47, .43], [.10, .62, .18], [.10, .70, .07]], .011), sasi, { ayna: true });

  // --- Depo ---
  y.ekle('sasi', loft([
    { p: [0, .792, .452], w: .072, ht: .026, hb: .050, e: 3 },
    { p: [0, .796, .470], w: .104, ht: .064, hb: .078, e: 3.4 },
    { p: [0, .800, .540], w: .124, ht: .100, hb: .104, e: 3.6 },
    { p: [0, .804, .660], w: .136, ht: .118, hb: .112, e: 3.5 },
    { p: [0, .810, .790], w: .134, ht: .120, hb: .104, e: 3.3 },
    { p: [0, .818, .880], w: .116, ht: .104, hb: .086, e: 3.0 },
    { p: [0, .826, .922], w: .078, ht: .068, hb: .056, e: 2.6 },
    { p: [0, .830, .938], w: .030, ht: .026, hb: .022, e: 2.2 },
  ], { n: 32, ara: 6 }), kaput);
  y.ekle('sasi', torna([[0, .001], [0, .03], [.012, .03], [.018, .022], [.018, .001]], [0, 0, 0], 24).rotateZ(Math.PI / 2).translate(0, .918, .70), 'krom');
  const amblem = yaziTuvali(512, 192, (g, w, h) => {
    g.fillStyle = '#e9b52c'; g.beginPath(); g.moveTo(0, 118); g.lineTo(w, 92); g.lineTo(w, 104); g.lineTo(0, 134); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 140); g.lineTo(w, 110); g.lineTo(w, 128); g.lineTo(0, 166); g.fill();
    g.fillStyle = '#fff'; g.font = '900 84px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HONDA', w * .5, 62, 400);
  });
  y.cikartma('sasi', panel([[.1325, .872, .850], [.1375, .868, .690], [.1270, .860, .545]], [[.1325, .772, .850], [.1375, .762, .690], [.1270, .756, .545]], { sis: .003, pay: .001 }), amblem, { ayna: true, r: .3 });

  // --- Koltuk: düz, uzun, dikişli ---
  y.ekle('sasi', loft([
    { p: [0, .765, .470], w: .080, ht: .018, hb: .025, e: 3 },
    { p: [0, .768, .430], w: .105, ht: .034, hb: .036, e: 3.4 },
    { p: [0, .766, .250], w: .128, ht: .037, hb: .040, e: 3.6 },
    { p: [0, .770, .070], w: .130, ht: .042, hb: .040, e: 3.6 },
    { p: [0, .778, -.130], w: .124, ht: .046, hb: .040, e: 3.4 },
    { p: [0, .782, -.200], w: .100, ht: .030, hb: .034, e: 3 },
  ], { n: 28 }), 'koltuk');
  for (let i = 0; i < 9; i++) y.ekle('sasi', kutu([.17, .005, .007], [0, .8045 + (i > 4 ? (i - 4) * .0033 : 0), .37 - i * .055], [0, 0, 0], .4), ['#26262a', .9, 0]);
  y.ekle('sasi', boru([[.122, .742, .45], [.133, .738, .25], [.133, .742, .05], [.122, .752, -.17], [0, .758, -.212]], .0045), 'krom', { ayna: true });

  // --- Yan kapaklar ---
  y.ekle('sasi', panel([[.100, .690, .470], [.128, .712, .400], [.130, .712, .270], [.106, .690, .175]], [[.096, .560, .462], [.120, .478, .400], [.122, .490, .290], [.104, .610, .180]], { n: 20, m: 8, sis: .014 }), kaput, { ayna: true });
  y.cikartma('sasi', panel([[.127, .655, .425], [.137, .655, .330], [.129, .650, .240]], [[.127, .585, .420], [.137, .580, .330], [.129, .590, .240]], { sis: .003, pay: .0085 }),
    yaziTuvali(256, 128, (g) => { g.fillStyle = '#fff'; g.font = 'italic 900 76px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CG', 82, 64); g.fillStyle = '#e9b52c'; g.font = 'italic 900 58px Arial, sans-serif'; g.fillText('125', 186, 68); }), { ayna: true });

  // --- Motor bloğu ---
  const mz = .60, my = .345;
  y.ekle('sasi', loft([
    { p: [0, my, mz - .165], w: .062, ht: .062, hb: .060, e: 3 },
    { p: [0, my + .002, mz - .11], w: .078, ht: .092, hb: .078, e: 3.4 },
    { p: [0, my, mz], w: .080, ht: .098, hb: .088, e: 3.4 },
    { p: [0, my - .006, mz + .10], w: .074, ht: .092, hb: .080, e: 3 },
    { p: [0, my - .010, mz + .155], w: .050, ht: .052, hb: .050, e: 2.4 },
  ], { n: 26 }), 'aluMat');
  // sağ debriyaj kapağı, sol manyeto kapağı
  y.ekle('sasi', torna([[0, .096], [-.030, .094], [-.042, .082], [-.046, .060], [-.046, .001]], [-.076, my + .004, mz - .025]), 'alu');
  y.ekle('sasi', torna([[0, .080], [-.026, .078], [-.034, .066], [-.036, .001]], [-.074, my - .008, mz + .062]), 'alu');
  y.ekle('sasi', torna([[0, .090], [.030, .088], [.042, .074], [.045, .050], [.045, .001]], [.076, my, mz + .055]), 'alu');
  y.ekle('sasi', torna([[0, .062], [.024, .060], [.030, .048], [.030, .001]], [.074, my + .018, mz - .085]), 'alu');
  for (const [x, a, b] of [[-.122, mz - .025, .072], [.121, mz + .055, .066]]) for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + .4; y.ekle('sasi', torna([[-.004, .001], [-.004, .0055], [.004, .0055], [.004, .001]], [x * .93, my + Math.sin(t) * b * 1.1, a + Math.cos(t) * b * 1.1], 6), 'krom'); }
  // silindir: öne hafif yatık, soğutma kanatları
  const eg = 12 * Math.PI / 180, kol = (h) => [0, my + .085 + h * Math.cos(eg), mz + .035 + h * Math.sin(eg)];
  y.ekle('sasi', cubuk(kol(0), kol(.23), .046, .046, 20), 'dokum');
  for (let i = 0; i < 9; i++) y.ekle('sasi', kutu([.150 - (i > 6 ? .01 : 0), .0055, .158], kol(.018 + i * .0155), [12, 0, 0], .3), i > 5 ? 'alu' : 'dokum');
  for (let i = 0; i < 4; i++) y.ekle('sasi', kutu([.162, .006, .146], kol(.158 + i * .0145), [12, 0, 0], .3), 'alu');
  y.ekle('sasi', kutu([.100, .062, .128], kol(.240), [12, 0, 0], .35), 'alu');
  y.ekle('sasi', cubuk([-.056, my + .09, mz + .00], [-.056, my + .29, mz + .05], .011), 'krom'); // itici çubuğu borusu
  y.ekle('sasi', boru([[.052, my + .262, mz + .11], [.085, my + .275, mz + .13], [.075, my + .30, mz + .06], [.03, my + .36, mz + .02]], .0045), 'siyah');
  // karbüratör + hava kutusu
  y.ekle('sasi', cubuk([0, my + .232, mz + .015], [0, my + .222, mz - .07], .019), 'alu');
  y.ekle('sasi', cubuk([0, my + .165, mz - .085], [0, my + .275, mz - .085], .026), 'alu');
  y.ekle('sasi', torna([[-.03, .001], [-.03, .022], [.03, .022], [.03, .001]], [0, my + .16, mz - .085]), 'krom');
  y.ekle('sasi', boru([[0, my + .222, mz - .10], [0, my + .24, mz - .16], [0, my + .25, mz - .22]], .026), 'siyah');
  y.ekle('sasi', kutu([.19, .20, .22], [0, .600, .310], [0, 0, 0], .2), 'plastik');

  // --- Egzoz (sağ) ---
  const kf = kol(.19);
  y.ekle('egzoz', boru([[-.012, kf[1], kf[2] + .055], [-.030, kf[1] - .012, kf[2] + .125], [-.075, kf[1] - .110, kf[2] + .160], [-.105, .330, kf[2] + .100], [-.122, .245, .60], [-.128, .232, .40]], .0165, { k: 14, ara: 10 }), 'krom');
  y.ekle('egzoz', tornaAra([-.012, kf[1], kf[2] + .05], [-.022, kf[1] - .004, kf[2] + .082], [[0, .028], [1, .028], [1, .017]]), 'alu');
  y.ekle('egzoz', tornaAra([-.128, .232, .42], [-.150, .288, -.235], [[0, .017], [.10, .024], [.22, .040], [.30, .043], [.88, .043], [.95, .038], [1, .022], [1, .012], [.97, .012], [.97, .001]], 26), 'krom');
  y.ekle('egzoz', panel([[-.178, .283, .24], [-.186, .295, .10], [-.190, .306, -.05]], [[-.176, .243, .24], [-.184, .252, .10], [-.188, .263, -.05]], { sis: -.006 }), 'siyahMetal');
  y.ekle('egzoz', cubuk([-.13, .29, .06], [-.10, .40, .07], .007), sasi);

  // --- Salıncak, zincir muhafazası, amortisörler ---
  y.ekle('salincak', boru([[.082, .335, .43], [.090, .318, .20], [.092, rR, -.03]], .016), sasi, { ayna: true });
  y.ekle('salincak', cubuk([-.085, .335, .43], [.085, .335, .43], .02), sasi);
  y.ekle('salincak', cubuk([-.105, rR, 0], [.105, rR, 0], .009), 'krom');
  y.ekle('salincak', loft([
    { p: [.098, .335, .500], w: .018, ht: .040, hb: .040, e: 3 }, { p: [.098, .335, .440], w: .022, ht: .058, hb: .055, e: 3 },
    { p: [.100, .318, .220], w: .022, ht: .066, hb: .064, e: 3 }, { p: [.100, rR + .002, .02], w: .022, ht: .092, hb: .090, e: 2.6 },
    { p: [.100, rR + .002, -.055], w: .019, ht: .062, hb: .062, e: 2.4 }, { p: [.100, rR + .002, -.092], w: .010, ht: .020, hb: .020, e: 2 },
  ], { n: 22 }), 'plastik');
  y.ekle('salincak', cubuk([-.075, rR - .055, .02], [-.085, .30, .30], .006), 'celik');
  const amA = [.118, .705, .055], amB = [.112, .345, .015];
  y.amort = { ust: [0, amA[1], amA[2]], alt: [0, amB[1], amB[2]] };
  y.ekle('amort', yay([amA[0], amA[1] - .06, amA[2] - .006], [amB[0], amB[1] + .075, amB[2] + .006], .025, .0048, 9), 'krom', { ayna: true });
  y.ekle('amort', cubuk([amB[0], amB[1] + .01, amB[2]], [amB[0] + .003, amB[1] + .20, amB[2] + .02], .017), 'siyahMetal', { ayna: true });
  y.ekle('amort', cubuk([amA[0] - .003, amA[1] - .17, amA[2] - .02], amA, .009), 'celik', { ayna: true });
  y.ekle('amort', tornaAra([amA[0], amA[1] - .085, amA[2] - .009], amA, [[0, .029], [.6, .029], [1, .018], [1, .001]]), 'siyahMetal', { ayna: true });

  // --- Arka çamurluk, stop, plaka, taşıyıcı ---
  y.ekle('sasi', yayCamurluk(0, rR + .075, rR + .078, 72, 188, .066, .030), 'krom');
  y.ekle('sasi', kutu([.10, .075, .055], [0, .575, -.372], [12, 0, 0], .3), 'siyahMetal');
  y.ekle('sasi', kutu([.088, .062, .040], [0, .575, -.394], [12, 0, 0], .35), 'kirmiziCam');
  y.ekle('sasi', kutu([.17, .115, .004], [0, .475, -.390], [16, 0, 0], .2), ['#e9e9e4', .5, 0]);
  y.cikartma('sasi', panel([[-.075, .520, -.4065], [.075, .520, -.4065]], [[-.075, .425, -.379], [.075, .425, -.379]]),
    yaziTuvali(256, 160, (g) => { g.scale(-1, 1); g.translate(-256, 0); g.fillStyle = '#111'; g.font = '700 58px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('34 ÇM', 128, 66); g.fillText('125', 128, 130); }));
  y.ekle('sasi', boru([[.085, .775, -.10], [.090, .815, -.17], [.090, .818, -.34], [.055, .818, -.385], [0, .818, -.390]], .0075), 'krom', { ayna: true });
  for (const z of [-.22, -.28, -.33]) y.ekle('sasi', cubuk([-.09, .818, z], [.09, .818, z], .0055), 'krom');
  y.ekle('sasi', boru([[.09, .814, -.30], [.097, .76, -.20], [.10, .705, -.14]], .007), 'krom', { ayna: true });
  sinyal('sasi', [.075, .640, -.330], -1);

  // --- Ayaklıklar, pedallar, sehpa ---
  y.ekle('sasi', cubuk([-.20, .262, .475], [.20, .262, .475], .009), sasi);
  y.ekle('sasi', cubuk([.17, .264, .475], [.262, .268, .475], .015), 'siyah', { ayna: true });
  y.ekle('sasi', boru([[-.135, my + .02, mz - .09], [-.165, my + .06, mz - .115], [-.168, my + .19, mz - .16], [-.225, my + .20, mz - .165]], .008), 'krom'); // marş kolu
  y.ekle('sasi', boru([[-.12, .255, .46], [-.165, .235, .52], [-.17, .262, .62]], .007), 'krom');
  y.ekle('sasi', kutu([.045, .010, .05], [-.178, .272, .625]), 'siyah');
  y.ekle('sasi', boru([[.12, .275, .52], [.155, .27, .56], [.16, .305, .665]], .006), 'krom');
  y.ekle('sasi', cubuk([.135, .310, .665], [.19, .310, .665], .010), 'siyah');
  y.ekle('sasi', boru([[.055, .255, .44], [.12, .20, .36], [.135, .155, .22]], .009), sasi);
  y.ekle('sasi', cubuk([.09, .275, .15], [.215, .285, .14], .010), 'siyah', { ayna: true });

  // --- Ön takım: çatal (kayan) ---
  y.ekle('catal', cubuk([.088, rF - .01, cz(rF - .01)], [.088, .555, cz(.555)], .023, .021), 'alu', { ayna: true });
  y.ekle('catal', tornaAra([.088, .545, cz(.545)], [.088, .625, cz(.625)], [[0, .023], [.1, .029], [.2, .024], [.3, .029], [.4, .024], [.5, .029], [.6, .024], [.7, .028], [.8, .023], [1, .02]]), 'siyah', { ayna: true });
  y.ekle('catal', cubuk([-.10, rF, L], [.10, rF, L], .008), 'krom');
  y.ekle('catal', yayCamurluk(L, rF, rF + .028, 24, 168, .056, .026), 'krom');
  y.ekle('catal', boru([[.086, .50, cz(.50) - .01], [.060, .61, L - .07], [0, rF + .336 - .008, L - .02]], .006), 'krom', { ayna: true });
  y.ekle('catal', boru([[.086, rF + .02, L - .02], [.062, rF + .10, L - .22], [.052, rF + .10, L - .305]], .005), 'krom', { ayna: true });
  y.ekle('catal', boru([[-.06, rF + .045, L - .02], [-.082, .40, L - .06], [-.10, .56, cz(.56) - .03]], .005), 'siyah');

  // --- Ön takım: gidon ---
  y.ekle('gidon', cubuk([.088, .60, cz(.60)], [.088, .925, cz(.925)], .0155), 'krom', { ayna: true });
  y.ekle('gidon', cubuk([.088, .70, cz(.70)], [.088, .90, cz(.90)], .026), ['#1a1a1c', .3, .2], { ayna: true });
  y.ekle('gidon', kutu([.235, .030, .07], [0, .925, cz(.925) - .02], [-26, 0, 0], .3), 'alu');
  y.ekle('gidon', kutu([.225, .034, .075], [0, .69, cz(.69) - .02], [-26, 0, 0], .3), sasi);
  const fz = cz(.80) + .055, fy = .805;
  const farG = tornaAra([0, fy + .008, fz - .055], [0, fy - .004, fz + .075], [[0, .001], [.02, .040], [.25, .074], [.62, .088], [.86, .091]], 30);
  y.ekle('gidon', farG, ['#151517', .25, .2]);
  y.ekle('gidon', tornaAra([0, fy + .001, fz + .052], [0, fy - .003, fz + .078], [[0, .092], [.3, .097], [.75, .095], [1, .086], [1, .084]], 30), 'krom');
  y.ekle('gidon', tornaAra([0, fy - .001, fz + .068], [0, fy - .004, fz + .09], [[0, .086], [.45, .075], [.85, .040], [1, .001]], 30), 'far');
  y.ekle('gidon', cubuk([.075, fy, fz - .005], [.10, fy, fz - .035], .009), 'krom', { ayna: true });
  // göstergeler
  for (const s of [-1, 1]) {
    const g0 = [s * .058, .945, cz(.945) + .035], g1 = [s * .058, 1.000, cz(.945) + .005];
    y.ekle('gidon', tornaAra(g0, g1, [[0, .001], [0, .030], [.3, .041], [1, .043]], 24), 'siyah');
    y.ekle('gidon', tornaAra(g0, g1, [[.96, .043], [1.06, .044], [1.06, .038]], 24), 'krom');
    y.ekle('gidon', tornaAra(g0, g1, [[1.0, .039], [1.0, .001]], 24), ['#f2f2ec', .4, 0, .08]);
    y.ekle('gidon', kutu([.003, .003, .030], [s * .058 + .006, 1.002, cz(.945) + .002], [28, 35 * s, 0]), ['#c01414', .4, 0]);
  }
  // gidon borusu + elcikler + aynalar
  const elc = [.345, 1.005, .745];
  y.ekle('gidon', boru([[0, .955, eks(.955) + .02], [.07, .960, eks(.955) + .015], [.13, 1.030, eks(1.0) + .010], [.22, 1.040, .825], [.385, 1.000, .728]], .0112), 'krom', { ayna: true });
  y.ekle('gidon', cubuk([.285, 1.022, .782], [.400, .996, .720], .0165), 'siyah', { ayna: true });
  y.ekle('gidon', kutu([.05, .042, .045], [.252, 1.032, .803], [0, 28, -10], .3), 'siyahMetal', { ayna: true });
  y.ekle('gidon', boru([[.262, 1.020, .825], [.31, 1.010, .845], [.40, .985, .790]], .0055), 'celik', { ayna: true });
  y.ekle('gidon', boru([[.235, 1.045, .815], [.265, 1.13, .84], [.300, 1.185, .845]], .005), 'krom', { ayna: true });
  y.ekle('gidon', tornaAra([.305, 1.205, .862], [.302, 1.204, .838], [[0, .001], [.2, .040], [1, .053]], 26), 'krom', { ayna: true });
  y.ekle('gidon', tornaAra([.302, 1.204, .840], [.3015, 1.204, .835], [[0, .050], [1, .050], [1, .001]], 26), ['#aebccb', .03, 1], { ayna: true });
  y.ekle('gidon', boru([[-.26, 1.03, .81], [-.20, .98, .93], [-.10, .86, .96], [-.03, .66, .74]], .0045), 'siyah');
  y.ekle('gidon', boru([[.26, 1.03, .81], [.18, .97, .95], [.08, .84, .94], [.05, .60, .72]], .0045), 'siyah');
  sinyal('gidon', [.115, .775, cz(.775) + .02], 1);

  function sinyal(ad, p, yon) {
    y.ekle(ad, cubuk(p, [p[0] + .065, p[1], p[2]], .006), 'krom', { ayna: true });
    y.ekle(ad, tornaAra([p[0] + .085, p[1], p[2] - .032 * yon], [p[0] + .085, p[1], p[2] + .012 * yon], [[0, .001], [.1, .018], [.6, .030], [1, .032]], 18), 'krom', { ayna: true });
    y.ekle(ad, tornaAra([p[0] + .085, p[1], p[2] + .012 * yon], [p[0] + .085, p[1], p[2] + .032 * yon], [[0, .031], [.5, .027], [1, .001]], 18), 'turuncu', { ayna: true });
  }

  y.olcu = {
    direksiyon: [0, .90, eks(.90)], pivot: [0, .335, .43],
    elcik: elc, ayaklik: [.215, .285, .475], oturma: [0, .800, .235], ayakta: [0, .98, .30], govdeAci: 10,
    kask: 'yol', far: [0, fy, fz + .09], jant: [.236, .226], jantX: [[.027], [.030]], led: [0, .685, cz(.69) + .045, 'gidon'], canta: [0, .925, -.26], bayrak: [.092, .81, -.36], cicek: [.137, .655, .245, .075],
  };
  return y;
}

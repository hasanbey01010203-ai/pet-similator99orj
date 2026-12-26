// Aksesuarlar: her biri gövde tarifine parça ekler. Ölçüler gövdenin "olcu" alanından gelir.
import { kutu, boru, cubuk, torna, panel, izgara, yaziTuvali } from './govde/yapi.js';
const GUL = ['#d81f5a', .35, 0];
export const AKSESUARLAR = [
  { id: 'cicek', ad: 'Çiçek çıkartması', fiyat: 150, ekle(y, o) {
    const [x, h, z, b] = o.cicek, t = yaziTuvali(128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -36, 17, 26, 0, 0, 7); g.fill(); g.fillStyle = '#ff5c95'; g.beginPath(); g.ellipse(0, -36, 13, 22, 0, 0, 7); g.fill(); } g.fillStyle = '#ffc629'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); });
    y.cikartma('sasi', panel([[x + .012, h + b / 2, z + b / 2], [x + .012, h + b / 2, z - b / 2]], [[x + .012, h - b / 2, z + b / 2], [x + .012, h - b / 2, z - b / 2]]), t, { ayna: true }); } },
  { id: 'jant', ad: 'Pembe jant şeridi', fiyat: 250, ekle(y, o) { [['on', 0], ['arka', 1]].forEach(([d, i]) => { for (const x of o.jantX[i]) for (const s of o.jantX[i].length > 1 ? [1] : [1, -1]) y.ekle(d, torna([[x * s, o.jant[i] - .008], [x * s + Math.sign(x * s) * .003, o.jant[i]], [x * s, o.jant[i] + .010]], [0, 0, 0], 40), ['#ff2f77', .3, 0, .35]); }); } },
  { id: 'bayrak', ad: 'Türk bayrağı', fiyat: 300, ekle(y, o) {
    const [x, h, z] = o.bayrak; y.ekle('sasi', cubuk([x, h, z], [x, h + .95, z - .12], .005, .0035, 6), ['#e8e8e8', .4, 0]);
    const yz = izgara(12, 4, (u, v) => [x + Math.sin(u * 6) * .022 * u, h + .94 - v * .22 - u * .03, z - .12 - u * .33]);
    y.cikartma('sasi', yz, yaziTuvali(384, 256, (g) => { g.fillStyle = '#e30a17'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 64, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(144, 128, 51, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? 12.2 : 32; g.lineTo(212 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); }), { r: .8 }); } },
  { id: 'elkoruma', ad: 'El koruması', fiyat: 400, ekle(y, o) {
    const [x, h, z] = o.elcik; y.ekle('gidon', panel([[x - .10, h + .055, z + .125], [x, h + .065, z + .115], [x + .085, h + .050, z + .045]], [[x - .10, h - .045, z + .130], [x, h - .070, z + .115], [x + .085, h - .040, z + .045]], { n: 12, m: 6, sis: 0 }), GUL, { ayna: true });
    y.ekle('gidon', boru([[x - .11, h - .005, z + .06], [x - .07, h - .005, z + .12], [x + .03, h - .005, z + .10], [x + .085, h, z + .02], [x + .06, h, z - .02]], .006), 'alu', { ayna: true }); } },
  { id: 'canta', ad: 'Arka çanta', fiyat: 700, ekle(y, o) {
    const [x, h, z] = o.canta; y.ekle('sasi', kutu([.30, .17, .24], [x, h + .02, z], [0, 0, 0], .3), 'plastik'); y.ekle('sasi', kutu([.31, .035, .25], [x, h + .065, z], [0, 0, 0], .4), GUL); y.ekle('sasi', kutu([.07, .03, .012], [x, h + .06, z - .126]), 'krom'); } },
  { id: 'led', ad: 'LED ışık', fiyat: 900, ekle(y, o) {
    const [x, h, z, d] = o.led; y.ekle(d, kutu([.27, .045, .04], [x, h, z], [0, 0, 0], .2), 'siyahMetal'); for (let i = 0; i < 6; i++) y.ekle(d, kutu([.034, .030, .008], [x - .1 + i * .04, h, z + .022], [0, 0, 0], .2), ['#fff6dc', .1, 0, 3]); y.ekle(d, cubuk([x - .10, h, z - .01], [x - .08, h - .05, z - .07], .006), 'siyahMetal', { ayna: x === 0 }); } },
];

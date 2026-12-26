// Bütün dokular tuvale kodla çizilir.
import * as THREE from 'three';
const rast = (s) => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d); s = Math.imul(s ^ s >>> 12, 0x297a2d39); s ^= s >>> 15; return (s >>> 0) / 4294967296; };
const tuval = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const dokuYap = (c, a, tekrar = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = a; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// Döşenebilir çok katmanlı gürültü
function gurultu(N, katman, tohum) {
  const o = new Float32Array(N * N), r = rast(tohum); let g = 1, top = 0;
  for (const P of katman) { const v = Float32Array.from({ length: P * P }, r), d = N / P; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let i = Math.floor(x / d), j = Math.floor(y / d), u = x / d - i, w = y / d - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const i1 = (i + 1) % P, j1 = (j + 1) % P; o[y * N + x] += g * ((v[j * P + i] * (1 - u) + v[j * P + i1] * u) * (1 - w) + (v[j1 * P + i] * (1 - u) + v[j1 * P + i1] * u) * w); } top += g; g *= .62; }
  for (let i = 0; i < o.length; i++) o[i] /= top; return o;
}
function boya(c, g, N, fn) { const d = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(i); d.data[i * 4] = p[0]; d.data[i * 4 + 1] = p[1]; d.data[i * 4 + 2] = p[2]; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c; }
const sar = (N, x, y, m, f) => { for (const a of [0, N, -N]) for (const b of [0, N, -N]) if (x + a > -m && x + a < N + m && y + b > -m && y + b < N + m) f(x + a, y + b); };

export function cim(a) {
  const N = 512, [c, g] = tuval(N), n = gurultu(N, [8, 16, 32, 64, 128], 3); boya(c, g, N, (i) => { const v = n[i]; return [70 + v * 66, 80 + v * 62, 42 + v * 38]; });
  const r = rast(5); for (let i = 0; i < 9000; i++) { const x = r() * N, y = r() * N, l = 4 + r() * 9, q = -1.57 + (r() - .5) * 1.8, t = r(); g.strokeStyle = `rgba(${88 + t * 72},${100 + t * 62},${48 + t * 42},.55)`; g.lineWidth = .8 + r() * .8; sar(N, x, y, 12, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(q) * l, Y + Math.sin(q) * l); g.stroke(); }); }
  return dokuYap(c, a);
}
export function toprak(a) {
  const N = 512, [c, g] = tuval(N), n = gurultu(N, [6, 14, 32, 64, 128, 256], 11); boya(c, g, N, (i) => { const v = n[i] * 1.5 - .25; return [112 + v * 76, 88 + v * 64, 64 + v * 52]; });
  const r = rast(12); for (let i = 0; i < 1500; i++) { const x = r() * N, y = r() * N, s = .7 + r() * r() * 4.5, t = r() * 55; sar(N, x, y, 8, (X, Y) => { g.fillStyle = 'rgba(38,24,14,.45)'; g.beginPath(); g.ellipse(X + s * .4, Y + s * .5, s, s * .8, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${120 + t},${92 + t},${66 + t})`; g.beginPath(); g.ellipse(X, Y, s, s * .8, t, 0, 7); g.fill(); }); }
  return dokuYap(c, a);
}
function asfaltZemin(N, tohum, ton) { const [c, g] = tuval(N), n = gurultu(N, [5, 12, 40], tohum), r = rast(tohum + 1); boya(c, g, N, (i) => { const v = ton + (n[i] - .5) * 26 + (r() - .5) * 34; return [v, v, v * 1.03]; }); return [c, g, r]; }
export function yol(a) { // u: yolun eni (9.2 m), v: boyu
  const N = 1024, [c, g, r] = asfaltZemin(N, 21, 80), m = N / 9.2;
  for (const s of [.27, .73]) { const q = g.createLinearGradient((s - .12) * N, 0, (s + .12) * N, 0); q.addColorStop(0, 'rgba(20,20,22,0)'); q.addColorStop(.5, 'rgba(20,20,22,.26)'); q.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = q; g.fillRect((s - .12) * N, 0, .24 * N, N); }
  g.strokeStyle = 'rgba(18,18,20,.55)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { let x = r() * N, y = r() * N; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - .5) * 60, y += (r() - .3) * 34); g.stroke(); }
  g.fillStyle = 'rgba(232,232,226,.88)'; g.fillRect(.42 * m, 0, .13 * m, N); g.fillRect(N - .55 * m, 0, .13 * m, N); g.fillRect(N / 2 - .065 * m, 0, .13 * m, N * .42);
  g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 5200; i++) { const t = 90 + r() * 110; g.fillStyle = `rgba(${t},${t},${t},.6)`; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); } g.globalCompositeOperation = 'source-over';
  return dokuYap(c, a);
}
export function asfaltAlan(a) {
  const [z] = asfaltZemin(512, 31, 92), [c, g] = tuval(2048, 1109), k = 2048 / 96; g.fillStyle = g.createPattern(z, 'repeat'); g.fillRect(0, 0, 2048, 1109);
  g.strokeStyle = 'rgba(236,236,230,.85)'; g.lineWidth = .14 * k; g.strokeRect(.6 * k, .6 * k, 94.8 * k, 50.8 * k);
  g.beginPath(); g.arc(78 * k, 36 * k, 8.2 * k, 0, 7); g.stroke();
  const o = 26 * k; g.setLineDash([k, k]); for (const d of [-2.4, 2.4]) { g.beginPath(); g.moveTo(3 * k, o + d * k); g.lineTo(18 * k, o + d * k); g.stroke(); } g.setLineDash([]);
  g.fillStyle = 'rgba(240,180,30,.9)'; for (let i = 0; i < 3; i++) { const x = (6 + i * 4) * k; g.beginPath(); g.moveTo(x, o - 1.2 * k); g.lineTo(x + 1.6 * k, o); g.lineTo(x, o + 1.2 * k); g.lineTo(x + .7 * k, o); g.fill(); }
  g.strokeStyle = 'rgba(10,10,12,.25)'; g.lineWidth = .16 * k; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((20 + i * 8) * k, (12 + (i * 17) % 26) * k, (5 + i % 4 * 2) * k, i, i + 1.6); g.stroke(); }
  return dokuYap(c, a, false);
}
export function yaprak() { // sol: çam dalı, sağ: yapraklı küme
  const [c, g] = tuval(512, 256), r = rast(41);
  for (let i = 0; i < 1500; i++) { const t = r(), y = 20 + t * 225, w = 118 * (.25 + t * .75), x = 128 + (r() * 2 - 1) * w, k = r(); g.strokeStyle = `rgb(${38 + k * 45},${68 + k * 55},${34 + k * 26})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 128) * .13, y + 13); g.stroke(); }
  for (let i = 0; i < 620; i++) { const q = r() * 6.28, R = Math.sqrt(r()) * 112, x = 384 + Math.cos(q) * R, y = 128 + Math.sin(q) * R * .95, k = r() * .6 + (1 - y / 256) * .4; g.fillStyle = `rgb(${50 + k * 75},${84 + k * 75},${28 + k * 36})`; g.beginPath(); g.ellipse(x, y, 4 + r() * 6, 3 + r() * 3.5, r() * 3, 0, 7); g.fill(); }
  const t = dokuYap(c, 2, false); return t;
}
export function ot() { // 4 kare: ot, papatya, gelincik, mor çiçek
  const [c, g] = tuval(512, 128), r = rast(51);
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < (k ? 20 : 34); i++) { const x = k * 128 + 14 + r() * 100, h = 40 + r() * (k ? 40 : 80), e = (r() - .5) * 40, t = r(); g.strokeStyle = `rgb(${66 + t * 62},${80 + t * 56},${36 + t * 34})`; g.lineWidth = 2 + r() * 2.4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * .6, Math.max(k * 128 + 3, Math.min(k * 128 + 125, x + e)), 128 - h); g.stroke(); }
    if (k) for (let i = 0; i < 5; i++) { const x = k * 128 + 18 + i * 23, y = 22 + r() * 42, s = 9 + r() * 4; g.strokeStyle = '#5d7a34'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 8, 128); g.stroke(); g.fillStyle = ['', '#f6f4ec', '#d5261c', '#8d5bc0'][k]; for (let q = 0; q < 6; q++) { const a = q * 1.047; g.beginPath(); g.arc(x + Math.cos(a) * s * .55, y + Math.sin(a) * s * .55, s * .5, 0, 7); g.fill(); } g.fillStyle = ['', '#f0b41c', '#241512', '#f3d34a'][k]; g.beginPath(); g.arc(x, y, s * .35, 0, 7); g.fill(); }
  }
  return dokuYap(c, 1, false);
}
export function duman() { const [c, g] = tuval(64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.45, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

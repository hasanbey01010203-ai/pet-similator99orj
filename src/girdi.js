// Klavye, dokunmatik ve oyun kolu; hepsi aynı girdi nesnesine yazar.
const TUS = { ArrowUp: 'gaz', KeyW: 'gaz', ArrowDown: 'fren', KeyS: 'fren', ArrowLeft: 'sol', KeyA: 'sol', ArrowRight: 'sag', KeyD: 'sag', Space: 'arka', KeyQ: 'geri', KeyE: 'one', KeyH: 'korna' };
const TEK = { KeyC: 'kamera', KeyR: 'kaldir', Escape: 'duraklat', KeyP: 'duraklat', KeyZ: 'vitesAlt', KeyX: 'vitesUst' };
export class Girdi {
  constructor(olay) {
    this.olay = olay; this.basili = {}; this.dokun = { gaz: 0, fren: 0, arka: 0, yon: 0, govde: 0, sopa: false }; this.yon = 0; this.gaz = 0; this.fren = 0; this.govde = 0; this.acik = false; this.eski = [];
    addEventListener('keydown', (e) => { if (!this.acik && TEK[e.code] !== 'duraklat') return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (TUS[e.code]) { e.preventDefault(); if (!this.basili[TUS[e.code]] && TUS[e.code] === 'korna') olay('korna', true); this.basili[TUS[e.code]] = e.code; } else if (TEK[e.code] && !e.repeat) { e.preventDefault(); olay(TEK[e.code]); } });
    addEventListener('keyup', (e) => { const t = TUS[e.code]; if (t && this.basili[t] === e.code) { delete this.basili[t]; if (t === 'korna') olay('korna', false); } });
    addEventListener('blur', () => this.sifirla());
  }
  sifirla() { if (this.basili.korna) this.olay('korna', false); this.basili = {}; Object.assign(this.dokun, { gaz: 0, fren: 0, arka: 0, yon: 0, govde: 0, sopa: false }); document.querySelectorAll('.tus.bas').forEach(e => e.classList.remove('bas')); const t = document.getElementById('topuz'); if (t) t.style.transform = ''; }
  dokunmatik(kok) {
    const q = (s) => kok.querySelector(s), D = this.dokun;
    // Sol: göreli çubuk. Yatay = yön, dikey = gövdeyi öne/arkaya verme
    const al = q('#cubuk'), top = q('#topuz'), taban = q('#taban'); let id = null, x0 = 0, y0 = 0;
    al.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; al.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; const r = al.getBoundingClientRect(); taban.style.left = x0 - r.left + 'px'; taban.style.top = y0 - r.top + 'px'; taban.classList.add('ac'); D.sopa = true; D.yon = D.govde = 0; });
    al.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const R = 62; let dx = (e.clientX - x0) / R, dy = (e.clientY - y0) / R; if (Math.abs(dx) > 1) { x0 += (dx - Math.sign(dx)) * R; dx = Math.sign(dx); } dy = Math.max(-1, Math.min(1, dy)); D.yon = Math.sign(dx) * Math.max(0, Math.abs(dx) - .05) / .95; const g = Math.max(0, Math.abs(dy) - .45) / .55; D.govde = -Math.sign(dy) * g; top.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; });
    const bit = (e) => { if (e.pointerId !== id) return; id = null; D.yon = D.govde = 0; D.sopa = false; top.style.transform = ''; taban.classList.remove('ac'); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) al.addEventListener(t, bit);
    // Sağ: pedallar. Parmağın düğmedeki yüksekliği basma miktarıdır
    const pedal = (s, ad, analog) => { const b = q(s); let p = null; const oku = (e) => { const r = b.getBoundingClientRect(); D[ad] = analog ? Math.max(.25, Math.min(1, 1.18 - (e.clientY - r.top) / r.height)) : 1; b.style.setProperty('--d', D[ad]); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); p = e.pointerId; b.setPointerCapture(p); b.classList.add('bas'); oku(e); }); b.addEventListener('pointermove', (e) => { if (e.pointerId === p) oku(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, (e) => { if (e.pointerId !== p) return; p = null; D[ad] = 0; b.classList.remove('bas'); }); };
    pedal('#gaz', 'gaz', true); pedal('#fren', 'fren', true); pedal('#arka', 'arka', false);
    kok.addEventListener('contextmenu', (e) => e.preventDefault()); kok.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });
  }
  guncelle(dt, f) {
    const b = this.basili, D = this.dokun, y = (a, h, k) => a + Math.sign(h - a) * Math.min(Math.abs(h - a), k * dt);
    let yon = (b.sag ? 1 : 0) - (b.sol ? 1 : 0), gaz = b.gaz ? 1 : 0, fren = b.fren ? 1 : 0, arka = b.arka ? 1 : 0, gv = (b.one ? 1 : 0) - (b.geri ? 1 : 0), analog = false;
    if (D.sopa) { yon = D.yon; analog = true; if (D.govde) gv = D.govde; } gaz = Math.max(gaz, D.gaz); fren = Math.max(fren, D.fren); arka = Math.max(arka, D.arka);
    const kol = navigator.getGamepads ? [...navigator.getGamepads()].find(k => k && k.connected && k.mapping === 'standard') : null;
    if (kol) { const o = (v) => (Math.abs(v) < .12 ? 0 : v), k = kol.buttons.map(q => q.value); if (o(kol.axes[0])) { yon = o(kol.axes[0]); analog = true; } if (o(kol.axes[1])) gv = -o(kol.axes[1]); gaz = Math.max(gaz, k[7]); fren = Math.max(fren, k[6]); arka = Math.max(arka, k[0]); [[4, 'vitesAlt'], [5, 'vitesUst'], [3, 'kamera'], [1, 'kaldir'], [9, 'duraklat']].forEach(([i, ad]) => { if (k[i] > .5 && !(this.eski[i] > .5)) this.olay(ad); }); this.eski = k; }
    // Klavye basılı/basılı değil olduğundan yön yumuşatılır; hız arttıkça yavaş döner
    const hz = Math.abs(f.hiz), h = analog ? 14 : (yon === 0 || yon * this.yon < 0 ? 6.5 : 3.6) / (1 + hz * .022);
    this.yon = y(this.yon, yon, h); this.gaz = y(this.gaz, gaz, gaz > this.gaz ? 6 : 12); this.fren = y(this.fren, fren, fren > this.fren ? 5 : 14); this.govde = y(this.govde, gv, 5);
    const g = f.girdi, dur = Math.abs(f.hiz) < .5; g.yon = Math.sign(this.yon) * Math.abs(this.yon) ** (analog ? 1.35 : 1); g.gaz = this.gaz; g.onFren = this.fren; g.arkaFren = Math.max(this.fren * .75, arka); g.kilit = arka > 0; g.govde = this.govde;
    this.durT = fren && dur && !gaz ? (this.durT || 0) + dt : fren && this.durT > .45 && !gaz ? this.durT : 0; g.geri = this.durT > .45; if (g.geri) g.onFren = g.arkaFren = 0;
  }
}

import * as THREE from 'three';
import { MOTORLAR, motorHazirla } from './motorlar.js';
import { Fizik, ADIM } from './fizik.js';
import { Dunya } from './dunya.js';
import { Motor3D } from './motor3d.js';
import { Surucu } from './surucu.js';
import { Efekt } from './efekt.js';
import { Ses } from './ses.js';
import { Girdi } from './girdi.js';
import { Kamera, KAMERALAR } from './kamera.js';
import { Kalite, TELEFON } from './kalite.js';
import { yukle, kaydet } from './kayit.js';
import { AKSESUARLAR } from './aksesuar.js';

const $ = (s) => document.querySelector(s);
const sayi = (n, b = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

function kur() {
  const kayit = yukle(), tuval = $('#sahne');
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: tuval, antialias: !TELEFON || devicePixelRatio < 2.5, powerPreference: 'high-performance', stencil: false }); }
  catch { $('#yukleniyor').innerHTML = '<p>Bu tarayıcı WebGL2 açamıyor. Tarayıcını güncelle ya da ayarlardan donanım hızlandırmayı aç.</p>'; return; }
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const dunya = new Dunya(r), A = dunya.arazi, sahne = dunya.sahne, kam = new Kamera(), ses = new Ses(), efekt = new Efekt(sahne, A);
  kam.tur = kayit.ayar.kamera % KAMERALAR.length;
  let m, m3, surucu, f, durum = 'menu', don = [0, 0], biriken = 0, zaman = 0, bak = 0, onceki = null, simdi = {}, menuAci = .6, sallan = 0, zipla = 0, ziplaV = 0, kaza = null;
  const motorKok = new THREE.Group(); motorKok.rotation.order = 'YXZ'; sahne.add(motorKok);
  let boyutK = null;
  const kalite = new Kalite((k, oto) => { boyutK = k; boyutla(); dunya.golge(k.golge); efekt.oran = k.toz; kam.k.far = Math.max(1000, k.uzak); sahne.fog.far = Math.min(900, k.uzak * 1.1); kam.k.updateProjectionMatrix(); if (oto && durum === 'sur') bildir('Akıcılık için görüntü: ' + k.ad); });
  function boyutla() { if (!boyutK) return; const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, boyutK.oran * (TELEFON ? 1 : 1))); r.setSize(w, h, false); kam.k.aspect = w / h; kam.k.updateProjectionMatrix(); efekt.olcek.value = h * r.getPixelRatio() * .9; }
  addEventListener('resize', boyutla); addEventListener('orientationchange', () => setTimeout(boyutla, 250));

  function motorSec(id) {
    const s = MOTORLAR.find(q => q.id === id) || MOTORLAR[0]; m = motorHazirla(s); kayit.motor = s.id; kaydet(kayit);
    if (m3) m3.sil(); if (surucu) surucu.sil(); m3 = new Motor3D(m, dunya.aniso, kayit.aks[m.id]); motorKok.add(m3.kok); surucu = new Surucu(m3.olcu.kask); m3.kok.add(surucu.kok);
    // Modelin kökü yerde, arka aksın altında; fizik merkezi ağırlık merkezi
    m3.kok.position.set(0, -m.agirlikY, -m.agirlikZ);
    if (!f) f = new Fizik(m, A); else f.motorSec(m); ayarUygula(); ses.motorSec(m); koy(A.basla);
    document.querySelectorAll('.kart').forEach(k => { const a = k.dataset.id === s.id; k.classList.toggle('secili', a); k.setAttribute('aria-pressed', a); }); $('#devir').style.display = m.tip === 'elektrik' ? 'none' : ''; $('#vitesler').hidden = !(m.oran.length > 1 && kayit.ayar.vites === 'elle');
  }
  // --- Para ve aksesuar ---
  const tl = (n) => sayi(Math.floor(n)) + ' ₺', kazanc = (sn) => Math.round((sn * 20 + sn * sn * 2.5) * (2 - f.yardim)); // uzun kaldırış daha çok öder
  function paraYaz() { document.querySelectorAll('.para').forEach(e => { e.textContent = tl(kayit.para); }); }
  function aksesuarYaz() { const t = kayit.aks[m.id] || {}; $('#aksMotor').textContent = m.ad; $('#aksListe').innerHTML = AKSESUARLAR.map(a => { const var_ = a.id in t; return `<li><span>${a.ad}</span><button data-id="${a.id}" class="${t[a.id] ? 'takili' : ''}" ${!var_ && kayit.para < a.fiyat ? 'disabled' : ''}>${!var_ ? tl(a.fiyat) : t[a.id] ? 'Çıkar' : 'Tak'}</button></li>`; }).join(''); }
  function modelYenile() { if (surucu.kok.parent) surucu.kok.removeFromParent(); m3.sil(); m3 = new Motor3D(m, dunya.aniso, kayit.aks[m.id]); m3.kok.position.set(0, -m.agirlikY, -m.agirlikZ); motorKok.add(m3.kok); m3.kok.add(surucu.kok); }
  $('#aksListe').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = AKSESUARLAR.find(q => q.id === b.dataset.id), t = kayit.aks[m.id] ||= {}; if (!(a.id in t)) { if (kayit.para < a.fiyat) return; kayit.para -= a.fiyat; t[a.id] = true; } else t[a.id] = !t[a.id]; kaydet(kayit); paraYaz(); aksesuarYaz(); modelYenile(); $(`#aksListe [data-id=${a.id}]`)?.focus(); });
  $('#aksAc').onclick = () => { aksesuarYaz(); $('#aksesuarlar').showModal(); }; $('#aksKapat').onclick = () => $('#aksesuarlar').close();
  function koy(b) { f.koy(b.x, b.z, b.yon); don = [0, 0]; kaza = null; surucuTak(); kopyala(); onceki = { ...simdi }; kam.otur(f); efekt.sil(); }
  function surucuTak() { if (surucu.kok.parent !== m3.kok) { m3.kok.add(surucu.kok); surucu.kok.position.set(0, 0, 0); surucu.kok.rotation.set(0, 0, 0); } }
  function kopyala() { simdi = { x: f.x, y: f.y, z: f.z, yon: f.yon, egim: f.egim, yatis: f.yatis, c0: f.c[0], c1: f.c[1], d0: don[0], d1: don[1], dir: f.direksiyon }; }
  function ayarUygula() { const a = kayit.ayar; f.otomatik = a.vites !== 'elle'; f.yardim = +a.yardim; ses.sesAyar(+a.ses); $('#fps').hidden = !a.sayac; if (m) $('#vitesler').hidden = !(m.oran.length > 1 && a.vites === 'elle'); }

  // --- Girdi ---
  const girdi = new Girdi((ad, v) => {
    if (ad === 'duraklat') { if (durum === 'sur') duraklat(); else if (durum === 'dur') devam(); return; }
    if (ad === 'korna') { ses.korna(v && durum === 'sur'); return; }
    if (durum !== 'sur') return;
    if (ad === 'kamera') { kam.tur = (kam.tur + 1) % KAMERALAR.length; kayit.ayar.kamera = kam.tur; kaydet(kayit); kam.otur(f); bildir('Kamera: ' + KAMERALAR[kam.tur]); }
    if (ad === 'kaldir') { f.kaldir(); don = [0, 0]; kaza = null; surucuTak(); kopyala(); onceki = { ...simdi }; kam.otur(f); }
    if (ad === 'vitesUst') { f.otomatik = false; f.vitesDegistir(1); } if (ad === 'vitesAlt') { f.otomatik = false; f.vitesDegistir(-1); }
  });
  girdi.dokunmatik($('#dokunmatik'));

  // --- Ekranlar ---
  function goster(d) { durum = d; document.body.dataset.durum = d; girdi.acik = d === 'sur'; if (d !== 'sur') girdi.sifirla(); $('#menu').inert = d !== 'menu'; $('#durak').inert = d !== 'dur'; }
  function sur() {
    ses.baslat(); goster('sur'); onceSon = 0; kalite.sifirla(); koy(A[$('#yerler [aria-pressed=true]')?.dataset.yer] || A.basla); kam.otur(f);
    if (TELEFON && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    bildir(TELEFON ? 'Ön kaldır: GAZ + sol çubuğu aşağı çek' : 'W A S D sür · W + Q ön kaldır · Boşluk arka fren', 5000);
  }
  function duraklat() { goster('dur'); ses.korna(false); ses.duraklat(); $('#devam').focus({ preventScroll: true }); }
  function devam() { ses.devam(); goster('sur'); onceSon = 0; kalite.sifirla(); }
  let bz; function bildir(t, ms = 2200) { const b = $('#bildirim'); b.textContent = t; b.classList.add('ac'); clearTimeout(bz); bz = setTimeout(() => b.classList.remove('ac'), ms); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (durum === 'sur') duraklat(); else ses.duraklat(); } });
  addEventListener('pagehide', () => { if (durum === 'sur') duraklat(); }); addEventListener('blur', () => { if (durum === 'sur' && !document.hidden && TELEFON) duraklat(); });
  tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (durum === 'sur') duraklat(); }); tuval.addEventListener('webglcontextrestored', () => location.reload());

  $('#motorlar').innerHTML = MOTORLAR.map(q => `<button class="kart" data-id="${q.id}"><strong>${q.ad}</strong><span class="olcu"><b>${q.bg}</b> bg<b>${q.kg}</b> kg<b>${q.hiz}</b> km/sa</span><span class="not">${q.not}</span></button>`).join('');
  $('#motorlar').addEventListener('click', (e) => { const k = e.target.closest('.kart'); if (k && k.dataset.id !== m.id) motorSec(k.dataset.id); });
  $('#yerler').addEventListener('click', (e) => { const k = e.target.closest('button'); if (!k) return; document.querySelectorAll('#yerler button').forEach(b => b.setAttribute('aria-pressed', b === k)); koy(A[k.dataset.yer]); });
  $('#sur').onclick = sur; $('#devam').onclick = devam; $('#bastan').onclick = () => { dunya.koniKur(); koy(A[$('#yerler [aria-pressed=true]').dataset.yer]); devam(); }; $('#menuye').onclick = () => { ses.duraklat(); koy(A.basla); goster('menu'); };
  $('#durBtn').onclick = duraklat; $('#kamBtn').onclick = () => girdi.olay('kamera'); $('#kaldirBtn').onclick = () => girdi.olay('kaldir'); $('#vUst').onclick = () => girdi.olay('vitesUst'); $('#vAlt').onclick = () => girdi.olay('vitesAlt');
  document.querySelectorAll('[data-ayar]').forEach(e => { const a = e.dataset.ayar; if (e.type === 'checkbox') e.checked = kayit.ayar[a]; else e.value = kayit.ayar[a]; e.addEventListener('input', () => { const v = e.type === 'checkbox' ? e.checked : e.value; kayit.ayar[a] = v; document.querySelectorAll(`[data-ayar="${a}"]`).forEach(q => { if (q !== e) q.type === 'checkbox' ? q.checked = v : q.value = v; }); if (a === 'kalite') kalite.sec(v); ayarUygula(); kaydet(kayit); }); });
  for (const e of document.querySelectorAll('.ayarAc')) e.onclick = () => { const p = $('#ayarlar'); p.showModal(); }; $('#ayarKapat').onclick = () => $('#ayarlar').close();

  // --- Olaylar ---
  function olaylar() {
    for (const o of f.olaylar) {
      if (o.tur === 'inis') { if (o.sure > .12) { ses.vur(o.siddet / 11); kam.sars(o.siddet / 13); ziplaV -= o.siddet * .10; }
        if (o.sure > .55 && !f.dustu) { const R = kayit.rekor, yeni = o.yol > R.atlayis; if (yeni) R.atlayis = o.yol; R.hava = Math.max(R.hava, o.sure); kaydet(kayit); bildir(`${yeni ? 'Yeni rekor! ' : ''}Atlayış ${sayi(o.yol, 1)} m · havada ${sayi(o.sure, 1)} sn`, 2600); } }
      else if (o.tur === 'kaldirma') { const p = kazanc(o.sure), yeni = o.sure > kayit.rekor.kaldirma; if (yeni) kayit.rekor.kaldirma = o.sure; kayit.para += p; kaydet(kayit); paraYaz(); ses.para(); bildir(`${yeni ? 'Yeni rekor! ' : ''}Ön teker ${sayi(o.sure, 1)} sn havada, +${tl(p)}`, 2600); }
      else if (o.tur === 'vites') ses.vur(1, 'tik'); else if (o.tur === 'carpma') { ses.vur(o.siddet / 8, 'metal'); kam.sars(o.siddet / 9); }
      else if (o.tur === 'dusme') { ses.vur(1, 'metal'); ses.vur(1); kam.sars(.8); kazaBasla(); }
    }
    f.olaylar.length = 0;
  }
  const dq = new THREE.Quaternion(), dv = new THREE.Vector3();
  function kazaBasla() { surucu.kok.updateWorldMatrix(true, false); surucu.kalca.getWorldPosition(dv); surucu.kok.getWorldQuaternion(dq); sahne.add(surucu.kok); surucu.kok.position.copy(dv); surucu.kok.quaternion.copy(dq); const v = Math.hypot(f.vx, f.vz); kaza = { t: 0, x: dv.x, y: dv.y, z: dv.z, vx: f.vx * .95, vy: Math.max(1.4, f.vy) + v * .05, vz: f.vz * .95, a: 0, w: Math.min(8, 1.5 + v * .28), yon: v > 1 ? Math.atan2(f.vx, f.vz) : f.yon }; bildir('Düştün', 1600); }
  function kazaAdim(dt) {
    const k = kaza; k.t += dt; k.vy -= 9.81 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.a += k.w * dt; const h = A.yukseklik(k.x, k.z) + .19;
    if (k.y < h) { k.y = h; if (k.vy < -2) k.vy *= -.22; else k.vy = 0; const v = Math.hypot(k.vx, k.vz), s = v > 0 ? Math.max(0, v - 8 * dt) / v : 0; k.vx *= s; k.vz *= s; if (v < 3.2) { const hed = Math.round((k.a - 1.57) / Math.PI) * Math.PI + 1.57; k.a += (hed - k.a) * Math.min(1, dt * 7); k.w = 0; } else k.w = v * .75; }
    surucu.kok.position.set(k.x, k.y, k.z); surucu.kok.rotation.set(k.a, k.yon, 0, 'YXZ'); surucu.savrul(k.t);
    if (k.t > 2.7) { f.kaldir(); don = [0, 0]; kaza = null; surucuTak(); kopyala(); onceki = { ...simdi }; kam.otur(f); }
  }

  // --- Gösterge ---
  const H = { hiz: $('#hiz'), vites: $('#vites'), ibre: $('#ibre') }; const yayUz = H.ibre.getTotalLength(); H.ibre.style.strokeDasharray = yayUz; let yaz = {};
  function gosterge() { const kd = f.kaldirma > .8; if (yaz.kd !== kd) $('#kaldirma').hidden = !(yaz.kd = kd); if (kd) $('#kaldirma').textContent = `Ön teker ${sayi(f.kaldirma, 1)} sn · ${tl(kazanc(f.kaldirma))}`; const v = Math.round(Math.abs(f.hiz) * 3.6); if (yaz.v !== v) H.hiz.textContent = yaz.v = v; const g = m.oran.length > 1 ? String(f.vites) : 'E'; if (yaz.g !== g) H.vites.textContent = yaz.g = g; const o = m.tip === 'elektrik' ? Math.abs(f.yuk) : Math.min(1, f.devir / m.kesici), q = Math.round(o * 100); if (yaz.o !== q) { yaz.o = q; H.ibre.style.strokeDashoffset = yayUz * (1 - o); H.ibre.classList.toggle('kirmizi', m.tip !== 'elektrik' && o > .92); } if (kayit.ayar.sayac && kalite.fps && yaz.f !== kalite.fps) { yaz.f = kalite.fps; $('#fps').textContent = `${Math.round(kalite.fps)} kare · ${boyutK.ad} · ${r.info.render.calls} çizim · ${Math.round(r.info.render.triangles / 1000)}k üçgen`; } }

  // --- Döngü ---
  let onceSon = 0; const ara = {}, kask = new THREE.Vector3();
  const fark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function kare(t) {
    requestAnimationFrame(kare); if (document.hidden) return; const dt = Math.min(.1, onceSon ? (t - onceSon) / 1000 : 1 / 60), ham = onceSon ? (t - onceSon) / 1000 : 0; onceSon = t; zaman += dt;
    if (durum === 'dur') return;
    if (durum === 'sur') {
      girdi.guncelle(dt, f); biriken = Math.min(biriken + dt, .1);
      while (biriken >= ADIM) { biriken -= ADIM; onceki = simdi; f.adim(); don[0] += f.w[0] * ADIM; don[1] += f.w[1] * ADIM; kopyala(); }
      const kv = dunya.koniAdim(f, dt); if (kv) ses.vur(.4 + kv / 25, 'koni'); olaylar(); if (kaza) kazaAdim(dt); ses.guncelle(f); efekt.guncelle(dt, f, m); gosterge(); kalite.kare(ham); if (f.hiz * 3.6 > kayit.rekor.hiz) kayit.rekor.hiz = f.hiz * 3.6;
    } else { for (let i = 0; i < 2; i++) f.adim(); f.olaylar.length = 0; kopyala(); onceki = simdi; }
    ciz(dt);
  }
  function ciz(dt) {
    const u = durum === 'sur' ? biriken / ADIM : 1; for (const k in simdi) ara[k] = onceki[k] + (simdi[k] - onceki[k]) * u; void fark;
    motorKok.position.set(ara.x, ara.y, ara.z); motorKok.rotation.set(-ara.egim, ara.yon, -ara.yatis); m3.guncelle([ara.c0, ara.c1], ara.d0, ara.d1, ara.dir);
    if (!kaza) {
      const mx = m.arazi, kaba = f.yuzey[1] !== 'asfalt', hz = Math.abs(f.hiz), dur = !m.dort && hz < 1.1 && !f.havada, sol = f.yatis > 0, ay = f.havada > .08 || (kaba && hz > 5 && Math.abs(f.yatis) < .38) || Math.abs(f.girdi.govde) > .5 ? (mx ? 1 : .55) : 0;
      ziplaV += (-zipla * 160 - ziplaV * 14) * dt; zipla = Math.max(-.16, Math.min(.12, zipla + ziplaV * dt)); sallan += dt * 2;
      const bc = mx && kaba && hz > 3 && Math.abs(f.yatis) > .42 && !f.havada ? .75 : 0;
      surucu.guncelle(m3, dt, { ayakta: ay, on: f.girdi.govde * .9 + (bc ? .5 : 0) - f.ivmeIleri * .015, yan: m.dort ? Math.max(-1, Math.min(1, f.ivmeYan * .13)) : (mx && kaba ? -.8 : .9) * Math.max(-1, Math.min(1, f.yatis * 1.3)), egil: !mx && hz > 20 ? Math.min(1, (hz - 20) / 9) : 0, bas: Math.max(-.5, Math.min(.5, f.kivrim * 4 + f.direksiyon * .5)), yatis: ara.yatis, bacak: dur ? [1, 0] : [sol ? bc : 0, sol ? 0 : bc], dur, zipla: zipla * .7 + (dur ? Math.sin(sallan) * .003 : 0) });
      f.egil = 1 - surucu.poz.egil * .12;
    }
    if (durum === 'menu') { menuAci += dt * .16; const g = innerWidth / innerHeight, R = g < 1 ? 5.2 : 3.7, a = ara.yon + menuAci; kam.k.position.set(ara.x + Math.sin(a) * R, ara.y + .45, ara.z + Math.cos(a) * R); kam.k.position.y = Math.max(kam.k.position.y, A.yukseklik(kam.k.position.x, kam.k.position.z) + .4); const sg = g < 1 ? 0 : -.75; kam.k.lookAt(ara.x + Math.cos(a) * sg, ara.y + (g < 1 ? -.75 : 0), ara.z - Math.sin(a) * sg); if (kam.k.fov !== 42) { kam.k.fov = 42; kam.k.updateProjectionMatrix(); } }
    else { if (kam.tur === 2 && !kaza) { motorKok.updateMatrixWorld(true); kask.set(0, .16, .12).applyMatrix4(surucu.kafa.matrixWorld); surucu.kafa.visible = false; } else surucu.kafa.visible = true; kam.guncelle(dt, f, kaza ? { ...ara, x: (ara.x + kaza.x) / 2, z: (ara.z + kaza.z) / 2 } : ara, A, kask); }
    if (durum === 'menu') surucu.kafa.visible = true;
    dunya.izle(ara.x, ara.y, ara.z); dunya.otZaman.value = zaman; dunya.otGuncelle(ara.x, ara.z, boyutK.ot); r.render(sahne, kam.k); void bak;
  }
  paraYaz(); motorSec(kayit.motor); kalite.sec(kayit.ayar.kalite); goster('menu'); r.compile(sahne, kam.k); ciz(.016); $('#yukleniyor').remove(); requestAnimationFrame(kare);
  window.__oyun = { f: () => f, r, kam, kalite, sur, koy, motorSec, kayit, modelYenile, paraYaz, A, dunya, ses, girdi, ciz, durum: () => durum };
}
// Yükleniyor yazısı ekrana çıksın diye bir kare bekle
requestAnimationFrame(() => setTimeout(kur, 0));

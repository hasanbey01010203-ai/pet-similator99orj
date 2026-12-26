const AD = 'cicek-moto-1';
const ILK = { surum: 1, motor: 'cg125', para: 0, aks: {}, ayar: { kalite: 'oto', vites: 'oto', yardim: '1', ses: .8, kamera: 0, sayac: false }, rekor: { atlayis: 0, hava: 0, hiz: 0, kaldirma: 0 } };
export function yukle() { const k = structuredClone(ILK); try { const v = JSON.parse(localStorage.getItem(AD)); if (v && v.surum === 1) { Object.assign(k.ayar, v.ayar); Object.assign(k.rekor, v.rekor); if (v.motor) k.motor = v.motor; if (Number.isFinite(v.para)) k.para = v.para; if (v.aks) k.aks = v.aks; } } catch { /* kayıt yok ya da kapalı */ } return k; }
export function kaydet(k) { try { localStorage.setItem(AD, JSON.stringify(k)); } catch { /* gizli sekme */ } }

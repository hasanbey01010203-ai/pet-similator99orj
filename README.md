# Çiçek Moto

Tarayıcıda çalışan 3 boyutlu motosiklet oyunu. `index.html` dosyasına çift tıklayınca ya da GitHub Pages'te açılır.

Oyun için gereken dosyalar: `index.html`, `oyun.css`, `oyun.js`.

## Geliştirme

- `npm install`, sonra `npm run build`: `src/` klasöründen `oyun.js` üretir. `src/` değişince yeniden çalıştırılmalı.
- `npm test`: fizik ölçümleri ve bütün parkuru dolaşan pilot.

## Yeni motor eklemek

1. `src/motorlar.js` tablosuna bir satır yaz (beygir, ağırlık, son hız, aktarma). Yazılmayan değer sınıftan gelir.
2. `src/govde/` içine gövde tarifi yaz ve `src/govde/index.js` dosyasına ekle.

## Durum

Aşama 1 bitti: deneme alanı, fizik, kamera, ses, dokunmatik ve klavye; Honda CG 125, Stark VARG MX, Yamaha Raptor 700R; aksesuarlar ve ön kaldırma kazancı.

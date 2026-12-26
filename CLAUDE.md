# Çiçek Moto: devir notu

Bu dosya projeyi devralan Claude içindir. Önce bunu, sonra `src/motorlar.js` ve `src/fizik.js` dosyalarını oku.

## Ne yapılıyor
Tarayıcıda çalışan, 3 boyutlu, açık dünyalı, Türkçe motosiklet oyunu. Telefon ve bilgisayar. Oyuncu eski bir Honda CG 125 ile başlar, para kazanır, Stark VARG'dan Ninja H2R'a kadar motor alır, parça ve egzoz değiştirir; şehirde, dağ yolunda, motokros ve yarış pistinde sürer.

Kullanıcı için en önemli üç şey: sürüş gerçek hissettirsin, motorlar gerçeğine benzesin, telefonda takılmasın. Çakışırsa telefonda akıcılık, bilgisayarda görüntü seçilir.

## Kullanıcının çalışma kuralları
- Kullanıcıyla Türkçe konuş. Soru sormadan ilerle, eksik yerde kararı kendin ver, aşama sonunda tek satırla yaz.
- Aşama aşama git; her aşama sonunda oyun oynanabilir olsun. Kullanıcı "devam" yazınca sıradakine geç.
- Kod eksiksiz olsun. Sığdırmak için özellik çıkarma, işi yeni aşamaya böl.
- Her aşamayı aç, oyna, konsola bak. Denemediğini açıkça yaz. Çalışan bir şeyi bozma.

## Aşamalar
1. **BİTTİ.** Deneme alanı, fizik, kamera, ses, dokunmatik, klavye; CG 125 ve VARG MX. Kullanıcı ayrıca istedi, eklendi: ATV (Raptor 700R), aksesuarlar, ön kaldırma süresine göre para, VARG'da daha iyi hızlanma.
2. **SIRADAKİ.** Garaj, satın alma, kayıt, kod ekranı, egzozlar ve parçalar.
3. Açık dünya.
4. Kalan motorlar, her seferinde 5-6 tane; sayı için kaliteyi düşürme.
5. Oyun modları ve görevler.
6. Görüntü, ses ve hız iyileştirmesi, sonra kullanıcının kontrol listesi.

**Eksik bilgi:** Kullanıcının ilk mesajı "## MOTORLAR" bölümünde "Son hız yazma" diye kesildi. 50 motorluk liste (sıra: beygir / sürüşe hazır ağırlık / son hız), sonrası ve kontrol listesi elimizde yok. Liste uydurma, kullanıcıdan iste. "Kod ekranı"nın ayrıntısı da kesilen kısımda olabilir.

## Teknik şartlar
- Three.js + WebGL2. Hem GitHub Pages'te hem `index.html`'e çift tıklayınca (file://) açılmalı. Bu yüzden ES modülü değil, esbuild ile tek klasik betik (`oyun.js`) üretilir.
- Three.js dışında dış dosya yok; model, doku ve ses kodla üretilir.
- Fizik 120 Hz sabit adım, kare hızından bağımsız.
- Hedef: bilgisayarda 60, orta telefonda en az 30 kare; düşünce kalite kendiliğinden iner.
- Ses SÜR düğmesiyle başlar; sekme gizlenince oyun ve ses durur. Kayıt localStorage'da (`cicek-moto-1`).

## Komutlar
```
npm install
npm run build   # src/ -> oyun.js ; src değişince ŞART, oyun.js depoya konur
npm test        # fizik ölçümleri + bütün parkuru dönen pilot (hepsi geçmeli)
```

## Dosyalar
| Dosya | İş |
|---|---|
| `src/motorlar.js` | Tek motor tablosu, sınıf varsayılanları, `motorHazirla` (tork ölçeği, hava direnci, yaylar tablodan türetilir) |
| `src/fizik.js` | Three.js'siz fizik: süspansiyon, birleşik kayma lastiği, yatış, ön kaldırma, düşme |
| `src/arazi.js` | Three.js'siz dünya verisi: yükseklik ızgarası, yüzey, engel, pist ve rampalar |
| `src/dunya.js` | Dünyanın görüntüsü: gökyüzü, zemin, yol, ağaç, eşya, koni, ot |
| `src/govde/yapi.js` | Parça takımı: `loft`, `panel`, `sac`, `boru`, `cubuk`, `kutu`, `torna`, `telliTeker`, `cikartma` |
| `src/govde/{cg125,varg,raptor}.js` | Gövde tarifleri |
| `src/motor3d.js` | Tarifi sahneye koyar; süspansiyon, direksiyon, teker. Tek ortak malzeme (`oz` = pürüz, metal, ışıma) |
| `src/aksesuar.js` | Aksesuar listesi; yerleri gövdenin `olcu` alanından okur |
| `src/surucu.js` | Eklemli sürücü, ters kinematik |
| `src/ses.js` | Önceden üretilen motor sesi döngüleri + rüzgâr, zemin, kayma |
| `src/{girdi,kamera,efekt,doku,kalite,kayit,main}.js` | Girdi, kamera, toz ve iz, dokular, kalite kademeleri, kayıt, ana döngü ve arayüz |

## Bilmen gerekenler
- Eksenler: +Y yukarı, +Z ileri, **+X sol**. `yon` ve `yatis` sola pozitif, `egim` burun yukarı pozitif. Oyuncu girdisi `yon` sağa pozitiftir.
- Gövde tarifi metre cinsindendir; arka aks z=0, ön aks z=dingil, zemin y=0.
- Yeni gövde `y.olcu` ve `y.amort` alanlarını doldurmalı (örnek: `cg125.js`). Aksesuarlar `jant, jantX, led, canta, bayrak, cicek` ister. Dört tekerli araçta ayrıca `y.dort` ve sınıfta `dort: true` gerekir.
- Son hız elle ayarlanmaz: hava direnci tablodaki `hiz` değerinden hesaplanır. Vites oranı kesicide o hıza yetmeli.
- Ön kaldırma kazancı `main.js` içindeki `kazanc`: `(20·sn + 2,5·sn²) × (2 − yardım)`; 0,8 sn'den kısa olanlar sayılmaz, düşünce para verilmez.
- Tarayıcı konsolunda `window.__oyun` test içindir.

## Bilinen eksikler
- Gerçek telefonda kare hızı ölçülmedi. Alanda yaklaşık 175 çizim çağrısı ve 325 bin üçgen var; açık dünyadan önce telefonda ölçülmeli.
- Ses kulakla dinlenmedi. iPhone, Safari ve oyun kolu denenmedi.
- Üç araç da baştan açık; fiyatlar tabloda (`fiyat`) ama satın alma yok.
- Beygir, ağırlık, son hız ve aktarma oranları yaklaşık; Raptor'unkiler internetten doğrulanmadı.
- `.github/workflows/pages.yml` başka bir projeyi (Pet Similator) başka daldan yayınlar. Kullanıcı onaylamadan değiştirme.

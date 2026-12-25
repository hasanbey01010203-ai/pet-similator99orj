# Yumakya

Tarayıcıda oynanan, kumaştan bir dünyada geçen 3D pet toplama oyunu. Petlerinle nesneleri kır, coin ve gem topla,
yumurta aç, 12 bölgeyi ve 4 gizli odayı keşfet. İsim, petler, haritalar, modeller, dokular, sesler ve müzik bu oyuna özgüdür;
hepsi kodla üretilir, dışarıdan dosya yüklenmez.

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu
npm run build    # tip denetimi + dist/ çıktısı
```

## Kontroller

| Tuş | İşlev |
| --- | --- |
| WASD / oklar, Boşluk | Yürü, zıpla |
| Fareyi sürükle, tekerlek | Kamera, yakınlaştırma |
| Nesneye tıkla | Petleri saldırt |
| M | Menü (petler, banka, ışınlanma, kodlar ve diğerleri) |
| E | Yumurta aç, kapı aç, makine/kiosk kullan |
| Q | Ücretsiz hoverboard |
| G | Coşku doluysa patlat (12 saniye 2 kat hasar) |
| Petine tıkla | Sev |
| F / B / R | Otomatik saldırı / en iyileri tak / Dev pete bin |
| P / V | Admin menüsü / uçma (yalnızca admin modu açıkken; Boşluk yükseltir, Shift alçaltır) |

Dokunmatik cihazlarda ekranda yürüme çubuğu ve zıplama düğmesi çıkar.

## Kodlar

`YUMAKYA`, `COIN100K`, `SANS`, `KOCAPET`, `DEVPET`, `ULUPET`, `SIR`

## Kod düzeni

- `src/data`: petler, dünyalar, yumurtalar, yükseltmeler, kodlar (denge ayarları burada)
- `src/store`: Zustand; `game.ts` LocalStorage'a kaydedilir, `ui.ts` geçicidir
- `src/game`: harita yerleşimi ve kare döngüsü (`runtime.ts` React dışındaki canlı durumdur)
- `src/three`: modeller, dokular, sahne
- `src/ui`: HUD ve menüler
- `src/audio`: Web Audio ses ve müzik üretimi

## Yumurta Meydanı ve banka

- Tüm bölge yumurtaları başlangıcın arkasındaki meydanda durur. Bölgesi açılmamış yumurta kilitlidir.
- Bankaya yatırılan coin dakikada bir faiz kazandırır; oyun kapalıyken en fazla 2 saatlik faiz işler. Seviye yükseldikçe faiz oranı ve pet kasası büyür.

## İçerik

- Başlangıçta üç petten biri seçilir; ekranın üstündeki ana görev (40 adım) sıradaki işi söyler, sarı ok ve ışık yerini gösterir.
- Her bölgede tırmanılan bir simge yapı, üç görev veren bir kasabalı ve 3 Gizli Yıldız vardır.
- Hoverboard yarışı, Sonsuz Kule, Şans Çarkı, günlük hediyeler ve görevler, başarılar, kıyafetler.
- Oynarken kendiliğinden başlayan beş etkinlik: Coin Yağmuru, Altın Dalgası, Piñata, Coin Hırsızı, Hediye Balonları.
- 12 bölge bitince Yeniden Doğuş kalıcı güç verir ve yolculuğu baştan açar.
- Oyun iki sekmede açılırsa son açılan sürer, önceki durur; kayıtlar karışmaz.

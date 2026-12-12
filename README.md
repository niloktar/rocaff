# ROCAFF

React Native ve Expo SDK 58 ile hazırlanmış Türkçe kahve sipariş uygulaması.

## Expo Go ile çalıştırma

Node.js 22.13+ veya 24.3+ ve Expo SDK 58 uyumlu Expo Go ile:

```sh
npm install
npm start
```

Bilgisayar ve telefon aynı ağa bağlıyken terminaldeki QR kodunu aç. Expo Go isterse Expo hesabınla oturum aç. Web önizlemesi için `npm run web` komutunu kullan.

## Uygulama akışı

- Karşılama ekranında cihazda bir hesap oluştur veya mevcut yerel hesabına giriş yap.
- Konuma izin verdiğinde örnek İstanbul şubeleri arasından en yakını seçilir. Şubeyi menüden veya sepetten değiştirebilirsin.
- Menüde kahveler arasında yatay kaydır. Kahve görseline dokunarak fincan ve kapaksız paket bardak arasında geç. Detaydan boyut, servis, laktozsuz süt (+₺15) ve kafeinsiz kahve (+₺20) seç. Ürün detayında ve sepette kazanacağın Ro-Coin tutarı görünür.
- Ödenen her ₺1 için 1,25 Ro-Coin birikir. Her 10 ücretli siparişte bir kahve hakkı otomatik yüklenir. 1.000 Ro-Coin biriktiğinde sepette ücretsiz kahve seçeneği açılır. Aynı bakiyeyi cüzdanda kahve hakkına çevirebilir veya bir etkinliğe rezervasyon yaptırabilirsin. TL seçeneği ₺800 tutarında şubede ödeme kaydı oluşturur.
- Bir arkadaşın davet kodunla aynı cihazda yeni hesap açtığında hesabın 100 Ro-Coin kazanır.

Uygulama yerel prototiptir. Hesaplar, yorumlar, sipariş geçmişi, puanlar ve rezervasyonlar AsyncStorage'da saklanır. Şubeler, puanları, etkinlik tarihleri ve fiyatlar örnek verilerdir. Gerçek sipariş iletimi, ödeme, sunucu tabanlı kimlik doğrulama ve cihazlar arası davet üretim entegrasyonu gerektirir.

## GitHub Pages

Web sürümü `https://niloktar.github.io/rocaff/` adresinden, `gh-pages` dalının kökünden yayınlanır. Yayın için web çıktısını şu komutla üret:

```sh
ROCAFF_WEB_BASE_URL=/rocaff npx expo export --platform web
```

Çıktıyı `gh-pages` dalının köküne yerleştir ve `.nojekyll` dosyasını koru.

# SesAl

YouTube video bağlantılarını toplu olarak MP3’e dönüştüren Türkçe Chrome eklentisi. Windows 10/11 x64 üzerinde çalışır. İşlemler bilgisayarda yapılır. Dosyalar **İndirilenler → SesAl** klasörüne kaydedilir.

## Windows’ta kurulum

GitHub’dan ZIP olarak indirip tamamını bir klasöre çıkart veya şu komutla klonla.

```powershell
git clone https://github.com/hemregulen/sesal.git
```

İki kurulumdan birini seç.

- **Kur.bat** — Çift tıkla. Kurulum, eklentiyi ayrı profilli Chrome for Testing içinde otomatik açar. Sonraki kullanımlarda masaüstündeki **SesAl** kısayolunu aç. Bu profil normal Chrome’daki oturumlarını içermez. Yeni bağlantılar eklemek için ana sayfayı açık tutabilir veya araç çubuğundaki eklentiler menüsünden SesAl’ı açabilirsin.
- **Chrome-Kur.bat** — Günlük Google Chrome profilini kullanmak istersen bunu çalıştır. Açılan `chrome://extensions` sayfasında **Geliştirici modu → Paketlenmemiş öğe yükle** seçeneğiyle `%LOCALAPPDATA%\SesAl\extension` klasörünü bir kez seç. Eklentiyi araç çubuğuna sabitleyebilirsin. [Chrome’un yükleme adımları](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) ve [komut satırı kısıtlaması](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/1-g8EFx2BBY).

İlk kurulum internet gerektirir. Yönetici yetkisi gerekmez. Kurulum, Node.js, yt-dlp ve FFmpeg araçlarını, otomatik seçenekte ayrıca Chrome for Testing’i indirir. İndirilen dosyaların SHA-256 değerlerini kontrol eder. Dosyalar `%LOCALAPPDATA%\SesAl` altında tutulur. Kaynak klasörü kurulumdan sonra taşıyabilirsin. Sürümler sabittir. Chrome for Testing kendini güncellemez. Bu profili indirme amacıyla kullan. Güncelleme için depodaki yeni sürümü çek, SesAl pencerelerini kapat, aynı kurulum dosyasını tekrar çalıştır. Normal Chrome’da eklenti kartındaki yenile düğmesine bas.

## Kullanım

1. YouTube video bağlantılarını yapıştır. Satır sonu, boşluk, virgül veya noktalı virgülle ayırabilirsin. Bir videoyu izlerken araç çubuğundaki SesAl simgesine tıklayıp **Sekmeyi ekle** seçeneğini de kullanabilirsin.
2. 128, 192 veya 320 kbps seç ve indirme düğmesine bas. Yüksek bit hızı kaynağın ses kalitesini artırmaz.
3. Kuyruğu izleyebilir, işi iptal edebilir, başarısız işi yeniden deneyebilir veya **Klasörü aç** ile dosyalarına gidebilirsin. Açılır pencereyi kapatsan da ilgili tarayıcı açık kaldığı sürece sıra ilerler. **Geçmişi temizle** dosyaları silmez.

Aynı anda en fazla 100 video sırada olabilir. Tekrarlanan video kimlikleri birleştirilir. Oynatma listesi içeren bir video bağlantısında yalnızca seçili video işlenir. Canlı yayınlar, tek başına oynatma listeleri, gizli veya giriş gerektiren videolar desteklenmez. YouTube bazı ağlarda erişimi sınırlayabilir. Yalnızca indirme iznin olan içeriklerde ve platformun koşullarına uygun şekilde kullan.

## Yerel yardımcı ve sorun giderme

Chrome, [Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) ile yalnızca bu eklentiye izin veren yardımcıyı başlatır. Yerel HTTP sunucusu açılmaz. Eklenti tüm sitelerde okuma izni istemez. Sekmeyi ekleme, eklentiyi açtığın sekmede çalışır. Bağlantı taslağı, bit hızı ve kuyruk tarayıcının yerel deposuna yazılır. İndirme için yt-dlp ilgili video kimliğiyle YouTube’a bağlanır. Tarayıcı çerezleri alınmaz.

- Yardımcı bulunamıyorsa aynı Windows kullanıcısında kurulumu tekrar çalıştır. Eklenti kimliği `mcleddebpabenkjckhpcdmmofailbacc` olmalıdır.
- Bir indirme başarısızsa hata satırını kontrol et. Disk alanını ve bağlantını doğrula. YouTube değişiklikleri yeni bir yt-dlp sürümü gerektirebilir.
- Kaldırmak için normal Chrome’dan SesAl’ı kaldır, ayrı tarayıcıyı kapat, masaüstündeki SesAl kısayolunu ve `%LOCALAPPDATA%\SesAl` klasörünü sil. Bu işlem ayrı profili de siler. Kayıt defterindeki `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.hemregulen.sesal` anahtarını kaldır. MP3’ler İndirilenler’de kalır.

## Test

Node.js 24 ile `node --test tests/core.test.mjs` komutunu çalıştır. `tests/windows.cjs`, temiz bir Windows test ortamında kurulan yardımcıya geçici olarak iki sessiz örnek verir ve MP3 bit hızını ffprobe ile doğrular. Testi günlük kurulum üzerinde çalıştırma.

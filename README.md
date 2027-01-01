# <img src="extension/48.png" width="36" alt=""> SesAl

[![Windows testleri](https://github.com/hemregulen/sesal/actions/workflows/windows.yml/badge.svg?branch=main)](https://github.com/hemregulen/sesal/actions/workflows/windows.yml)

SesAl, YouTube videolarını bilgisayarında MP3’e dönüştüren Türkçe bir Chrome eklentisidir. Tek seferde 100 bağlantıya kadar ekleyebilir, indirmeleri takip edebilir ve dosyalarını **İndirilenler → SesAl** klasöründe bulabilirsin.

**[Windows için ZIP indir](https://github.com/hemregulen/sesal/archive/refs/heads/main.zip)** · [Kurulum](#kurulum) · [Kullanım](#kullanım) · [Sorun giderme](#sorun-giderme)

## Kurulum

Windows 10 veya 11’in 64 bit (x64) sürümü ve internet bağlantısı gerekir. Kurulum mevcut Windows kullanıcısı için çalışır ve yönetici yetkisi gerektirmez.

1. [ZIP dosyasını indir](https://github.com/hemregulen/sesal/archive/refs/heads/main.zip) ve **Tümünü ayıkla** seçeneğiyle klasöre çıkar.
2. Çıkardığın klasörü aç ve aşağıdaki dosyalardan **birine** çift tıkla.

| Hangi tarayıcıyı kullanacaksın? | Çalıştırılacak dosya | İlk açılış |
| --- | --- | --- |
| SesAl için ayrı bir tarayıcı | [`Kur.bat`](Kur.bat) | Chrome for Testing kurulur ve eklenti otomatik açılır. Sonraki açılışlarda masaüstündeki **SesAl** kısayolunu kullan. |
| Kendi Google Chrome profilin | [`Chrome-Kur.bat`](Chrome-Kur.bat) | Yardımcı araçlar kurulur. Eklenti klasörünü bir kez seçmen gerekir. |

### Mevcut Chrome profiline ekleme

`Chrome-Kur.bat` çalıştıktan sonra [Chrome’un yerel eklenti yükleme adımlarını](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) izle.

1. `chrome://extensions` sayfasında **Geliştirici modu** seçeneğini aç.
2. **Paketlenmemiş öğe yükle** düğmesine bas.
3. Klasör seçicinin adres çubuğuna `%LOCALAPPDATA%\SesAl\extension` yazıp Enter’a bas ve klasörü seç.
4. Chrome’un uzantılar menüsünden **SesAl** simgesini araç çubuğuna sabitle.

> **Ayrı profil hakkında**  
> `Kur.bat` ile açılan Chrome for Testing, günlük Chrome oturumlarını ve çerezlerini kullanmaz. Tarayıcı sürümü kurulum betiğinde sabittir ve otomatik güncellenmez. Bu profili yalnızca SesAl için kullan.

<details>
<summary>Git ile kurulum</summary>

PowerShell’de aşağıdaki komutlar projeyi indirir ve ayrı profille başlatır. Mevcut Chrome profilin için son satırda `.\Chrome-Kur.bat` çalıştır.

```powershell
git clone https://github.com/hemregulen/sesal.git
cd sesal
.\Kur.bat
```

</details>

## Kullanım

1. **Video bağlantıları** alanına her satıra bir YouTube bağlantısı yapıştır. Boşluk, virgül ve noktalı virgül de kullanabilirsin. Açık videoyu eklemek için videonun bulunduğu sekmede SesAl simgesine tıkla ve **Sekmeyi ekle** düğmesine bas.
2. **128**, **192** veya **320 kbps** seç. Varsayılan değer 192 kbps’dir. Daha yüksek bit hızı dosya boyutunu artırır, kaynakta bulunmayan ses ayrıntılarını geri getirmez.
3. **MP3 olarak indir** düğmesine bas. SesAl aynı videonun tekrarlarını ayıklar ve videoları sırayla işler.
4. **Klasörü aç** ile MP3’lerine ulaş. **Geçmişi temizle** yalnızca kuyruk kayıtlarını kaldırır.

Açılır pencereyi kapatsan da tarayıcı açık kaldığı sürece indirmeler devam eder. Kuyruktaki bir işi iptal edebilir veya başarısız olanı yeniden deneyebilirsin.

**Desteklenen bağlantılar** arasında normal YouTube videoları, `youtu.be` kısa bağlantıları, Shorts ve YouTube Music video bağlantıları bulunur. Liste içeren bir video bağlantısında yalnızca seçili video indirilir. Tek başına oynatma listeleri, devam eden canlı yayınlar, gizli ve oturum açmayı gerektiren videolar desteklenmez.

Yalnızca indirme iznin olan içerikleri platformun koşullarına uygun şekilde indir.

## Sorun giderme

| Sorun | Çözüm |
| --- | --- |
| SesAl yardımcısına ulaşılamıyor | Kurulum dosyasını Chrome’u kullandığın Windows hesabında yeniden çalıştır. Eklenti kimliğinin `mcleddebpabenkjckhpcdmmofailbacc` olduğunu kontrol et. |
| Bağlantı geçersiz görünüyor | Kanal veya liste adresi yerine doğrudan video bağlantısını kullan. Geçersiz satırları düzelt veya sil. |
| YouTube doğrulama istiyor | Videonun oturum açmadan erişilebilir olduğunu kontrol et. YouTube ağ erişimini geçici olarak sınırladıysa daha sonra tekrar dene. |
| Dönüştürme başarısız oluyor | İndirilenler klasörünün yazma izinlerini ve boş disk alanını kontrol et. Sorun sürerse kurulumu güncelle. |

Sorun devam ederse [hata bildirimi aç](https://github.com/hemregulen/sesal/issues/new). Windows sürümünü, kullandığın kurulum dosyasını ve hata metnini ekle. Kişisel bilgilerini ve özel video bağlantılarını paylaşma.

## Kurulan araçlar ve gizlilik

[Kurulum betiği](setup/install.ps1), Node.js, yt-dlp ve FFmpeg araçlarını indirir. Otomatik kurulum ayrıca Chrome for Testing’i indirir. Betik indirdiği dosyaların SHA-256 değerlerini doğrular. Program dosyaları `%LOCALAPPDATA%\SesAl` altında tutulur.

| Chrome izni | Ne için kullanılır? |
| --- | --- |
| `activeTab` | **Sekmeyi ekle** ile etkin sekmedeki video bağlantısını almak için. |
| `storage` | Bağlantı taslağını, seçtiğin bit hızını ve kuyruğu tarayıcıda saklamak için. |
| `nativeMessaging` | Eklentiyi bilgisayarındaki [yerel yardımcıya](host/host.mjs) bağlamak için. |

[Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) bağlantısı için yerel HTTP sunucusu açılmaz. yt-dlp videoyu YouTube’dan alır, FFmpeg sesi bilgisayarında MP3’e dönüştürür. SesAl tarayıcı çerezlerini okumaz.

## Güncelleme ve kaldırma

**Güncellemek için** SesAl pencerelerini kapat. Yeni ZIP’i indirip çıkar veya klonladığın klasörde `git pull --ff-only` çalıştır. İlk kurulumda kullandığın BAT dosyasını yeniden çalıştır. Günlük Chrome profilinde `chrome://extensions` sayfasındaki SesAl kartından eklentiyi yenile.

**Kaldırmak için** aşağıdaki adımları izle.

1. Günlük Chrome profiline eklediysen SesAl’ı uzantılardan kaldır. Ayrı Chrome for Testing pencerelerini kapat.
2. Masaüstündeki **SesAl** kısayolunu ve `%LOCALAPPDATA%\SesAl` klasörünü sil. Bu işlem ayrı tarayıcı profilini de siler. İndirilenler’deki MP3’ler korunur.
3. Kayıt Defteri Düzenleyicisi’nde yalnızca `HKEY_CURRENT_USER\Software\Google\Chrome\NativeMessagingHosts\com.hemregulen.sesal` anahtarını kaldır.

## Geliştirme ve test

Node.js 24 ile proje klasöründe birim testlerini çalıştırabilirsin.

```sh
node --test tests/core.test.mjs
```

[Windows iş akışı](.github/workflows/windows.yml) temiz bir Windows ortamında kurulumu çalıştırır. [Uçtan uca test](tests/windows.cjs) eklentiden iki sessiz örneği sıraya ekler ve üretilen dosyaların 192 kbps MP3 olduğunu ffprobe ile doğrular. Test, kurulu yardımcıyı geçici olarak değiştirdiği için yalnızca ayrı bir test ortamında çalıştırılmalıdır.

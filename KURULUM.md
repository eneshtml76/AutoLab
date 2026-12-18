# AutoLab 1.2 RC1 • Windows

## Önce örnek garajı dene

1. ZIP dosyasının tamamını yeni bir klasöre çıkar. Eski projenin üzerine açma.
2. Node.js ve npm yüklü olmalı. Eski Vite sunucusunu Ctrl+C ile durdur.
3. DEMO.cmd dosyasını çift tıkla. İlk kurulumda npm paketleri internetten indirilir. Terminali açık tut.
4. Tarayıcıda **Örnek garajı aç** seçeneğine tıkla. Oturumdan çıkınca ya da sayfayı yenileyince örnek veriler sıfırlanır. Demo, kişisel hesabını veya veritabanını değiştirmez.
5. Sanayi & Servis → Parça takibi bölümünde kalemleri işaretle ve listeyi indir. Planla ile tarih, kilometre ve teklif ekle. Bir bakımı tamamlayınca maliyet giderlere geçer. Son bakım alanının dolması için gider açıklamasıyla parça adı birebir eşleşmelidir.

## Kendi hesabınla test

Yeni klasörü VS Code ile aç. İki terminali de DEMO.cmd ile aynı klasörde aç. Demo zaten çalışıyorsa yalnızca ilk terminal yeterli.

İlk terminal

```powershell
Set-Location .\AutoLab.Api
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

İkinci terminal

```powershell
Set-Location .\autolab-web
npm ci
npm run dev
```

http://localhost:5173 adresinden test hesabı oluştur. Bu klasör kendi SQLite dosyasını kullanır. Eski verilerin önceki proje klasöründe kalır. .NET 11 SDK ve dotnet-ef gereklidir.

## İsteğe bağlı olarak mevcut Git klonuna aktar

1. API ve Vite sunucularını Ctrl+C ile kapat. AutoLab-Clean klasörünü, özellikle AutoLab.Api altındaki SQLite dosyalarını ayrı bir yere yedekle. Kendi kaynak kodu değişikliklerini Git ile kaydet.
2. Arşivi ayrı bir klasöre aç. AutoLab.Api ve autolab-web klasörlerinin yanındaki bu KURULUM.md dosyasının olduğu dizini PowerShell'de aç.
3. Aşağıdaki komut kaynak dosyalarını mevcut klonun üzerine kopyalar. Kendi yerel değişikliklerin varsa önce farkları incele.

```powershell
$target = "$HOME\Desktop\AutoLab-Clean"
if (!(Test-Path "$target\.git") -or !(Test-Path ".\AutoLab.Api\Migrations\20261218210000_AddVehiclePhoto.cs")) { throw "Kaynak veya hedef klasör yanlış" }
$oldPreview = "$target\autolab-web\src\components\CarPreview.tsx"
if (Test-Path $oldPreview) {
  Move-Item -LiteralPath $oldPreview -Destination "$oldPreview.$(Get-Date -Format yyyyMMddHHmmss).bak" -ErrorAction Stop
}
robocopy . $target /E /XD .git node_modules bin obj dist /XF *.db *.db-* .env .env.*
if ($LASTEXITCODE -ge 8) { throw "Kopyalama başarısız" }
```

## Terminal 1

```powershell
Set-Location "$HOME\Desktop\AutoLab-Clean\AutoLab.Api"
dotnet build
if ($LASTEXITCODE -ne 0) { throw "Derleme hatası" }
dotnet ef database update
if ($LASTEXITCODE -ne 0) { throw "Migration hatası" }
dotnet run --no-launch-profile --urls http://localhost:5098
```

## Terminal 2

```powershell
Set-Location "$HOME\Desktop\AutoLab-Clean\autolab-web"
npm ci
npm run build
npm run dev
```

http://localhost:5173 adresinde giriş yapmadan Araç karşılaştır düğmesine bas. Varsayılan araçları değiştir. Katalog sayfası backend olmadan da çalışır.
Kayıtlı bir araç için Garajım → Düzenle → Fotoğraf yükle yolunu kullan. Kaydedip çıkış yap, yeniden gir ve fotoğrafı kontrol et. Plaka veya özel bilgi içermeyen görsel seç.

## Fotoğrafı düzenle

1. Modifiye laboratuvarında garajdaki aracını seç. Kendi fotoğrafın varsa öncelikle o gösterilir. Alternatif olarak “Başka fotoğrafta dene” ile geçici bir görsel aç.
2. Algılama tamamlanınca bir renk seç. Kaportanın gölgesiz bir bölümüne dokunarak renk örneğini değiştirebilirsin. Arka plan boyanırsa toleransı azalt. Camlar veya farlar için silgiyi, eksik kalan yerler için fırçayı kullan. Seçimi silerek kaportayı elle de boyayabilirsin.
3. Jant veya dış parçayı seçip merkezini fotoğraf üzerinde işaretle. Genişlik, yükseklik ve açıyı ayarla. Parçalar görsel deneme amaçlıdır. Uyum ve fiyatı serviste doğrula.
4. “Orijinali göster” ile kontrol et. “Renk ve listeyi kaydet” rengi ve katalog seçimlerini API'ye kaydeder. Elle yaptığın düzeltmeleri ve konumları korumak için PNG indir. Garajdaki orijinal fotoğraf değişmez.
5. Hazır fotoğrafları paylaşırken public/cars/CREDITS.txt içindeki lisans, sanatçı ve kaynak bilgilerini ekle. Değişiklikleri ve geçerli lisansı belirt.

## Sanayi ve karşılaştırma

- Sanayi ve servis → Teklif karşılaştır bölümünde aynı işlem için en çok dört teklif girebilirsin. Tutarları KDV dahil gir. Plana aktar, tarihi düzenle ve planı kaydet. Tamamlanan bakımın gerçek ödemesi servis geçmişinde görünür. Teklif taslakları sayfadan ayrıldığında silinir. Bu sürüm servisle iletişim kurmaz.
- Karşılaştırmada her araç kartından ilan fiyatı girebilirsin. İlan örnekleri Aralık 2026 tarihli. Model yılı, kilometre ve donanımı kontrol et. Fiyat farkının yüzdesi yüksek tutara göre hesaplanır.
- Önceki sürümden kopyalama sırasında artık kullanılmayan CarPreview.tsx varsa .bak uzantılı yedeğe taşınır. Yeni sürüm Three.js kullanmaz.

## Terminal 3

```powershell
Set-Location "$HOME\Desktop\AutoLab-Clean"
.\Test-Api.ps1
```

Betik test kullanıcıları ve örnek kayıtlar oluşturur. Yerel test için kullan.

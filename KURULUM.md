# AutoLab v0.4 — Windows kurulum ve GitHub geçmişini koruma

## Önemli

Eski AutoLab klasörlerini hemen silme. Yerel SQLite verilerinin ve henüz
GitHub'a göndermediğin değişikliklerin tek kopyası olabilir. Bu ZIP'te .git,
node_modules, bin, obj, veritabanı ve kullanıcıya ait test verileri yoktur.

## Tek güncel klasör oluştur

ZIP'i Masaüstüne aç. Masaüstünde AutoLab-v0.4 adlı klasörün içinde
AutoLab.Api ve autolab-web görünmeli. Eski API'yi durdur.

PowerShell:

```powershell
cd C:\Users\user\Desktop
git clone https://github.com/eneshtml76/AutoLab.git AutoLab-Clean
robocopy .\AutoLab-v0.4 .\AutoLab-Clean /E /XD .git node_modules bin obj dist /XF *.db *.db-*
cd AutoLab-Clean
git status --short
code -r .
```

Robocopy için 0–7 arasında dönüş kodları genellikle kopyalama hatası değildir;
8 ve üzeri hata bildirir. Bu komut mevcut Git geçmişini, tag ve release
bağlantılarını korur. GitHub'a henüz bir şey göndermez.

## Başlat

VS Code terminal 1:

```powershell
cd AutoLab.Api
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

Yeni terminal 2 (AutoLab-Clean kökünü aç):

```powershell
cd autolab-web
npm ci
npm run build
npm run dev
```

Tarayıcı: http://localhost:5173

Yeni, uydurma bir test hesabı oluştur. Garajdan araç ekle, gider kaydet,
ikinci aracı ekle ve performans karşılaştırmasını dene.

## Testler

API çalışırken üçüncü terminalde AutoLab-Clean klasöründen:

```powershell
.\Test-Api.ps1
```

Önce script içeriğini incele. Bu test yalnızca localhost üzerindeki API'ye
istek gönderir. Test kullanıcılarının yerel veritabanında kalabileceğini unutma.

GitHub'daki eski snapshot, ikinci migration'ı içermiyordu. Bu pakette mevcut
AddGarageEntries migration designer modelinden yeniden eşitlendi; yeni
migration üretmeden önce dotnet ef database update komutunu çalıştır.

Bu ZIP'i açtığında yeni yerel veritabanı kullanılır. Eski araç ve hesaplar
otomatik aktarılmaz. Yeni proje ve GitHub geçmişi doğrulanana kadar eski
klasörlerini ve veritabanı dosyalarını yedekle; henüz silme.

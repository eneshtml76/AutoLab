# AutoLab v0.5 — Kurulum

Bu ZIP bütün v0.4 kaynaklarını ve yeni modifiye bölümünü içerir.
Mevcut çalışan AutoLab-Clean klasörünü ve veritabanını silme.
API ve Vite sunucularını Ctrl+C ile durdur. SQLite dosyasını ayrı yere yedekle.

1. ZIP'i aç; içteki AutoLab-v0.5 klasörünü bul.
2. PowerShell'de doğru kaynak yolunu kullanarak GitHub'a bağlı klasöre kopyala.
   Örneğin ZIP Windows'un varsayılan yönteminde Downloads altında iç içe açıldıysa:

```powershell
robocopy "$HOME\Downloads\AutoLab-v0.5\AutoLab-v0.5" "$HOME\Desktop\AutoLab-Clean" /E /XD .git node_modules bin obj dist /XF *.db *.db-* .env .env.*
cd "$HOME\Desktop\AutoLab-Clean"
code -r .
```

Kaynak ve hedef yolunun gerçekten doğru olduğundan emin ol.
Bu komut veritabanına veya .git klasörüne dokunmaz.
Yeni migration mevcut v0.4 veritabanına bir tablo ekler.

Terminal 1:

```powershell
cd AutoLab.Api
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

Terminal 2:

```powershell
cd "$HOME\Desktop\AutoLab-Clean\autolab-web"
npm ci
npm run build
npm run dev
```

http://localhost:5173 adresini aç. Test hesabıyla giriş yap.
Honda Civic FC5 2017 aracını oluşturup Modifiye Laboratuvarı'na geç.
Parçaları seç, rengi değiştir, 3D aracı döndür, toplamı kontrol et ve kaydet.
Sayfayı yeniden açarak tasarımın saklandığını kontrol et.

API çalışırken kök klasörde üçüncü terminalde .\Test-Api.ps1 ile test et.
Bu geliştirme sürümünde gerçek kullanıcı bilgileri kullanma.
Backend derlemesi ve migration/doğrudan API testleri Windows üzerinde yapılmalıdır.

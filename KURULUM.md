# AutoLab v0.9 — Kurulum

Mevcut çalışan AutoLab-Clean klasörünü silme. API ve Vite sunucularını
Ctrl+C ile durdur ve SQLite veritabanını yedekle.

ZIP'i çıkart. İçindeki AutoLab-v0.9 klasöründen kaynak kodu mevcut GitHub
klonuna kopyala. Örnek (ZIP iç içe açıldıysa):

```powershell
robocopy "$HOME\Downloads\AutoLab-v0.9\AutoLab-v0.9" "$HOME\Desktop\AutoLab-Clean" /E /XD .git node_modules bin obj dist /XF *.db *.db-* .env .env.*
```

Yolları kontrol et; bu komut Git geçmişini ve veritabanını korur.
v0.9 yeni AddServicePlans migration dosyasını içerir; dotnet ef database update çalıştır.

Terminal 1:

```powershell
cd "$HOME\Desktop\AutoLab-Clean\AutoLab.Api"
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

http://localhost:5173 adresinde test hesabıyla giriş yap.
İki araç ekle. Performans laboratuvarında araçları seç, ağırlıkları gir,
karşılaştır. Ağırlıklar olmadan da karşılaştırmayı dene.
Garaj sıralamasını ve v0.5 modifiye ekranını kontrol et.
Sanayi ve servis ekranında bir plan oluştur, tarih/km hatırlatmasını kontrol et,
planı tamamla ve gerçek masrafın garaja bir kez eklendiğini gör. Gider analizlerini aç.

Terminal 3 (API çalışırken):

```powershell
cd "$HOME\Desktop\AutoLab-Clean"
.\Test-Api.ps1
```

Bu geliştirme sürümünde gerçek kişisel bilgileri kullanma.
Tüm testler başarılı olmadan GitHub Release oluşturma.

git status --short# AutoLab v0.2

C# / ASP.NET Core / .NET 11 / EF Core / SQLite

## Windows - VS Code

Bu paket, GitHub'daki v0.1 kodunun üzerine hazırlanmış bağımsız bir öğrenme kopyasıdır.
Mevcut proje klasörünü, migration dosyalarını veya veritabanlarını silme.
ZIP'i yeni bir klasöre aç ve VS Code ile aç.

Bu sürüm yeni bir `autolab-learning-v02.db` dosyası kullanır.
Eski kayıtlar otomatik taşınmaz. Her sürümün ilk kurulumu bağımsızdır.
İlk kurulumda migration dosyaları yerel .NET SDK ile üretilecek; ZIP içinde hazır migration yoktur.

PowerShell (proje kökünden):

```powershell
cd AutoLab.Api
dotnet --version
dotnet ef --version
dotnet build
dotnet ef migrations add InitialCreate
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

Yalnızca dotnet ef kurulu değilse, proje ile eşleşen sürümü yükle:
`dotnet tool install --global dotnet-ef --version 11.0.1`.
Migration oluşturma komutunu yalnızca ilk kurulumda çalıştır.
Test sırasında bir seferde tek API çalıştır.

İkinci PowerShell terminalini bu sürümün kök klasöründe aç:
```powershell
.\Test-Api.ps1
```
Bu script benzersiz iki yerel test hesabı oluşturur. Test kayıtları veritabanında kalır.
Erişim token'larını ekrana yazdırmaz. Gerçek şifre veya gerçek kişisel veri kullanma.

## Endpoints

| Method | URL | Not |
| --- | --- | --- |
| POST | /api/auth/register | Yeni kullanıcı |
| POST | /api/auth/login | Identity Bearer token |
| GET | /api/vehicles | Yalnızca kendi araçların |
| GET | /api/vehicles/{id} | Araç bilgileri |
| POST | /api/vehicles | Araç ekle |
| PUT | /api/vehicles/{id} | Aracın tüm alanlarını güncelle |
| DELETE | /api/vehicles/{id} | Araç sil |

Token gerektiren isteklerde Authorization: Bearer <accessToken> başlığı gönderilir.
Token yoksa 401; başka bir kullanıcıya ait araç kimliği istenirse 404 döner.
Bu seçim başka kullanıcıların kayıtlarının varlığını ifşa etmemek içindir.
UserId request body'sinden alınmaz, doğrulanmış kimlikten alınır.

## Öğrenme sırası

1. Models: verinin yapısı ve foreign key.
2. DTOs: gelen ve dönen API verileri; validation.
3. Data: DbContext ve EF Core.
4. Interfaces: sınıfların sözleşmeleri.
5. Repositories: sahiplik şartı içeren SQL sorguları.
6. Services: iş kuralları ve DTO mapping.
7. Controllers: HTTP endpoint ve yetkilendirme.
8. Program.cs: DI, Identity ve middleware.

## Güvenlik kapsamı

Yerel geliştirme örneğidir; internet üzerinde yayınlama.
Identity şifreleri hash'ler; Bearer token'ı standart JWT değildir.
Frontend için cookie tabanlı veya uygun standart kimlik doğrulama tasarımı,
HTTPS, email doğrulama, parola kurtarma, rate limiting, testler ve gizli
anahtar yönetimi ayrıca planlanmalıdır.

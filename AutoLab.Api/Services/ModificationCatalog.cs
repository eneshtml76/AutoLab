using AutoLab.Api.DTOs;
using AutoLab.Api.Models;

namespace AutoLab.Api.Services;

// Price research snapshot: 2026-12-17. No live stock or compatibility guarantee.
public static class ModificationCatalog
{
    private const string WrapUrl = "https://ppfboyakoruma.com.tr/arac-kaplama-fiyat-listesi/";

    public static IReadOnlyList<ModPartDto> For(Vehicle car)
    {
        var parts = new List<ModPartDto>();
        bool civic = car.Brand.Equals("Honda", StringComparison.OrdinalIgnoreCase) &&
            car.Model.Contains("Civic", StringComparison.OrdinalIgnoreCase) && car.Year >= 2016 && car.Year <= 2021;
        bool ix35 = car.Brand.Equals("Hyundai", StringComparison.OrdinalIgnoreCase) &&
            car.Model.Contains("ix35", StringComparison.OrdinalIgnoreCase) && car.Year >= 2010 && car.Year <= 2015;
        bool f30 = car.Brand.Equals("BMW", StringComparison.OrdinalIgnoreCase) &&
            car.Model.Contains("F30", StringComparison.OrdinalIgnoreCase) && car.Year >= 2012 && car.Year <= 2018;

        if (civic || f30)
            parts.Add(new("sedan-wrap", "Wrap", "Sedan komple renk değişimi folyo", 25000, 35000,
                "PPF Boya Koruma / 2026 sektör tahmini", WrapUrl, "Tahmini aralık; malzeme ve işçilik için teklif alın.", "wrap"));

        if (ix35)
            parts.Add(new("suv-wrap", "Wrap", "SUV komple renk değişimi folyo", 30000, 45000,
                "PPF Boya Koruma / 2026 sektör tahmini", WrapUrl, "Tahmini aralık; malzeme ve işçilik için teklif alın.", "wrap"));

        if (civic)
        {
            parts.Add(new("fc5-wheel-j7", "Wheels", "17 inç J7 ET40 çıkma jant takımı", 20400, 20400,
                "Arslan Jant Lastik", "https://www.arslanjantlastik.com/index.php/urun/5x1143-17-inc-j7-et40-honda-civic-fc5-jant-takimi-cjars511431763",
                "5x114.3. Dört jant, lastik ve montaj hariç. FC5 kasa ve ölçüler teyit edilmeli.", "silver"));
            parts.Add(new("fc5-wheel-j8", "Wheels", "17 inç J8 ET50 orijinal çıkma takım", 25400, 25400,
                "Arslan Jant Lastik", "https://www.arslanjantlastik.com/urun/5x1143-17-inc-j8-et50-orjinal-honda-civic-fc5-jant-takimi-cjars511431745",
                "İlan stokta olmayabilir. Ölçü, yük ve fren boşluğu kontrolü gerekir.", "dark"));
            parts.Add(new("fc5-spoiler", "Spoiler", "DTO Piano Black bagaj spoiler", 2585, 2585,
                "DRS Tuning", "https://drstuning.com/urun/honda-civic-fc5-dto-bagaj-ustu-spoiler-pianoblack-boyali-2016-2021",
                "2016–2021 FC5 sedan aday parçası. Montaj hariç.", "spoiler"));
            if (car.Year >= 2017 && car.Year <= 2018)
                parts.Add(new("fc5-skirt", "Body", "Modulo marşpiyel takımı", 2760, 2760,
                    "Paşa Tuning", "https://www.pasatuning.com.tr/Honda-Civic-FC5-2016-Sonrasi-Modulo-Marspiyel-Tak%C4%B1m%C4%B1-Plastik",
                    "2017–2018 FC5 aday parçası; boyasız, boya ve montaj hariç.", "skirt"));
        }

        if (f30)
            parts.Add(new("f30-spoiler", "Spoiler", "M Performance stil bagaj spoiler", 1599, 1599,
                "FS Tuning", "https://www.fstuningshop.com/urun/bmw-f30-bagaj-ustu-spoiler-m-performance-pianoblack-2012-2018",
                "2012–2018 F30; kasa ve montaj uyumunu doğrulayın.", "spoiler"));

        return parts;
    }
}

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
            parts.Add(new("sedan-wrap", "Wrap", "Full sedan wrap", 25000, 35000,
                "PPF Boya Koruma / 2026 estimate", WrapUrl, "Estimate. Ask for a quote including labour.", "wrap"));

        if (ix35)
            parts.Add(new("suv-wrap", "Wrap", "Full SUV wrap", 30000, 45000,
                "PPF Boya Koruma / 2026 estimate", WrapUrl, "Estimate. Ask for a quote including labour.", "wrap"));

        if (civic)
        {
            parts.Add(new("fc5-wheel-j7", "Wheels", "Used 17-inch J7 ET40 wheel set", 20400, 20400,
                "Arslan Wheels Lastik", "https://www.arslanjantlastik.com/index.php/urun/5x1143-17-inc-j7-et40-honda-civic-fc5-jant-takimi-cjars511431763",
                "5x114.3. Four rims only. Confirm FC5 fitment.", "silver"));
            parts.Add(new("fc5-wheel-j8", "Wheels", "Used original 17-inch J8 ET50 set", 25400, 25400,
                "Arslan Wheels Lastik", "https://www.arslanjantlastik.com/urun/5x1143-17-inc-j8-et50-orjinal-honda-civic-fc5-jant-takimi-cjars511431745",
                "Check stock, dimensions, load rating and brake clearance.", "dark"));
            parts.Add(new("fc5-spoiler", "Spoiler", "DTO Piano Black boot spoiler", 2585, 2585,
                "DRS Tuning", "https://drstuning.com/urun/honda-civic-fc5-dto-bagaj-ustu-spoiler-pianoblack-boyali-2016-2021",
                "For 2016–2021 FC5 sedans. Excludes installation.", "spoiler"));
            if (car.Year >= 2017 && car.Year <= 2018)
                parts.Add(new("fc5-skirt", "Body", "Modulo side skirts", 2760, 2760,
                    "Paşa Tuning", "https://www.pasatuning.com.tr/Honda-Civic-FC5-2016-Sonrasi-Modulo-Marspiyel-Tak%C4%B1m%C4%B1-Plastik",
                    "2017–2018 FC5. Paint and installation excluded.", "skirt"));
        }

        if (f30)
            parts.Add(new("f30-spoiler", "Spoiler", "M Performance stil boot spoiler", 1599, 1599,
                "FS Tuning", "https://www.fstuningshop.com/urun/bmw-f30-bagaj-ustu-spoiler-m-performance-pianoblack-2012-2018",
                "2012–2018 F30. Check fitment.", "spoiler"));

        return parts;
    }
}

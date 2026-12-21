using System.Text.Json;
using System.Text.Json.Serialization;
using AutoLab.Api.Models;

namespace AutoLab.Api.Services;

[Flags]
[JsonConverter(typeof(JsonStringEnumConverter<FuelGroup>))]
public enum FuelGroup
{
    None = 0, Petrol = 1, Diesel = 2, Hybrid = 4, Electric = 8, Lpg = 16,
    Combustion = Petrol | Diesel | Hybrid | Lpg,
    Electrified = Electric | Hybrid,
    All = Combustion | Electric
}

public sealed record Part(string Code, string Name, string Group, FuelGroup Fuels);

public static class MaintenanceCatalog
{
    public static IReadOnlyList<Part> Items { get; } = Load();

    private static IReadOnlyList<Part> Load()
    {
        using var file = typeof(MaintenanceCatalog).Assembly.GetManifestResourceStream("maintenance.json")
            ?? throw new InvalidOperationException("Missing maintenance catalogue.");
        return JsonSerializer.Deserialize<List<Part>>(file, JsonSerializerOptions.Web)!.AsReadOnly();
    }

    public static FuelGroup Parse(string value) =>
        value.Trim().Replace('İ', 'I').ToLowerInvariant() switch
        {
            "benzin" or "benzinli" or "petrol" or "gasoline" => FuelGroup.Petrol,
            "diesel" or "dizel" => FuelGroup.Diesel,
            "hybrid" or "hibrit" or "phev" or "hev" or "gasoline, electric" or "diesel, hybrid" => FuelGroup.Hybrid,
            "electric" or "ev" or "bev" or "elektrik" or "elektrikli" => FuelGroup.Electric,
            "lpg" or "benzin/lpg" or "benzin + lpg" or "petrol/lpg" => FuelGroup.Lpg,
            _ => FuelGroup.None
        };

    public static IEnumerable<Part> For(string fuel)
    {
        var group = Parse(fuel);
        return Items.Where(item => group == FuelGroup.None
            ? item.Fuels == FuelGroup.All
            : item.Fuels.HasFlag(group));
    }

    public static MaintenanceForecast Forecast(MaintenanceRule rule, int km, DateOnly today) =>
        MaintenanceService.AnalyzeMaintenance(km, rule.LastServiceKm, rule.IntervalKm,
            rule.LastServiceDate, rule.IntervalMonths, today);

    // The most depleted interval sets the score, so urgent work cannot be averaged away.
    public static double? Score(IEnumerable<MaintenanceForecast> forecasts) =>
        forecasts.Select(f => (double?)f.MaintenanceScore).Min();
}

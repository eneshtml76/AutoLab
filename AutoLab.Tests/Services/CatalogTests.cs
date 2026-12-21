using AutoLab.Api.Services;
using AutoLab.Api.Models;

namespace AutoLab.Tests.Services;

public class CatalogTests
{
    [Fact]
    public void CatalogHasUniqueStableCodes()
    {
        Assert.Equal(91, MaintenanceCatalog.Items.Count);
        Assert.Equal(91, MaintenanceCatalog.Items.Select(i => i.Code).Distinct().Count());
        Assert.All(MaintenanceCatalog.Items, i => Assert.NotEqual(FuelGroup.None, i.Fuels));
    }

    [Theory]
    [InlineData("Electric", "engine-oil", false)]
    [InlineData("Elektrik", "oil-filter", false)]
    [InlineData("EV", "traction-battery", true)]
    [InlineData("Gasoline", "spark-plugs", true)]
    [InlineData("Benzin", "lpg-filter", false)]
    [InlineData("Dizel", "glow-plugs", true)]
    [InlineData("Diesel", "spark-plugs", false)]
    [InlineData("Hybrid", "engine-oil", true)]
    [InlineData("Hibrit", "battery-cooling", true)]
    [InlineData("LPG", "lpg-filter", true)]
    [InlineData("Unknown", "engine-oil", false)]
    [InlineData("Unknown", "seat-belts", true)]
    public void FiltersByFuel(string fuel, string code, bool expected) =>
        Assert.Equal(expected, MaintenanceCatalog.For(fuel).Any(p => p.Code == code));

    [Fact]
    public void EmptyGarageHasNoScore() => Assert.Null(MaintenanceCatalog.Score([]));

    [Fact]
    public void OverdueItemCannotBeHiddenByFreshOne()
    {
        var today = new DateOnly(2026, 12, 19);
        var rule = new MaintenanceRule { LastServiceKm = 90000, IntervalKm = 10000,
            LastServiceDate = today.AddYears(-1).AddDays(-1), IntervalMonths = 12 };
        var old = MaintenanceCatalog.Forecast(rule, 90100, today);
        var fresh = MaintenanceService.AnalyzeMaintenance(90100, 90100, 10000);
        Assert.Equal(MaintenanceUrgency.Overdue, old.Urgency);
        Assert.Equal(0d, MaintenanceCatalog.Score([fresh, old]));
    }
}

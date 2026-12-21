using AutoLab.Api.DTOs;

namespace AutoLab.Api.Services;

public static class PerformanceService
{
    public static double? PerTonne(int value, int? weightKg)
        => weightKg is > 0 ? Math.Round(value * 1000.0 / weightKg.Value, 1) : null;

    private static PerformanceMetric Metric(string key, string label, string unit,
        double? first, double? second, bool lowerIsBetter = false)
    {
        string winner = "unknown";
        if (first.HasValue && second.HasValue)
        {
            if (first.Value == second.Value) winner = "tie";
            else if (lowerIsBetter ? first.Value < second.Value : first.Value > second.Value)
                winner = "first";
            else winner = "second";
        }
        return new(key, label, unit, first, second, lowerIsBetter, winner);
    }

    public static IReadOnlyList<PerformanceMetric> Compare(VehicleResponseDto first,
        VehicleResponseDto second, int? firstWeightKg, int? secondWeightKg) =>
    [
        Metric("power", "Engine power", "HP", first.Horsepower, second.Horsepower),
        Metric("torque", "Torque", "Nm", first.Torque, second.Torque),
        Metric("speed", "Maximum speed", "km/h", first.TopSpeed, second.TopSpeed),
        Metric("acceleration", "0–100 km/h", "s", first.Acceleration, second.Acceleration, true),
        Metric("powerWeight", "Power / weight", "HP/t", PerTonne(first.Horsepower, firstWeightKg), PerTonne(second.Horsepower, secondWeightKg)),
        Metric("torqueWeight", "Torque / weight", "Nm/t", PerTonne(first.Torque, firstWeightKg), PerTonne(second.Torque, secondWeightKg))
    ];
}

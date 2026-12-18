using System.ComponentModel.DataAnnotations;

namespace AutoLab.Api.DTOs;

public class PerformanceComparisonDto
{
    [Range(1, int.MaxValue)]
    public int FirstId { get; set; }
    [Range(1, int.MaxValue)]
    public int SecondId { get; set; }
    [Range(100, 10000)]
    public int? FirstWeightKg { get; set; }
    [Range(100, 10000)]
    public int? SecondWeightKg { get; set; }
}

public record PerformanceMetric(string Key, string Label, string Unit,
    double? First, double? Second, bool LowerIsBetter, string Winner);

using System.ComponentModel.DataAnnotations;

namespace AutoLab.Api.DTOs;

public class ServicePlanDto
{
    [Required, MaxLength(100)] public string Title { get; set; } = "";
    [MaxLength(100)] public string Workshop { get; set; } = "";
    [Required] public DateOnly? DueDate { get; set; }
    [Range(0, 10000000)] public int? DueOdometer { get; set; }
    [Range(typeof(decimal), "0", "100000000")] public decimal PartsCost { get; set; }
    [Range(typeof(decimal), "0", "100000000")] public decimal LaborCost { get; set; }
}

public class CompleteServiceDto
{
    [Required] public DateOnly? Date { get; set; }
    [Range(typeof(decimal), "0", "100000000")] public decimal ActualCost { get; set; }
    [Range(0, 10000000)] public int Odometer { get; set; }
}
public record ServicePlanResponse(int Id, int VehicleId, string Title, string Workshop,
    DateOnly DueDate, int? DueOdometer, decimal PartsCost, decimal LaborCost,
    decimal EstimatedTotal, bool Completed);

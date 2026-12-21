namespace AutoLab.Api.Models;

public sealed class MaintenanceRule
{
    public int VehicleId { get; set; }
    public Vehicle Vehicle { get; set; } = null!;
    public string Code { get; set; } = "";
    public int LastServiceKm { get; set; }
    public int IntervalKm { get; set; }
    public DateOnly? LastServiceDate { get; set; }
    public int? IntervalMonths { get; set; }
}

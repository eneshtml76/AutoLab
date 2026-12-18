namespace AutoLab.Api.Models;

public class ServicePlan
{
    public int Id { get; set; }
    public int VehicleId { get; set; }
    public Vehicle Vehicle { get; set; } = null!;
    public string Title { get; set; } = "";
    public string Workshop { get; set; } = "";
    public DateOnly DueDate { get; set; }
    public int? DueOdometer { get; set; }
    public decimal PartsCost { get; set; }
    public decimal LaborCost { get; set; }
    public bool Completed { get; set; }
}

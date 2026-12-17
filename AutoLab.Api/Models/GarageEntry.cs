namespace AutoLab.Api.Models;

public class GarageEntry
{
    public int Id { get; set; }

    public int VehicleId { get; set; }

    public Vehicle Vehicle { get; set; } = null!;

    public string Category { get; set; } = "";

    public string Description { get; set; } = "";

    public DateOnly Date { get; set; }

    public decimal Cost { get; set; }

    public int Odometer { get; set; }
}

namespace AutoLab.Api.Models;

// One saved configuration per vehicle. Ownership follows the Vehicle relation.
public class ModificationPlan
{
    public int Id { get; set; }
    public int VehicleId { get; set; }
    public Vehicle Vehicle { get; set; } = null!;
    public string Color { get; set; } = "#74263c";
    public string PartIdsJson { get; set; } = "[]";
}

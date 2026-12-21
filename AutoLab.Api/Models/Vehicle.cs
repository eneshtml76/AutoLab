namespace AutoLab.Api.Models;

public class Vehicle
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public ApplicationUser User { get; set; } = null!;
    public string Brand { get; set; } = "";
    public string Model { get; set; } = "";
    public int Year { get; set; }
    public int Horsepower { get; set; }
    public int Torque { get; set; }
    public int TopSpeed { get; set; }
    public double EngineDisplacement { get; set; }
    public double Acceleration { get; set; }
    public string FuelType { get; set; } = "";
    public string Transmission { get; set; } = "";
    public string Drivetrain { get; set; } = "";
    public int? CurrentKm { get; set; }
    public string? Photo { get; set; }
}


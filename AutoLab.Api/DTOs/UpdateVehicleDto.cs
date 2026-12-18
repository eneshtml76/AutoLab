using System.ComponentModel.DataAnnotations;

namespace AutoLab.Api.DTOs;

public class UpdateVehicleDto
{
    [Required]
    [MaxLength(50)]
    public string Brand { get; set; } = "";

    [Required]
    [MaxLength(100)]
    public string Model { get; set; } = "";

    [Range(1886, 2100)]
    public int Year { get; set; }

    [Range(1, 5000)]
    public int Horsepower { get; set; }

    [Range(1, 10000)]
    public int Torque { get; set; }

    [Range(1, 1000)]
    public int TopSpeed { get; set; }

    [Range(0, 30)]
    public double EngineDisplacement { get; set; }

    [Range(0.1, 100)]
    public double Acceleration { get; set; }

    [Required]
    public string FuelType { get; set; } = "";

    [Required]
    public string Transmission { get; set; } = "";

    [Required]
    public string Drivetrain { get; set; } = "";
    [MaxLength(400000)]
    [RegularExpression(@"^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$")]
    public string? Photo { get; set; }
}


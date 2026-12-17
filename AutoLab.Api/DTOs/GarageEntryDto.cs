using System.ComponentModel.DataAnnotations;

namespace AutoLab.Api.DTOs;

public class GarageEntryDto
{
    [Required]
    [RegularExpression("^(Fuel|Maintenance|Insurance)$")]
    public string Category { get; set; } = "";

    [Required]
    [MaxLength(250)]
    public string Description { get; set; } = "";

    [Required]
    public DateOnly? Date { get; set; }

    [Range(typeof(decimal), "0", "100000000")]
    public decimal Cost { get; set; }

    [Range(0, 10000000)]
    public int Odometer { get; set; }
}

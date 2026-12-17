using System.ComponentModel.DataAnnotations;

namespace AutoLab.Api.DTOs;

public class ModificationDto
{
    [Required, RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string Color { get; set; } = "#74263c";

    [Required]
    public List<string> PartIds { get; set; } = new();
}

public record ModPartDto(string Id, string Category, string Name, decimal MinPrice,
    decimal MaxPrice, string Source, string SourceUrl, string Note, string Visual);

using System.ComponentModel.DataAnnotations;
namespace AutoLab.Api.DTOs;

public class RegisterDto
{
    [Required, MaxLength(100)]
    public string FullName { get; set; } = "";

    [Required, EmailAddress, MaxLength(254)]
    public string Email { get; set; } = "";

    [Required, MinLength(12), MaxLength(128)]
    public string Password { get; set; } = "";
}


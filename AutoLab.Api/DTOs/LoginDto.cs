using System.ComponentModel.DataAnnotations;
namespace AutoLab.Api.DTOs;

public class LoginDto
{
    [Required, EmailAddress, MaxLength(254)]
    public string Email { get; set; } = "";

    [Required, MaxLength(128)]
    public string Password { get; set; } = "";
}


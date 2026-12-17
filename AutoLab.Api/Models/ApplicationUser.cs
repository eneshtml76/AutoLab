using Microsoft.AspNetCore.Identity;
namespace AutoLab.Api.Models;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = "";
    public List<Vehicle> Vehicles { get; set; } = new();
}


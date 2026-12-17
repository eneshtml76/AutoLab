using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using AutoLab.Api.Models;

namespace AutoLab.Api.Data;

public class AutoLabDbContext : IdentityDbContext<ApplicationUser>
{
    public AutoLabDbContext(
        DbContextOptions<AutoLabDbContext> options)
        : base(options)
    {
    }

    public DbSet<Vehicle> Vehicles => Set<Vehicle>();

    public DbSet<GarageEntry> GarageEntries => Set<GarageEntry>();
}

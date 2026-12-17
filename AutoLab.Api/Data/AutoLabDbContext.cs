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
    public DbSet<ModificationPlan> ModificationPlans => Set<ModificationPlan>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<ModificationPlan>().HasIndex(p => p.VehicleId).IsUnique();
        builder.Entity<ModificationPlan>().Property(p => p.Color).HasMaxLength(7);
        builder.Entity<ModificationPlan>().Property(p => p.PartIdsJson).HasMaxLength(2000);
    }
}

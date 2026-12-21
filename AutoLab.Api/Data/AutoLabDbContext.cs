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
    public DbSet<MaintenanceRule> MaintenanceRules => Set<MaintenanceRule>();

    public DbSet<GarageEntry> GarageEntries => Set<GarageEntry>();
    public DbSet<ModificationPlan> ModificationPlans => Set<ModificationPlan>();

    public DbSet<ServicePlan> ServicePlans => Set<ServicePlan>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<MaintenanceRule>().HasKey(r => new { r.VehicleId, r.Code });
        builder.Entity<ServicePlan>().Property(p => p.Title).HasMaxLength(100);
        builder.Entity<ServicePlan>().Property(p => p.Workshop).HasMaxLength(100);
        builder.Entity<ModificationPlan>().HasIndex(p => p.VehicleId).IsUnique();
        builder.Entity<ModificationPlan>().Property(p => p.Color).HasMaxLength(7);
        builder.Entity<ModificationPlan>().Property(p => p.PartIdsJson).HasMaxLength(2000);
    }
}

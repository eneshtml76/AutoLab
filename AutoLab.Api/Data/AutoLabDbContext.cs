using Microsoft.EntityFrameworkCore;
using AutoLab.Api.Models;

namespace AutoLab.Api.Data;

public class AutoLabDbContext : DbContext
{
    public AutoLabDbContext(
        DbContextOptions<AutoLabDbContext> options)
        : base(options)
    {
    }

    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
}
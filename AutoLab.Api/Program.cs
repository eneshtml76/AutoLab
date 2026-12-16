using Microsoft.EntityFrameworkCore;
using AutoLab.Api.Data;
using AutoLab.Api.Interfaces;
using AutoLab.Api.Repositories;
using AutoLab.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();

// Database
builder.Services.AddDbContext<AutoLabDbContext>(options =>
{
    options.UseSqlite("Data Source=autolab.db");
});

// Dependency Injection
builder.Services.AddScoped<IVehicleRepository, VehicleRepository>();
builder.Services.AddScoped<IVehicleService, VehicleService>();

var app = builder.Build();

// Database Initialization
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider
        .GetRequiredService<AutoLabDbContext>();

    context.Database.EnsureCreated();
}

// Endpoints
app.MapControllers();

app.Run();
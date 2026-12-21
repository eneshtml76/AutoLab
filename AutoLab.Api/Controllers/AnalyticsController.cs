using System.Security.Claims;
using AutoLab.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/analytics")]
public class AnalyticsController(AutoLabDbContext context) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(int year)
    {
        if (year < 1900 || year > 2100) return BadRequest(new { message = "Invalid year." });
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var start = new DateOnly(year, 1, 1);
        var end = start.AddYears(1);
        var entries = await context.GarageEntries.AsNoTracking()
            .Where(e => e.Vehicle.UserId == userId && e.Date >= start && e.Date < end)
            .Select(e => new { e.Date, e.Category, e.Cost, e.VehicleId }).ToListAsync();
        var cars = await context.Vehicles.AsNoTracking().Where(v => v.UserId == userId)
            .Select(v => new { v.Id, v.Brand, v.Model }).ToListAsync();
        var months = Enumerable.Range(1, 12).Select(month => new {
            month, total = entries.Where(e => e.Date.Month == month).Sum(e => e.Cost)
        });
        return Ok(new {
            year, currency = "TRY", total = entries.Sum(e => e.Cost), count = entries.Count,
            months, categories = new[] {"Fuel", "Maintenance", "Insurance"}.Select(category => new {
                category, total = entries.Where(e => e.Category == category).Sum(e => e.Cost)
            }),
            vehicles = cars.Select(car => new {
                id = car.Id, name = car.Brand + " " + car.Model,
                total = entries.Where(e => e.VehicleId == car.Id).Sum(e => e.Cost)
            }).OrderByDescending(v => v.total)
        });
    }
}

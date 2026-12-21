using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using AutoLab.Api.Data;
using AutoLab.Api.Models;
using AutoLab.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutoLab.Api.Controllers;

public sealed record ScheduleInput(
    [Required, Range(0, 9999999)] int? LastServiceKm,
    [Required, Range(1, 1000000)] int? IntervalKm,
    DateOnly? LastServiceDate,
    [Range(1, 600)] int? IntervalMonths);

public sealed record MaintenanceInput(
    [Required, Range(0, 9999999)] int? CurrentKm,
    string? Code,
    ScheduleInput? Schedule);

[Authorize]
[ApiController]
[Route("api/vehicles/{vehicleId:int}/maintenance")]
public sealed class MaintenanceController(AutoLabDbContext db) : ControllerBase
{
    private Task<Vehicle?> Find(int vehicleId)
    {
        string user = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return db.Vehicles.SingleOrDefaultAsync(v => v.Id == vehicleId && v.UserId == user);
    }

    private async Task<int> RecordedKm(int vehicleId) =>
        await db.GarageEntries.Where(e => e.VehicleId == vehicleId)
            .MaxAsync(e => (int?)e.Odometer) ?? 0;

    [HttpGet]
    public async Task<IActionResult> Read(int vehicleId)
    {
        var car = await Find(vehicleId);
        if (car is null) return NotFound();
        var km = Math.Max(car.CurrentKm ?? 0, await RecordedKm(vehicleId));
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var allowed = MaintenanceCatalog.For(car.FuelType).Select(p => p.Code).ToHashSet();
        var rules = await db.MaintenanceRules.AsNoTracking().Where(r => r.VehicleId == vehicleId).ToListAsync();
        var forecasts = rules.Where(r => allowed.Contains(r.Code))
            .Select(r => (Rule: r, Forecast: MaintenanceCatalog.Forecast(r, km, today))).ToList();
        var tracked = forecasts.Select(pair =>
        {
            var (r, f) = pair;
            return new { r.Code, r.LastServiceKm, r.IntervalKm, r.LastServiceDate, r.IntervalMonths,
                f.NextServiceKm, f.RemainingKm, f.NextServiceDate, f.RemainingDays,
                urgency = f.Urgency.ToString(), f.MaintenanceScore };
        }).OrderBy(r => r.MaintenanceScore).ThenBy(r => r.RemainingKm).ToList();
        return Ok(new { currentKm = km, today, allowed, tracked,
            fuel = MaintenanceCatalog.Parse(car.FuelType).ToString(),
            score = MaintenanceCatalog.Score(forecasts.Select(p => p.Forecast)) });
    }

    [HttpPut]
    public async Task<IActionResult> Save(int vehicleId, MaintenanceInput input)
    {
        var car = await Find(vehicleId);
        if (car is null) return NotFound();
        var km = input.CurrentKm!.Value;
        if (km < Math.Max(car.CurrentKm ?? 0, await RecordedKm(vehicleId)))
            return BadRequest(new { message = "Mileage cannot be lower than the recorded odometer." });
        if ((input.Code is null) != (input.Schedule is null))
            return BadRequest(new { message = "Supply both the item code and its schedule." });
        if (input.Schedule is { } s)
        {
            if (!MaintenanceCatalog.For(car.FuelType).Any(p => p.Code == input.Code))
                return BadRequest(new { message = "This item is unavailable for the selected fuel type." });
            var rule = await db.MaintenanceRules.FindAsync(vehicleId, input.Code);
            if (rule is null)
            {
                rule = new MaintenanceRule { VehicleId = vehicleId, Code = input.Code! };
                db.MaintenanceRules.Add(rule);
            }
            rule.LastServiceKm = s.LastServiceKm!.Value;
            rule.IntervalKm = s.IntervalKm!.Value;
            rule.LastServiceDate = s.LastServiceDate;
            rule.IntervalMonths = s.IntervalMonths;
            try { MaintenanceCatalog.Forecast(rule, km, DateOnly.FromDateTime(DateTime.UtcNow)); }
            catch (ArgumentException)
            {
                return BadRequest(new { message = "Check the service mileage, date and interval. Date and months must be supplied together." });
            }
        }
        car.CurrentKm = km;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{code}")]
    public async Task<IActionResult> Delete(int vehicleId, string code)
    {
        var user = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        int count = await db.MaintenanceRules.Where(r => r.VehicleId == vehicleId
            && r.Vehicle.UserId == user && r.Code == code).ExecuteDeleteAsync();
        return count == 0 ? NotFound() : NoContent();
    }
}

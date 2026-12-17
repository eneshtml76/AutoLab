using AutoLab.Api.Data;
using AutoLab.Api.DTOs;
using AutoLab.Api.Models;
using AutoLab.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/vehicles/{vehicleId:int}/modifications")]
public class ModificationController(AutoLabDbContext context) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public async Task<IActionResult> Get(int vehicleId)
    {
        var car = await context.Vehicles.AsNoTracking()
            .SingleOrDefaultAsync(v => v.Id == vehicleId && v.UserId == UserId);
        if (car is null) return NotFound();

        var catalog = ModificationCatalog.For(car);
        var saved = await context.ModificationPlans.AsNoTracking()
            .SingleOrDefaultAsync(p => p.VehicleId == vehicleId && p.Vehicle.UserId == UserId);
        List<string> ids = saved is null ? [] : JsonSerializer.Deserialize<List<string>>(saved.PartIdsJson) ?? [];
        var selected = catalog.Where(p => ids.Contains(p.Id)).ToList();
        return Ok(new { color = saved?.Color ?? "#74263c", partIds = selected.Select(p => p.Id),
            catalog, saved = saved != null, priceDate = "2026-12-17",
            totalMin = selected.Sum(p => p.MinPrice), totalMax = selected.Sum(p => p.MaxPrice) });
    }

    [HttpPut]
    public async Task<IActionResult> Save(int vehicleId, ModificationDto dto)
    {
        var car = await context.Vehicles.SingleOrDefaultAsync(v => v.Id == vehicleId && v.UserId == UserId);
        if (car is null) return NotFound();

        var catalog = ModificationCatalog.For(car);
        var selected = catalog.Where(p => dto.PartIds.Contains(p.Id)).ToList();
        if (dto.PartIds.Count > 12 || selected.Count != dto.PartIds.Count || selected.GroupBy(p => p.Category).Any(g => g.Count() > 1))
            return BadRequest(new { message = "Parça seçimi geçersiz veya aynı kategoriden birden fazla ürün seçilmiş." });

        var plan = await context.ModificationPlans.SingleOrDefaultAsync(p => p.VehicleId == vehicleId && p.Vehicle.UserId == UserId);
        if (plan is null)
        {
            plan = new ModificationPlan { VehicleId = vehicleId };
            context.ModificationPlans.Add(plan);
        }
        plan.Color = dto.Color;
        plan.PartIdsJson = JsonSerializer.Serialize(selected.Select(p => p.Id));
        await context.SaveChangesAsync();
        return Ok(new { totalMin = selected.Sum(p => p.MinPrice), totalMax = selected.Sum(p => p.MaxPrice) });
    }
}

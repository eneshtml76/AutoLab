using System.Security.Claims;
using AutoLab.Api.Data;
using AutoLab.Api.DTOs;
using AutoLab.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/vehicles/{vehicleId:int}/service-plans")]
public class ServicePlansController(AutoLabDbContext context) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private IQueryable<ServicePlan> Owned(int vehicleId) => context.ServicePlans
        .Where(p => p.VehicleId == vehicleId && p.Vehicle.UserId == UserId);
    private static ServicePlanResponse Map(ServicePlan p) => new(p.Id, p.VehicleId, p.Title,
        p.Workshop, p.DueDate, p.DueOdometer, p.PartsCost, p.LaborCost,
        p.PartsCost + p.LaborCost, p.Completed);

    [HttpGet]
    public async Task<IActionResult> List(int vehicleId)
    {
        if (!await context.Vehicles.AnyAsync(v => v.Id == vehicleId && v.UserId == UserId)) return NotFound();
        var plans = await Owned(vehicleId).AsNoTracking().OrderBy(p => p.DueDate).ToListAsync();
        return Ok(plans.Select(Map));
    }

    [HttpPost]
    public async Task<IActionResult> Create(int vehicleId, ServicePlanDto dto)
    {
        if (!await context.Vehicles.AnyAsync(v => v.Id == vehicleId && v.UserId == UserId)) return NotFound();
        if (dto.PartsCost + dto.LaborCost > 100000000m) return BadRequest(new { message = "Total cost exceeds the limit." });
        var plan = new ServicePlan { VehicleId = vehicleId, Title = dto.Title.Trim(), Workshop = dto.Workshop.Trim(),
            DueDate = dto.DueDate!.Value, DueOdometer = dto.DueOdometer,
            PartsCost = dto.PartsCost, LaborCost = dto.LaborCost };
        context.ServicePlans.Add(plan);
        await context.SaveChangesAsync();
        return CreatedAtAction(nameof(List), new { vehicleId }, Map(plan));
    }

    [HttpPost("{id:int}/complete")]
    public async Task<IActionResult> Complete(int vehicleId, int id, CompleteServiceDto dto)
    {
        // Atomic state transition and expense insertion: both succeed or both roll back.
        await using var transaction = await context.Database.BeginTransactionAsync();
        var plan = await Owned(vehicleId).AsNoTracking().SingleOrDefaultAsync(p => p.Id == id);
        if (plan is null) return NotFound();
        if (plan.Completed) return Conflict(new { message = "Service already completed." });
        var updated = await Owned(vehicleId).Where(p => p.Id == id && !p.Completed)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Completed, true));
        if (updated != 1) return Conflict(new { message = "Service status has changed." });
        context.GarageEntries.Add(new GarageEntry {
            VehicleId = vehicleId, Category = "Maintenance", Description = plan.Title,
            Date = dto.Date!.Value, Cost = dto.ActualCost, Odometer = dto.Odometer
        });
        await context.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int vehicleId, int id)
    {
        var deleted = await Owned(vehicleId).Where(p => p.Id == id && !p.Completed).ExecuteDeleteAsync();
        if (deleted == 1) return NoContent();
        return await Owned(vehicleId).AnyAsync(p => p.Id == id)
            ? Conflict(new { message = "Completed plans cannot be deleted." }) : NotFound();
    }
}

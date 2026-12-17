using System.Security.Claims;
using AutoLab.Api.DTOs;
using AutoLab.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/vehicles/{vehicleId:int}/garage")]
public class GarageController : ControllerBase
{
    private readonly GarageService _service;

    public GarageController(GarageService service)
    {
        _service = service;
    }

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public IActionResult GetAll(int vehicleId)
    {
        var entries = _service.GetAll(vehicleId, CurrentUserId);

        if (entries == null)
        {
            return NotFound();
        }

        return Ok(entries);
    }
    [HttpPost]
    public IActionResult Create(int vehicleId, GarageEntryDto dto)
    {
        var entry = _service.Add(vehicleId, CurrentUserId, dto);

        if (entry == null)
        {
            return NotFound();
        }

        return CreatedAtAction(
            nameof(GetAll),
            new { vehicleId },
            entry
        );
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int vehicleId, int id, GarageEntryDto dto)
    {
        bool result = _service.Update(vehicleId, id, CurrentUserId, dto);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int vehicleId, int id)
    {
        bool result = _service.Delete(vehicleId, id, CurrentUserId);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }
    [HttpGet("summary")]
    public IActionResult Summary(int vehicleId)
    {
        var entries = _service.GetAll(vehicleId, CurrentUserId);

        if (entries == null)
        {
            return NotFound();
        }

        return Ok(new
        {
            Currency = "TRY",

            TotalCost = entries.Sum(e => e.Cost),

            FuelCost = entries
                .Where(e => e.Category == "Fuel")
                .Sum(e => e.Cost),

            MaintenanceCost = entries
                .Where(e => e.Category == "Maintenance")
                .Sum(e => e.Cost),

            InsuranceCost = entries
                .Where(e => e.Category == "Insurance")
                .Sum(e => e.Cost),

            EntryCount = entries.Count
        });
    }
}

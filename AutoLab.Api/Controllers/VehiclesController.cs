using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using AutoLab.Api.DTOs;
using AutoLab.Api.Interfaces;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/vehicles")]
public class VehiclesController : ControllerBase
{
    private readonly IVehicleService _service;
    private string CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    public VehiclesController(IVehicleService service)
    {
        _service = service;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_service.GetAll(CurrentUserId));
    }

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var vehicle = _service.GetById(id, CurrentUserId);

        if (vehicle == null)
        {
            return NotFound();
        }

        return Ok(vehicle);
    }

    [HttpPost]
    public IActionResult Create(CreateVehicleDto dto)
    {
        var vehicle = _service.AddVehicle(dto, CurrentUserId);

        return CreatedAtAction(
            nameof(GetById),
            new { id = vehicle.Id },
            vehicle
        );
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, UpdateVehicleDto dto)
    {
        bool result = _service.UpdateVehicle(id, dto, CurrentUserId);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        bool result = _service.DeleteVehicle(id, CurrentUserId);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }
}

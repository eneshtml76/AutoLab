using Microsoft.AspNetCore.Mvc;
using AutoLab.Api.DTOs;
using AutoLab.Api.Interfaces;

namespace AutoLab.Api.Controllers;

[ApiController]
[Route("api/vehicles")]
public class VehiclesController : ControllerBase
{
    private readonly IVehicleService _service;

    public VehiclesController(IVehicleService service)
    {
        _service = service;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_service.GetAll());
    }

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var vehicle = _service.GetById(id);

        if (vehicle == null)
        {
            return NotFound();
        }

        return Ok(vehicle);
    }

    [HttpPost]
    public IActionResult Create(CreateVehicleDto dto)
    {
        var vehicle = _service.AddVehicle(dto);

        return CreatedAtAction(
            nameof(GetById),
            new { id = vehicle.Id },
            vehicle
        );
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, UpdateVehicleDto dto)
    {
        bool result = _service.UpdateVehicle(id, dto);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        bool result = _service.DeleteVehicle(id);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }
}
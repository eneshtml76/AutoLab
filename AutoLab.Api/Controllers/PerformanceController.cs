using System.Security.Claims;
using AutoLab.Api.DTOs;
using AutoLab.Api.Interfaces;
using AutoLab.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoLab.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/performance")]
public class PerformanceController(IVehicleService vehicles) : ControllerBase
{
    [HttpPost("compare")]
    public IActionResult Compare(PerformanceComparisonDto dto)
    {
        if (dto.FirstId == dto.SecondId)
            return BadRequest(new { message = "Select two different vehicles." });

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var first = vehicles.GetById(dto.FirstId, userId);
        var second = vehicles.GetById(dto.SecondId, userId);
        if (first is null || second is null) return NotFound();

        return Ok(new
        {
            first, second,
            dto.FirstWeightKg, dto.SecondWeightKg,
            metrics = PerformanceService.Compare(first, second, dto.FirstWeightKg, dto.SecondWeightKg)
        });
    }
}

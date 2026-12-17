using AutoLab.Api.Data;
using AutoLab.Api.DTOs;
using AutoLab.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutoLab.Api.Services;

public class GarageService
{
    private readonly AutoLabDbContext _context;

    public GarageService(AutoLabDbContext context)
    {
        _context = context;
    }

    private bool OwnsVehicle(int vehicleId, string userId)
    {
        return _context.Vehicles.Any(v =>
            v.Id == vehicleId &&
            v.UserId == userId);
    }

    public GarageEntryResponseDto? Add(
        int vehicleId,
        string userId,
        GarageEntryDto dto)
    {
        if (!OwnsVehicle(vehicleId, userId))
        {
            return null;
        }

        var entry = new GarageEntry
        {
            VehicleId = vehicleId,
            Category = dto.Category,
            Description = dto.Description,
            Date = dto.Date!.Value,
            Cost = dto.Cost,
            Odometer = dto.Odometer
        };

        _context.GarageEntries.Add(entry);
        _context.SaveChanges();

        return new GarageEntryResponseDto(
            entry.Id,
            entry.VehicleId,
            entry.Category,
            entry.Description,
            entry.Date,
            entry.Cost,
            entry.Odometer
        );



    }
    public List<GarageEntryResponseDto>? GetAll(
    int vehicleId,
    string userId)
    {
        if (!OwnsVehicle(vehicleId, userId))
        {
            return null;
        }

        return _context.GarageEntries
            .Where(e => e.VehicleId == vehicleId && e.Vehicle.UserId == userId)
            .OrderByDescending(e => e.Date)
            .Select(e => new GarageEntryResponseDto(
                e.Id,
                e.VehicleId,
                e.Category,
                e.Description,
                e.Date,
                e.Cost,
                e.Odometer
            ))
            .ToList();
    }
    public bool Delete(int vehicleId, int id, string userId)
    {
        var entry = _context.GarageEntries
            .FirstOrDefault(e =>
                e.Id == id &&
                e.VehicleId == vehicleId &&
                e.Vehicle.UserId == userId);

        if (entry == null)
        {
            return false;
        }

        _context.GarageEntries.Remove(entry);
        _context.SaveChanges();

        return true;
    }
    public bool Update(
        int vehicleId,
        int id,
        string userId,
        GarageEntryDto dto)
    {
        var entry = _context.GarageEntries
            .FirstOrDefault(e =>
                e.Id == id &&
                e.VehicleId == vehicleId &&
                e.Vehicle.UserId == userId);

        if (entry == null)
        {
            return false;
        }

        entry.Category = dto.Category;
        entry.Description = dto.Description;
        entry.Date = dto.Date!.Value;
        entry.Cost = dto.Cost;
        entry.Odometer = dto.Odometer;

        _context.SaveChanges();

        return true;
    }
}


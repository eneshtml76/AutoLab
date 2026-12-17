using AutoLab.Api.Data;
using AutoLab.Api.Models;
using AutoLab.Api.Interfaces;

namespace AutoLab.Api.Repositories;

public class VehicleRepository : IVehicleRepository
{
    private readonly AutoLabDbContext _context;

    public VehicleRepository(AutoLabDbContext context)
    {
        _context = context;
    }

    public List<Vehicle> GetAll(string userId)
    {
        return _context.Vehicles.Where(v => v.UserId == userId).ToList();
    }

    public Vehicle? GetById(int id, string userId)
    {
        return _context.Vehicles.SingleOrDefault(v => v.Id == id && v.UserId == userId);
    }

    public void Add(Vehicle vehicle)
    {
        _context.Vehicles.Add(vehicle);
    }

    public void Delete(Vehicle vehicle)
    {
        _context.Vehicles.Remove(vehicle);
    }

    public void SaveChanges()
    {
        _context.SaveChanges();
    }
}


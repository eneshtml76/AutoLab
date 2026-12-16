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

    public List<Vehicle> GetAll()
    {
        return _context.Vehicles.ToList();
    }

    public Vehicle? GetById(int id)
    {
        return _context.Vehicles.Find(id);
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
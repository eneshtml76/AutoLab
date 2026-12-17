using AutoLab.Api.Models;

namespace AutoLab.Api.Interfaces;

public interface IVehicleRepository
{
    List<Vehicle> GetAll(string userId);

    Vehicle? GetById(int id, string userId);

    void Add(Vehicle vehicle);

    void Delete(Vehicle vehicle);

    void SaveChanges();
}


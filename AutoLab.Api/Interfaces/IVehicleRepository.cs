using AutoLab.Api.Models;

namespace AutoLab.Api.Interfaces;

public interface IVehicleRepository
{
    List<Vehicle> GetAll();

    Vehicle? GetById(int id);

    void Add(Vehicle vehicle);

    void Delete(Vehicle vehicle);

    void SaveChanges();
}
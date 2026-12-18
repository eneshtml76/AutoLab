using AutoLab.Api.DTOs;
using AutoLab.Api.Models;
using AutoLab.Api.Interfaces;

namespace AutoLab.Api.Services;

public class VehicleService : IVehicleService
{
    private readonly IVehicleRepository _repository;

    public VehicleService(IVehicleRepository repository)
    {
        _repository = repository;
    }

    public List<VehicleResponseDto> GetAll(string userId)
    {
        return _repository.GetAll(userId)
            .Select(MapToResponse)
            .ToList();
    }

    public VehicleResponseDto? GetById(int id, string userId)
    {
        var vehicle = _repository.GetById(id, userId);

        if (vehicle == null)
        {
            return null;
        }

        return MapToResponse(vehicle);
    }

    public VehicleResponseDto AddVehicle(CreateVehicleDto dto, string userId)
    {
        var vehicle = new Vehicle { UserId = userId };

        ApplyDto(vehicle, dto);

        _repository.Add(vehicle);
        _repository.SaveChanges();

        return MapToResponse(vehicle);
    }

    public bool UpdateVehicle(int id, UpdateVehicleDto dto, string userId)
    {
        var vehicle = _repository.GetById(id, userId);

        if (vehicle == null)
        {
            return false;
        }

        ApplyDto(vehicle, dto);

        _repository.SaveChanges();

        return true;
    }

    public bool DeleteVehicle(int id, string userId)
    {
        var vehicle = _repository.GetById(id, userId);

        if (vehicle == null)
        {
            return false;
        }

        _repository.Delete(vehicle);
        _repository.SaveChanges();

        return true;
    }

    private void ApplyDto(Vehicle vehicle, UpdateVehicleDto dto)
    {
        vehicle.Photo = dto.Photo;
        vehicle.Brand = dto.Brand;
        vehicle.Model = dto.Model;
        vehicle.Year = dto.Year;
        vehicle.Horsepower = dto.Horsepower;
        vehicle.Torque = dto.Torque;
        vehicle.TopSpeed = dto.TopSpeed;
        vehicle.EngineDisplacement = dto.EngineDisplacement;
        vehicle.Acceleration = dto.Acceleration;
        vehicle.FuelType = dto.FuelType;
        vehicle.Transmission = dto.Transmission;
        vehicle.Drivetrain = dto.Drivetrain;
    }

    private VehicleResponseDto MapToResponse(Vehicle vehicle)
    {
        return new VehicleResponseDto
        {
            Id = vehicle.Id,
            Photo = vehicle.Photo,
            Brand = vehicle.Brand,
            Model = vehicle.Model,
            Year = vehicle.Year,
            Horsepower = vehicle.Horsepower,
            Torque = vehicle.Torque,
            TopSpeed = vehicle.TopSpeed,
            EngineDisplacement = vehicle.EngineDisplacement,
            Acceleration = vehicle.Acceleration,
            FuelType = vehicle.FuelType,
            Transmission = vehicle.Transmission,
            Drivetrain = vehicle.Drivetrain
        };
    }
}


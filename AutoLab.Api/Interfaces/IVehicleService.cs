using AutoLab.Api.DTOs;

namespace AutoLab.Api.Interfaces;

public interface IVehicleService
{
    List<VehicleResponseDto> GetAll(string userId);

    VehicleResponseDto? GetById(int id, string userId);

    VehicleResponseDto AddVehicle(CreateVehicleDto dto, string userId);

    bool UpdateVehicle(int id, UpdateVehicleDto dto, string userId);

    bool DeleteVehicle(int id, string userId);
}


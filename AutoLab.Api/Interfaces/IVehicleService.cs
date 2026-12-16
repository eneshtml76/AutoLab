using AutoLab.Api.DTOs;

namespace AutoLab.Api.Interfaces;

public interface IVehicleService
{
    List<VehicleResponseDto> GetAll();

    VehicleResponseDto? GetById(int id);

    VehicleResponseDto AddVehicle(CreateVehicleDto dto);

    bool UpdateVehicle(int id, UpdateVehicleDto dto);

    bool DeleteVehicle(int id);
}
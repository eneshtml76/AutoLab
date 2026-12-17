namespace AutoLab.Api.DTOs;

public record GarageEntryResponseDto(
    int Id,
    int VehicleId,
    string Category,
    string Description,
    DateOnly Date,
    decimal Cost,
    int Odometer
);

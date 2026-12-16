# AutoLab

AutoLab is a vehicle management API built with C# and ASP.NET Core. It stores vehicle specifications in SQLite so you can keep a personal garage and retrieve each car by ID.

**Status** · v0.1 in development · .NET 11 · Entity Framework Core · SQLite

## Run locally

Install the .NET 11 SDK. From the repository root, run these commands in PowerShell.

```powershell
Set-Location .\AutoLab.Api
dotnet build
dotnet run --no-launch-profile --urls http://localhost:5098
```

The API creates `autolab.db` on first startup. Open [the vehicle list](http://localhost:5098/api/vehicles) in a browser. A new database returns an empty array (`[]`).

## Add a vehicle

Open a second PowerShell terminal while the API is running. This example creates a 2017 Honda Civic and retrieves it using the ID assigned by the database.

```powershell
$vehicles = "http://localhost:5098/api/vehicles"
$body = @{
    brand = "Honda"
    model = "Civic FC5"
    year = 2017
    horsepower = 125
    torque = 152
    topSpeed = 196
    engineDisplacement = 1.6
    acceleration = 11.6
    fuelType = "Petrol"
    transmission = "CVT"
    drivetrain = "FWD"
} | ConvertTo-Json

$car = Invoke-RestMethod -Uri $vehicles -Method Post -ContentType "application/json" -Body $body
Invoke-RestMethod -Uri "$vehicles/$($car.id)"
```

## Vehicle endpoints

| Method | Path | Action | Success |
| --- | --- | --- | --- |
| GET | `/api/vehicles` | List vehicles | 200 |
| GET | `/api/vehicles/{id}` | Find one vehicle | 200 |
| POST | `/api/vehicles` | Create a vehicle | 201 |
| PUT | `/api/vehicles/{id}` | Replace vehicle details | 204 |
| DELETE | `/api/vehicles/{id}` | Delete a vehicle | 204 |

For PUT, send the full set of fields from the POST example. The ID belongs in the URL. Invalid input returns 400. For example, horsepower must be between 1 and 5,000. A lookup, update or deletion for a missing ID returns 404.

## How a request works

When you update a car, `VehiclesController` receives the ID and validated request body. `VehicleService` asks `VehicleRepository` to find the car, then copies the new values onto the tracked vehicle. The repository calls `SaveChanges()` through `AutoLabDbContext` to persist the changes in SQLite.

## Roadmap

- [ ] Test the five endpoints, validation errors and persistence across restarts.
- [ ] Add user accounts and restrict each garage to its owner.
- [ ] Track fuel expenses, maintenance history and service reminders.
- [ ] Build a React and TypeScript dashboard for the first web release.

The current API is intended for local development. Authentication is planned before public deployment.

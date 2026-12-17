@'
# AutoLab

![Version](https://img.shields.io/badge/version-0.3.1-blue)
![Backend](https://img.shields.io/badge/backend-ASP.NET%20Core-512BD4)
![Database](https://img.shields.io/badge/database-SQLite-blue)
![Status](https://img.shields.io/badge/status-development-orange)

A modular automotive management platform built with C# and ASP.NET Core.

## Features

- Vehicle CRUD operations
- User authentication and authorization
- Personal garage management
- Fuel expense tracking
- Maintenance and insurance history
- Expense analysis
- Vehicle performance comparison
- User-specific data access

## Technology Stack

- C# and .NET 11
- ASP.NET Core Web API
- Entity Framework Core
- ASP.NET Core Identity
- SQLite
- PowerShell
- Git and GitHub

## Getting Started

```powershell
cd AutoLab.Api
dotnet restore
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

## Roadmap

- [x] v0.1 - Backend Foundation
- [x] v0.2 - Authentication & Security
- [x] v0.3 - Garage & Performance Lab
- [ ] v0.4 - Web Dashboard
- [ ] v0.5 - 3D Modification Lab
- [ ] v0.6 - Automotive Service Center
- [ ] v0.7 - AI Automotive Assistant
- [ ] v0.8 - Docker & CI/CD
- [ ] v0.9 - Production Readiness
- [ ] v1.0 - Public Release

## Releases

[View all releases](https://github.com/eneshtml76/AutoLab/releases)

## Status

Under active development. Not production-ready.

## Developer

Developed by Enes.
'@ | Set-Content -Path README.md -Encoding utf8
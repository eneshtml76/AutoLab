# AutoLab

![Version](https://img.shields.io/badge/version-0.4.0-blue)
![Backend](https://img.shields.io/badge/backend-.NET%2011-512BD4)
![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-3178c6)
![Status](https://img.shields.io/badge/status-development-orange)

A modular automotive management platform. This development version combines
a C# REST API with a responsive React dashboard and local SQLite storage.

## Features

- Account registration and login using ASP.NET Core Identity.
- Vehicle CRUD, owner-scoped access and validated input.
- Fuel, maintenance and insurance records, including cost summaries.
- Side-by-side performance comparison using stored vehicle specifications.
- TypeScript API client and a Vite development proxy.

The dashboard contains no seeded or simulated user records. It loads data from
the real API. Access tokens are held in memory; reloading the page signs out
the client. Logging out discards the client token but does not revoke server
tokens. This is a local development prototype, not production authentication.

## Architecture

```text
React + TypeScript  (localhost:5173)
        |  /api via Vite development proxy
ASP.NET Core API   (localhost:5098)
        |  Controllers / Services / Repositories
Entity Framework Core / SQLite
```

## Getting started (Windows)

Prerequisites: .NET 11 SDK, Node.js compatible with Vite 8 (20.19+ or 22.12+),
npm and Git. If EF CLI is missing, run
`dotnet tool install --global dotnet-ef --version 11.0.1`.

Terminal 1 (repository root):

```powershell
cd AutoLab.Api
dotnet restore
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

Both initial and garage migrations are included. Do not generate a new
InitialCreate migration. The SQLite database is created locally by the EF CLI.

Terminal 2 (repository root):

```powershell
cd autolab-web
npm ci
npm run build
npm run dev
```

Open http://localhost:5173, create a test account, add two vehicles,
add a garage expense and compare the vehicles. Keep both terminals running.
Use fictitious account details only.

## API endpoints

| Method | Route | Description |
|---|---|---|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Obtain access token |
| GET, POST | /api/vehicles | List or add personal vehicles |
| GET, PUT, DELETE | /api/vehicles/{id} | Read, update or remove owned vehicle |
| GET, POST | /api/vehicles/{id}/garage | List or add expense records |
| PUT, DELETE | /api/vehicles/{id}/garage/{entryId} | Update or remove expense |
| GET | /api/vehicles/{id}/garage/summary | Expense totals |
| GET | /api/vehicles/compare?firstId=1&secondId=2 | Compare two owned vehicles |

Protected endpoints require an Identity Bearer access token.

## Testing

From the repository root in a separate terminal while the API is running:

```powershell
.\Test-Api.ps1
```

The smoke test creates two local test accounts and verifies authentication,
vehicle ownership, input validation, expense totals and comparison.
The script leaves test accounts and some vehicle data in the local database.
Review the script before running it.

## Roadmap

- v0.1 — Backend foundation
- v0.2 — Authentication and security
- v0.3 — Garage and performance
- v0.4 — First functional web dashboard (development)
- v0.5 — Modification Lab
- v0.6 — Automotive services
- v0.7 — Automotive assistant
- v0.8 — CI/CD and automated tests
- v0.9 — Production readiness
- v1.0 — Public release

## Limitations

The 3D customization, live part prices and service marketplace are planned,
not included. The Vite proxy works for local development, not production
hosting. HTTPS, production session management, account recovery, email
verification and wider automated security testing are required before
public deployment.

Developed by Enes.

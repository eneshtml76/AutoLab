# AutoLab

![Version](https://img.shields.io/badge/version-0.9.0-blue)
![Backend](https://img.shields.io/badge/backend-.NET%2011-512BD4)
![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-3178c6)
![Status](https://img.shields.io/badge/status-development-orange)

A modular automotive management platform. This development version combines
a C# REST API with a responsive React dashboard and local SQLite storage.

## Features

- Service planning: workshop quotes, date/mileage reminders, completion with expense recording.
- Yearly costs, monthly charts, category and vehicle breakdowns.
- Basic authentication rate limiting, security headers, health endpoint and CI workflow.

- Account registration and login using ASP.NET Core Identity.
- Vehicle CRUD, owner-scoped access and validated input.
- Fuel, maintenance and insurance records, including cost summaries.
- Performance Lab: six side-by-side metrics, optional weight inputs and garage rankings.
- Interactive 3D Modification Lab with saved plans and source-linked price ranges.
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

Initial, garage, modification plan and service plan migrations are included. Do not generate a new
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
| GET | /api/vehicles/compare?firstId=1&secondId=2 | Basic comparison (backward compatible) |
| POST | /api/performance/compare | Compare six metrics with optional weight inputs |
| GET, POST | /api/vehicles/{id}/service-plans | List and create service plans |
| POST | /api/vehicles/{id}/service-plans/{planId}/complete | Record actual expense once |
| DELETE | /api/vehicles/{id}/service-plans/{planId} | Delete pending plan |
| GET | /api/analytics?year=2026 | Account-scoped expense summary |
| GET | /api/health | Process liveness (public) |
| GET, PUT | /api/vehicles/{id}/modifications | Read or save an owned modification plan |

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
- v0.5 — Modification Lab (development)
- v0.6 — Performance Lab (development)
- v0.7 — Automotive service planning
- v0.8 — Analytics and reminders
- v0.9 — Security baseline and CI (release candidate)
- v1.0 — Public release

## Limitations

The live part prices, exact licensed vehicle models and service marketplace are
planned, not included. The Vite proxy works for local development, not production
hosting. HTTPS, production session management, account recovery, email
verification and wider automated security testing are required before
public deployment.

Developed by Enes.

## v0.5 — Modification Lab

- Original procedural 3D sedan and SUV preview (Three.js): orbit, zoom, color,
  wheels, spoiler, body skirt; before/after views.
- Vehicle-based candidate part catalog (Honda Civic FC5, BMW F30, Hyundai ix35).
- Source-linked public price research dated 2026-12-17. Not live prices or
  availability. Exact fitment, model variant, installation and local rules
  must be checked independently. For unlisted models, color preview still works.
- Server-validated selection and price ranges; one saved configuration per
  vehicle, owned by its account.
- Downloadable text plan with source links.

The model is a generic original 3D representation, not an exact digital twin
of a branded vehicle. It does not simulate mechanical performance or certify
road legality. No checkout or supplier integrations are implemented.

### Upgrade from v0.4

Back up your local SQLite database, stop both servers, copy the new source
into your existing Git clone (without replacing .git or the database), then
run `dotnet ef database update` and `dotnet build` in AutoLab.Api.
The AddModificationPlans migration is included.
Run `npm ci` and `npm run build` in autolab-web.


## v0.6 — Performance Lab

- Server-calculated horsepower, torque, maximum speed and 0–100 km/h comparison.
- Optional curb weights (kg) for horsepower/tonne and torque/tonne.
- Per-metric advantage; shorter acceleration times are better.
- Responsive paired bar charts and sortable personal garage table.
- Existing comparison API remains compatible.

Example request (use actual owned vehicle IDs and their known weights):

```json
{"firstId":1,"secondId":2,"firstWeightKg":1200,"secondWeightKg":1600}
```

Horsepower per tonne = horsepower × 1000 / weight in kg.
The result is rounded to one decimal place. Missing weights produce null ratios,
not guessed values. Weights are request-only; nothing is stored or modified.
This compares user-entered specs, not measured or predicted performance.
There is no new database migration in v0.6.

The smoke tests check authorization, same-vehicle and invalid-weight rejection,
numeric ratios, acceleration comparison and omitted weights. Run them locally
before making the release.


## v0.7–v0.9 — Service, analytics and release candidate

The combined upgrade preserves all v0.6 capabilities. The service plan table
is added by the included AddServicePlans migration. A completed service adds
one actual Maintenance expense within a transaction. Estimates are never
included in actual-spend charts. Pending plans can be deleted; completed
plans cannot. The existing garage history remains editable.

Maintenance reminders are displayed in-app by date or manually entered
odometer; they do not send email, push notifications or book a real workshop.
Quote amounts are provided by the user, not verified market prices.

v0.9 includes a 60-request/minute per-IP auth endpoint rate limit, security
response headers, a public process health endpoint and GitHub Actions build
and smoke-test configuration. These are local/development controls, not an
independent security assessment. The workflow must be verified on GitHub;
the local API must be compiled and all smoke tests run on the developer PC.

Before v1.0: choose hosting, production database/backups, HTTPS, domain,
trusted proxy settings, account recovery, email verification, privacy policy,
production session/token management, monitoring and dependency reviews.
Never publish the local SQLite database, tokens or production secrets.

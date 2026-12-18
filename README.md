# AutoLab

![Version](https://img.shields.io/badge/version-1.2.0--rc.1-blue)
![Backend](https://img.shields.io/badge/backend-.NET%2011-512BD4)
![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-3178c6)
![Status](https://img.shields.io/badge/status-development-orange)

A modular automotive management platform. This development version combines
a C# REST API with a responsive React dashboard and local SQLite storage.

## 1.2 RC1

![AutoLab garage with sample data](docs/garage.png)

### Try the dashboard

Run DEMO.cmd on Windows or run npm ci and npm run dev inside autolab-web. Select **Örnek garajı aç**. No API is needed for the in-memory demo, which resets after leaving or refreshing. The demo has a reduced part price catalog and illustrative expenses. Registration and personal accounts require the ASP.NET Core API.

- Garage overview with an active car, total costs, maintenance calendar and recent service.
- 91 checklist items grouped into 10 systems. The checklist covers different powertrains. Check the vehicle manual before planning service. Last service matches the exact expense description, and pending plans match the operation title.
- Export the selected items as a text file. Checklist selections last while this screen stays mounted.
- Four linked workshop listings in İzmir and a map search for other locations. Confirm availability, service and prices directly.
- Performance comparison and target horsepower change calculator.

[Workshop directory](docs/directory.png) · [Service tracking](docs/service.png) · [Mobile](docs/mobile.png)

### Data and access

Public comparisons work without a sign-in or a garage. Users can search 57,818
catalog rows, compare two versions or enter their own specifications. The
public comparison is local to the tab. Private garage requests remain protected.
Uploaded photos are resized to JPEG in the browser and saved in the vehicle row.
Apply the included AddVehiclePhoto migration before starting the API.

### Comparison and photo studio

- Compare a pair of cars for everyday driving and track days. The explanations are heuristic. Four dated Turkish asking-price examples cover selected Civic, ix35 and Megane variants. Prices can be entered manually. The percentage difference uses the higher price as the denominator.
- Rank up to four workshop quotes for the same job. Transfer a quote to the service form, save a plan and record the actual cost on completion. History uses maintenance expenses. Drafts are temporary. No external booking is performed.
- Use a personal photo in the modification studio. Local segmentation, colour sampling, brush and eraser tools adjust the body paint. Neutral paint, glass and reflections may need manual correction. Position illustrative parts on the canvas. The API saves the colour and catalogue part IDs. Export a PNG to retain brushwork and positions.
- See [comparison](docs/comparison.png), [paint preview](docs/modification.png) and [service tracking](docs/service.png). Private screens use test data.

### Sources and limitations

- [Jahaidul Islam, Car Specification Dataset 1945–2020](https://www.kaggle.com/datasets/jahaidulislam/car-specification-dataset-1945-2020), listed as CC0 on Kaggle. Selected columns, filtered for year and horsepower, normalized, deduplicated and sorted. Imported specifications can be missing or incorrect. Counts refer to entries, not unique models.
- The 16 quick picks use illustrative specs. The bundle contains 51 Wikimedia Commons photos. A photo may show another trim or year. See [attributions](autolab-web/public/cars/CREDITS.txt). For unmatched public catalogue models, the browser requests an English Wikipedia summary by make and model. Results depend on coverage and connectivity.
- Photo segmentation runs locally with [MediaPipe and DeepLab](autolab-web/public/vision/NOTICE.txt). Selecting a temporary photo in the studio keeps it in the browser. Saving a garage photo sends the JPEG to your own API.
- This is a local release candidate. Keep user content private. For production use separate object storage and validate uploaded media server-side. The current API accepts a restricted JPEG data URL and returns it with vehicle records.
- See KURULUM.md for Turkish upgrade steps. Inspect the bundled comparison and modification screenshots in docs/.

## Features

- Service planning: workshop quotes, date/mileage reminders, completion with expense recording.
- Yearly costs, monthly charts, category and vehicle breakdowns.
- Basic authentication rate limiting, security headers, health endpoint and CI workflow.

- Account registration and login using ASP.NET Core Identity.
- Vehicle CRUD, owner-scoped access and validated input.
- Fuel, maintenance and insurance records, including cost summaries.
- Performance Lab: six side-by-side metrics, optional weight inputs and garage rankings.
- Photo-based Modification Lab with saved plans and source-linked price ranges.
- TypeScript API client and a Vite development proxy.

The private garage contains no seeded user records. It loads data from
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

Initial, garage, modification plan, service plan and vehicle photo migrations are included. Do not generate a new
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


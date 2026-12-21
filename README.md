# AutoLab

[![Checks](https://github.com/eneshtml76/AutoLab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eneshtml76/AutoLab/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.3.0-821835)](RELEASE.md)

**A personal garage for maintenance schedules, running costs and vehicle customisation.** Track which service is due first, compare workshop quotes and preview a new finish on a photo of your own car.

[Quick start](#start-here) · [Windows setup](INSTALL.md) · [API reference](#api-endpoints) · [Verification](docs/TESTING.md) · [Release notes](RELEASE.md)

![Smart care with a Honda Civic, four tracked items and a mileage editor](docs/smart-care.png)

## Start here

Download and extract the [source ZIP](https://github.com/eneshtml76/AutoLab/archive/refs/tags/v1.3.0.zip) or clone the repository. The first launch needs an internet connection to install dependencies.

| Mode | Prerequisites | Windows launcher | Storage |
| --- | --- | --- | --- |
| Demo | Node.js 22.12+ and npm | `DEMO.cmd` → **Open demo garage** | Temporary browser session |
| Local API | Node.js, npm and .NET 11 SDK | `START.cmd` | SQLite, scoped to your account |

**Try it in two minutes.** Open the demo garage, choose **Smart care** and change the odometer to see which interval runs out first. Then open **Customise**, choose a wheel finish and drag the comparison slider.

## What's new in 1.3

| Area | What you can do |
| --- | --- |
| [Smart care](#smart-care) | Combine mileage and calendar limits for each scheduled item. |
| [Workshop](docs/service.png) | Filter 91 service items by powertrain and compare estimates in TRY. |
| [Photo studio](#photo-studio) | Preview wheels and paint, allow for labour and export a build sheet. |

## Photo studio

![Split comparison with graphite wheels and a budget estimate](docs/photo-studio.png)

Open **Customise** in the demo. Pick a wheel finish, then choose a colour and surface. Move the split slider to compare it with the original. Expand **Wheel detail & lighting** to check both rims. **Position wheels and trim** lets you align each face independently. For a personal photo, tap each wheel centre and adjust the angle and size. Use **Restore mask** to recover automatic paint selection.

- **Download PNG** captures the full design. The split line and original overlay stay out of the export.
- **Save colour and parts** stores the paint hex and catalogue IDs. Wheel finishes, manual edits, lighting, surface treatment and budget inputs are temporary. Export the image before leaving. The demo resets on refresh.
- **Download list** includes part prices and your labour allowance. The upper estimate uses each selected item's maximum price. Visual wheel samples do not add a product or confirm fitment.

![Civic with a green paint preview and bronze wheels](docs/bronze.png)

The two studio previews adapt the Civic photo by Alexander Migl and Audi wheel detail by Alexander-93. Silver wheels adapt Vauxford’s Tesla photo. Cropping, perspective, centre caps and colour were modified. Adapted photographs are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [source links](autolab-web/public/cars/CREDITS.txt) for attribution when sharing exports.

## Smart care

For example, a service at 85,000 km with a 10,000 km interval is due at 95,000 km. At 94,700 km, there are 300 km left. The distance score is 3% and the status is **Due soon**. An earlier date deadline can raise the urgency.

| First matching condition | Result |
| --- | --- |
| A limit has been exceeded | Overdue |
| A limit is reached exactly | Due |
| At most 500 km or 7 days remain | Due soon |
| At most 15% of the distance interval or 30 days remain | Upcoming |
| Otherwise | On track |

Calendar intervals use actual month lengths and a UTC reference date. Each score uses the smaller remaining fraction of time and distance, clamped to 0–100%. The vehicle summary shows the lowest tracked score. An empty schedule has no score. This measures remaining interval only. It cannot detect mechanical faults or certify a vehicle as safe.

**Coverage.** The shared catalogue contains 91 items across 10 groups. Petrol, diesel, hybrid, electric and LPG profiles reduce the candidate list. Unknown fuel names show only general items. Legacy Turkish fuel names and original checklist titles are recognised. Powertrain filtering cannot infer every engine, gearbox or model option. Verify fit and intervals with the manufacturer. No universal replacement distances are assumed.

**Records.** The API takes the greater of saved mileage and the highest garage odometer entry. Update an interval after a service. A workshop quote, expense or completed plan never silently resets the schedule. Changing fuel can hide incompatible rules without deleting them.

## Explore

[Garage](docs/garage.png) · [Workshop](docs/service.png) · [Directory](docs/directory.png) · [Expenses](docs/expenses.png) · [Calendar](docs/calendar.png) · [Performance](docs/comparison.png) · [Studio](docs/photo-studio.png) · [Mobile](docs/mobile.png)

- Compare public catalogue vehicles without signing in. Private vehicles, expenses, plans and schedules require an authenticated account.
- Compare workshop quotes in TRY and log the final amount once. The directory contains sample listings in İzmir. Confirm details directly before visiting.
- Try paint and wheel changes on a photo and export a PNG. Modification prices and comparison listings are historical examples. No live price feed or appointment booking is included.

## Architecture

| Component | Responsibility |
| --- | --- |
| [React and TypeScript](autolab-web/src/components/Maintenance.tsx) | Garage, forms, filters and sample mode |
| [ASP.NET Core](AutoLab.Api/Controllers/MaintenanceController.cs) | Owner-scoped requests and input validation |
| [Forecast engine](AutoLab.Api/Services/MaintenanceService.cs) | Calendar and distance thresholds |
| [Catalogue](AutoLab.Api/Data/maintenance.json) | Stable part codes, fuel groups and legacy labels |
| [EF Core and SQLite](AutoLab.Api/Migrations) | One schedule per vehicle and part |
| [xUnit](AutoLab.Tests/Services) | Interval, validation and catalogue tests |

Edit the API catalogue as the source of truth. The frontend copies it on dev startup and build. Rebuild both applications after edits. Demo mode uses a separate in-memory simulation and illustrative schedules.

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
| GET, PUT | /api/vehicles/{id}/maintenance | Read forecasts or update mileage and an optional schedule |
| DELETE | /api/vehicles/{id}/maintenance/{code} | Remove one schedule |
| GET | /api/health | Process liveness (public) |
| GET, PUT | /api/vehicles/{id}/modifications | Read or save an owned modification plan |

Protected endpoints require an Identity Bearer access token.


### Example request

Send a PUT to `/api/vehicles/1/maintenance` with a valid bearer token for the vehicle owner.

```json
{
  "currentKm": 94700,
  "code": "engine-oil",
  "schedule": {
    "lastServiceKm": 85000,
    "intervalKm": 10000
  }
}
```

A successful write returns HTTP 204. GET the same resource to refresh the score, allowed codes and forecasts. To update mileage only, send just `currentKm`. Invalid rules return 400, missing credentials return 401 and other accounts' vehicles return 404.

## Data and privacy

- [Jahaidul Islam, Car Specification Dataset 1945–2020](https://www.kaggle.com/datasets/jahaidulislam/car-specification-dataset-1945-2020), listed as CC0 on Kaggle. Selected columns, filtered for year and horsepower, normalized, deduplicated and sorted. Imported specifications can be missing or incorrect. Counts refer to entries, not unique models.
- The 16 quick picks use illustrative specs. The bundle contains 51 Wikimedia Commons photos. A photo may show another trim or year. See [attributions](autolab-web/public/cars/CREDITS.txt). For unmatched public catalogue models, the browser requests an English Wikipedia summary by make and model. Results depend on coverage and connectivity.
- Photo segmentation runs locally with [MediaPipe and DeepLab](autolab-web/public/vision/NOTICE.txt). Selecting a temporary photo in the studio keeps it in the browser. Saving a garage photo sends the JPEG to your own API.
- This release targets local use. Keep user content private. For production use separate object storage and validate uploaded media server-side. The current API accepts a restricted JPEG data URL and returns it with vehicle records.

## Roadmap

| Milestone | Scope |
| --- | --- |
| 1.3 | Smart care and fuel-aware service planning · available |
| 1.4 | Account and application security |
| 1.5 | Deployment, search visibility and sitemap |
| 1.6 | AI-assisted vehicle guidance |
| 2.0 | SaaS and premium plans |

Maintained by [Enes](https://github.com/eneshtml76).

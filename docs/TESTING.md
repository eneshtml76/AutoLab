# Verification report

## 1.3.0-rc.2 · Frontend checks

TypeScript and the production Vite build passed. Chromium demo checks covered original, silver, graphite and bronze outputs, three green paint surfaces, original paint restoration, the original/design toggle, a split comparison, PNG bytes against the full design canvas, and resetting to the factory image. The TRY 20,400 sample plus 1,250 labour left 8,350 of a 30,000 budget. No page errors were reported. Document width was 390 px at a 390 px viewport.

These checks used the supplied Civic. Inspect custom photo masks and wheel alignment manually. The .NET suite and authenticated flows were not rerun for RC2. Prior results follow.

## Earlier verification

Release candidate 1.3.0-rc.1 · Linux x64 · .NET SDK 11.0.101 · SQLite · Chromium 158

| Check | Observed result |
| --- | --- |
| .NET Release build | Passed with 0 warnings and 0 errors |
| xUnit | 43 passed, 0 failed, 0 skipped |
| EF Core | Fresh database migration and no pending model changes |
| Upgrade from AddVehiclePhoto | Preserved a sample photo field, user, Turkish expense description and mileage. No foreign key violations |
| PowerShell API smoke suite | 43 PASS lines, including isolation, invalid input, date precedence and schedule deletion |
| Web client | Clean npm install, TypeScript and Vite production build passed |
| Browser | Demo navigation, desktop and 390 px viewport, sign-up, electric vehicle creation, forecast creation, editing, persistence across views and removal passed |

The browser test used a temporary local account and an isolated database. Production services, real vehicle schedules, external prices, Windows command files and every device/browser combination were not verified. The test runner printed an informational fallback for the VSTest artefacts directory. The suite completed successfully.

## Reproduce

From the project root, use the [installation guide](../INSTALL.md) to install tools and start the API and web client. Use an empty test database. The scripts leave local test accounts.

```powershell
dotnet test AutoLab.Tests -c Release
dotnet ef migrations has-pending-model-changes --project AutoLab.Api
.\\Test-Api.ps1
```

Optional browser checks use Python Playwright in a dedicated environment.

```powershell
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The included script uses Playwright's default browser and writes to test-output. The verification run used an explicitly selected local Chromium binary and saved screenshots in docs. A demo screenshot is not a substitute for checking authenticated requests.

# Install AutoLab on Windows

[Back to the README](README.md) · [Run the tests](#run-the-tests) · [Troubleshooting](#troubleshooting)

Use PowerShell in VS Code. Each new terminal starts at the repository root in the examples below.

For a quick preview with Node.js installed, extract all files, run **DEMO.cmd**, select **Open demo garage** and choose **Customise**. The first install needs internet access. Keep the terminal open. Use Ctrl+C to stop the preview before switching to START.cmd.

## 1. Open the project

Extract the ZIP into a new folder. Open the folder containing START.cmd, AutoLab.Api, AutoLab.Tests and autolab-web in VS Code. The archive contains no Git history and no personal database. Keep your existing clone intact.

**Upgrading from 1.2** — Stop both servers. Back up the original database and any companion files before applying migrations. To try the upgrade on a copy, copy the closed database into the new AutoLab.Api directory under its configured name, autolab-learning-v02.db. If you use a custom connection string, check the target before starting. The new migration adds Vehicles.CurrentKm and MaintenanceRules. Never delete old migrations to resolve an upgrade error.

If Windows reports that the tool manifest came from another computer, inspect `.config/dotnet-tools.json` first. It should only declare dotnet-ef 11.0.1. If you trust the download, run `Unblock-File -LiteralPath .\.config\dotnet-tools.json` from the project root before restoring tools.

## 2. Check prerequisites

Use the .NET 11 SDK for the API and tests. The web client also requires Node.js 22.12+ in the 22.x series or a compatible newer LTS release, and npm.

```powershell
dotnet --list-sdks
dotnet tool restore
dotnet ef --version
node --version
npm --version
```

The local tool manifest pins EF CLI 11.0.1. The first setup requires internet access. On Windows you may run START.cmd instead of steps 3 and 4. DEMO.cmd needs only Node and npm. Review scripts before running them.

## 3. Start the API

In terminal 1, start from the repository root. For an existing database, stop the API first and back up the SQLite database and any companion files outside the repository. Use the included migrations.

```powershell
Set-Location .\AutoLab.Api
dotnet restore
dotnet build
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5098
```

Run each command after the previous one succeeds. Leave this terminal running. Open [the health endpoint](http://localhost:5098/api/health) to confirm the API responds.

## 4. Start the dashboard

In terminal 2, start from the repository root.

```powershell
Set-Location .\autolab-web
npm ci
npm run build
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards requests under `/api` to port 5098. Create a local test account, add two vehicles and compare them. Create a service plan, complete it and verify the actual cost appears once in the garage history.

## Run the tests

### Unit tests

Run from the project root. No running server or database is required.

```powershell
dotnet test .\AutoLab.Tests\AutoLab.Tests.csproj
```

Check that tests were discovered and that the failure count is zero.

### API smoke tests

Keep the API running. Review [Test-Api.ps1](Test-Api.ps1) before running it against a disposable local database. The script creates test accounts and records that can remain after the run.

```powershell
.\Test-Api.ps1
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| MSB1003 or project file missing | Locate the repository root and use the explicit project path for tests. Build the API inside `AutoLab.Api`. |
| npm cannot find package.json or the lockfile | Run `npm ci` inside `autolab-web`. |
| Dashboard loads but requests fail | Check the health endpoint and confirm the API is listening on port 5098. |
| Missing SQLite tables | Check the active branch and database path, then run `dotnet ef database update` inside `AutoLab.Api`. |
| Port 5173 is busy | Stop the previous Vite session with Ctrl+C before restarting. |

Stop both servers with Ctrl+C when finished. Keep local databases, secrets and generated build output out of Git.

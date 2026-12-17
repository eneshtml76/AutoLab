$ErrorActionPreference = "Stop"
$base = "http://localhost:5098/api"

function Assert-Status($expected, [scriptblock]$action) {
    $actual = $null
    try { & $action | Out-Null }
    catch {
        if ($null -eq $_.Exception.Response) { throw }
        $actual = [int]$_.Exception.Response.StatusCode
    }
    if ($actual -ne $expected) { throw "Expected HTTP $expected, got $actual" }
    Write-Host "PASS HTTP $expected"
}

function New-TestAccount {
    $email = "test-$([guid]::NewGuid().ToString('N'))@autolab.example"
    $password = "AutoLabTest!2026"
    $body = @{fullName="Test User";email=$email;password=$password} | ConvertTo-Json
    Invoke-RestMethod -Uri "$base/auth/register" -Method Post -ContentType "application/json" -Body $body | Out-Null
    $credentials = @{email=$email;password=$password} | ConvertTo-Json
    $login = Invoke-RestMethod -Uri "$base/auth/login" -Method Post -ContentType "application/json" -Body $credentials
    if (!$login.accessToken) { throw "Login did not return an access token" }
    return @{ Authorization = "Bearer $($login.accessToken)" }
}

Assert-Status 401 { Invoke-RestMethod -Uri "$base/vehicles" }
$a = New-TestAccount
$b = New-TestAccount
$vehicle = @{
    brand="Honda"; model="Civic FC5"; year=2017; horsepower=125; torque=152
    topSpeed=196; engineDisplacement=1.6; acceleration=11.6
    fuelType="Petrol"; transmission="CVT"; drivetrain="FWD"
}
$body = $vehicle | ConvertTo-Json
$car = Invoke-RestMethod -Uri "$base/vehicles" -Method Post -Headers $a -ContentType "application/json" -Body $body
$url = "$base/vehicles/$($car.id)"
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $b }
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $b -Method Delete }
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $b -Method Put -ContentType "application/json" -Body $body }
$otherCars = Invoke-RestMethod -Uri "$base/vehicles" -Headers $b
if (@($otherCars | Where-Object { $null -ne $_ }).Count -ne 0) { throw "Ownership list failed" }
$vehicle.horsepower = 150
$body = $vehicle | ConvertTo-Json
Invoke-RestMethod -Uri $url -Method Put -Headers $a -ContentType "application/json" -Body $body | Out-Null
$updated = Invoke-RestMethod -Uri $url -Headers $a
if ($updated.horsepower -ne 150) { throw "Update failed" }
$vehicle.horsepower = 9000
$invalidBody = $vehicle | ConvertTo-Json
Assert-Status 400 { Invoke-RestMethod -Uri $url -Headers $a -Method Put -ContentType "application/json" -Body $invalidBody }

$garage = "$url/garage"
$entryBody = @{category="Fuel";description="Test fuel";date="2026-12-17";cost=1250;odometer=82000} | ConvertTo-Json
$entry = Invoke-RestMethod -Uri $garage -Method Post -Headers $a -ContentType "application/json" -Body $entryBody
Assert-Status 404 { Invoke-RestMethod -Uri $garage -Headers $b }
Assert-Status 404 { Invoke-RestMethod -Uri "$garage/$($entry.id)" -Headers $b -Method Delete }
$summary = Invoke-RestMethod -Uri "$garage/summary" -Headers $a
if ($summary.totalCost -ne 1250) { throw "Garage summary failed" }
$second = Invoke-RestMethod -Uri "$base/vehicles" -Method Post -Headers $a -ContentType "application/json" -Body $body
$compareUrl = "$base/vehicles/compare?firstId=$($car.id)&secondId=$($second.id)"
$comparison = Invoke-RestMethod -Uri $compareUrl -Headers $a
if ($comparison.horsepowerDifference -ne 0) { throw "Comparison failed" }
Assert-Status 404 { Invoke-RestMethod -Uri $compareUrl -Headers $b }

Invoke-RestMethod -Uri $url -Method Delete -Headers $a | Out-Null
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $a }
Write-Host "All smoke tests passed."

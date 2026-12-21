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
$maint = "$url/maintenance"
Assert-Status 401 { Invoke-RestMethod $maint }
Assert-Status 404 { Invoke-RestMethod $maint -Headers $b }
$rule = @{ currentKm=94700; code="engine-oil"; schedule=@{lastServiceKm=85000;intervalKm=10000} }
function Save-Rule($headers) {
    Invoke-RestMethod $maint -Headers $headers -Method Put -ContentType "application/json" -Body ($rule | ConvertTo-Json)
}
Assert-Status 404 { Save-Rule $b }
Save-Rule $a | Out-Null
$forecast = Invoke-RestMethod $maint -Headers $a
if ($forecast.score -ne 3 -or $forecast.tracked[0].urgency -ne "DueSoon" -or $forecast.tracked[0].remainingKm -ne 300) { throw "Wrong initial forecast" }
$rule.code = "charging-port"
Assert-Status 400 { Save-Rule $a }
$rule.code = "engine-oil"
$rule.currentKm = 94000
Assert-Status 400 { Save-Rule $a }
$rule.currentKm = 95000
Save-Rule $a | Out-Null
if ((Invoke-RestMethod $maint -Headers $a).tracked[0].urgency -ne "Due") { throw "Expected Due" }
$rule.schedule.lastServiceDate = "2020-01-31"
Assert-Status 400 { Save-Rule $a }
$rule.schedule.intervalMonths = 1
Save-Rule $a | Out-Null
if ((Invoke-RestMethod $maint -Headers $a).tracked[0].urgency -ne "Overdue") { throw "Expected Overdue" }
Assert-Status 404 { Invoke-RestMethod "$maint/engine-oil" -Headers $b -Method Delete }
Invoke-RestMethod "$maint/engine-oil" -Headers $a -Method Delete | Out-Null
if ($null -ne (Invoke-RestMethod $maint -Headers $a).score) { throw "Stale score after removal" }
Write-Host "PASS Maintenance schedule, validation and isolation"
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $b -Method Delete }
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $b -Method Put -ContentType "application/json" -Body $body }
$otherCars = Invoke-RestMethod -Uri "$base/vehicles" -Headers $b
if (@($otherCars | Where-Object { $null -ne $_ }).Count -ne 0) { throw "Ownership list failed" }
$vehicle.horsepower = 150
$body = $vehicle | ConvertTo-Json
Invoke-RestMethod -Uri $url -Method Put -Headers $a -ContentType "application/json" -Body $body | Out-Null
$updated = Invoke-RestMethod -Uri $url -Headers $a
if ($updated.horsepower -ne 150) { throw "Update failed" }
# Photo round trip and validation on an owned car
$photoBody = $body | ConvertFrom-Json
$photoBody | Add-Member -NotePropertyName photo -NotePropertyValue "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAIDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAFCP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ADSVWEf/2Q=="
Invoke-RestMethod -Uri $url -Method Put -Headers $a -ContentType "application/json" -Body ($photoBody | ConvertTo-Json) | Out-Null
$photoCar = Invoke-RestMethod -Uri $url -Headers $a
if ($photoCar.photo -cne $photoBody.photo) { throw "Photo persistence failed" }
Write-Host "PASS Vehicle photo"
$photoBody.photo = "invalid"
Assert-Status 400 { Invoke-RestMethod -Uri $url -Headers $a -Method Put -ContentType "application/json" -Body ($photoBody | ConvertTo-Json) }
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


# v0.5: ownership and server-calculated modification costs
$mod = "$url/modifications"
$modData = Invoke-RestMethod -Uri $mod -Headers $a
if ($modData.catalog.Count -lt 3) { throw "Modification catalog failed" }
Assert-Status 404 { Invoke-RestMethod -Uri $mod -Headers $b }
$plan = @{color="#74263c";partIds=@("fc5-wheel-j7","fc5-spoiler","sedan-wrap")} | ConvertTo-Json
Assert-Status 404 { Invoke-RestMethod -Uri $mod -Headers $b -Method Put -ContentType "application/json" -Body $plan }
$invalidPlan = @{color="#74263c";partIds=@("fake-part")} | ConvertTo-Json
Assert-Status 400 { Invoke-RestMethod -Uri $mod -Headers $a -Method Put -ContentType "application/json" -Body $invalidPlan }
$total = Invoke-RestMethod -Uri $mod -Headers $a -Method Put -ContentType "application/json" -Body $plan
if ($total.totalMin -ne 47985 -or $total.totalMax -ne 57985) { throw "Modification total failed" }
$saved = Invoke-RestMethod -Uri $mod -Headers $a
if (!$saved.saved -or $saved.partIds.Count -ne 3) { throw "Modification persistence failed" }
Write-Host "PASS Modification Lab"

# v0.6: independently validated metrics and user isolation
$performance = "$base/performance/compare"
$secondVehicle = $body | ConvertFrom-Json
$secondVehicle.horsepower = 200
$secondVehicle.acceleration = 8
Invoke-RestMethod -Uri "$base/vehicles/$($second.id)" -Method Put -Headers $a -ContentType "application/json" -Body ($secondVehicle | ConvertTo-Json) | Out-Null
$perfBody = @{firstId=$car.id;secondId=$second.id;firstWeightKg=1200;secondWeightKg=1600} | ConvertTo-Json
Assert-Status 401 { Invoke-RestMethod -Uri $performance -Method Post -ContentType "application/json" -Body $perfBody }
Assert-Status 404 { Invoke-RestMethod -Uri $performance -Method Post -Headers $b -ContentType "application/json" -Body $perfBody }
$badWeight = @{firstId=$car.id;secondId=$second.id;firstWeightKg=0} | ConvertTo-Json
Assert-Status 400 { Invoke-RestMethod -Uri $performance -Method Post -Headers $a -ContentType "application/json" -Body $badWeight }
$same = @{firstId=$car.id;secondId=$car.id} | ConvertTo-Json
Assert-Status 400 { Invoke-RestMethod -Uri $performance -Method Post -Headers $a -ContentType "application/json" -Body $same }
$perf = Invoke-RestMethod -Uri $performance -Method Post -Headers $a -ContentType "application/json" -Body $perfBody
$ratio = $perf.metrics | Where-Object { $_.key -eq "powerWeight" }
$acceleration = $perf.metrics | Where-Object { $_.key -eq "acceleration" }
$power = $perf.metrics | Where-Object { $_.key -eq "power" }
if ($perf.metrics.Count -ne 6 -or $ratio.first -ne 125 -or $ratio.second -ne 125 -or $ratio.winner -ne "tie" -or $acceleration.winner -ne "second" -or $power.winner -ne "second") { throw "Performance calculations failed" }
Write-Host "PASS Performance calculations"
$noWeights = @{firstId=$car.id;secondId=$second.id} | ConvertTo-Json
$perf = Invoke-RestMethod -Uri $performance -Method Post -Headers $a -ContentType "application/json" -Body $noWeights
$ratio = $perf.metrics | Where-Object { $_.key -eq "powerWeight" }
if ($null -ne $ratio.first -or $null -ne $ratio.second -or $ratio.winner -ne "unknown") { throw "Missing weight handling failed" }
Write-Host "PASS Performance missing weights"

# v0.7: service plan isolation, quote and atomic completion
$service = "$url/service-plans"
$planBody = @{title="Oil service";workshop="Test garage";dueDate="2026-12-18";dueOdometer=90000;partsCost=1500;laborCost=500} | ConvertTo-Json
Assert-Status 401 { Invoke-RestMethod -Uri $service }
Assert-Status 404 { Invoke-RestMethod -Uri $service -Headers $b }
Assert-Status 404 { Invoke-RestMethod -Uri $service -Headers $b -Method Post -ContentType "application/json" -Body $planBody }
$invalidService = @{title="Invalid";workshop="Test";dueDate="2026-12-18";partsCost=-1;laborCost=500} | ConvertTo-Json
Assert-Status 400 { Invoke-RestMethod -Uri $service -Headers $a -Method Post -ContentType "application/json" -Body $invalidService }
$pending = Invoke-RestMethod -Uri $service -Headers $a -Method Post -ContentType "application/json" -Body $planBody
Assert-Status 404 { Invoke-RestMethod -Uri "$service/$($pending.id)" -Headers $b -Method Delete }
Invoke-RestMethod -Uri "$service/$($pending.id)" -Headers $a -Method Delete | Out-Null
$remaining = Invoke-RestMethod -Uri $service -Headers $a
if (@($remaining | Where-Object { $_.id -eq $pending.id }).Count -ne 0) { throw "Pending plan deletion failed" }
Write-Host "PASS Service plan deletion"
$sp = Invoke-RestMethod -Uri $service -Headers $a -Method Post -ContentType "application/json" -Body $planBody
if ($sp.estimatedTotal -ne 2000 -or $sp.completed) { throw "Service quote failed" }
$completeUrl = "$service/$($sp.id)/complete"
$completionBody = @{date="2026-12-18";actualCost=2300;odometer=90000} | ConvertTo-Json
Assert-Status 404 { Invoke-RestMethod -Uri $completeUrl -Headers $b -Method Post -ContentType "application/json" -Body $completionBody }
Invoke-RestMethod -Uri $completeUrl -Headers $a -Method Post -ContentType "application/json" -Body $completionBody | Out-Null
Assert-Status 409 { Invoke-RestMethod -Uri $completeUrl -Headers $a -Method Post -ContentType "application/json" -Body $completionBody }
$summary = Invoke-RestMethod -Uri "$garage/summary" -Headers $a
$plans = Invoke-RestMethod -Uri $service -Headers $a
if ($summary.maintenanceCost -ne 2300 -or $summary.totalCost -ne 3550 -or !($plans | Where-Object { $_.id -eq $sp.id -and $_.completed })) { throw "Service completion failed" }
Write-Host "PASS Service completion and quote"
Assert-Status 409 { Invoke-RestMethod -Uri "$service/$($sp.id)" -Headers $a -Method Delete }

# v0.8: expense analytics isolated per account
Assert-Status 401 { Invoke-RestMethod -Uri "$base/analytics?year=2026" }
Assert-Status 400 { Invoke-RestMethod -Uri "$base/analytics?year=0" -Headers $a }
$analytics = Invoke-RestMethod -Uri "$base/analytics?year=2026" -Headers $a
$december = $analytics.months | Where-Object { $_.month -eq 12 }
$otherAnalytics = Invoke-RestMethod -Uri "$base/analytics?year=2026" -Headers $b
if ($analytics.total -ne 3550 -or $analytics.count -ne 2 -or $december.total -ne 3550 -or $analytics.months.Count -ne 12 -or $otherAnalytics.total -ne 0) { throw "Analytics failed" }
Write-Host "PASS Analytics totals and isolation"

# v0.9: health and basic headers, not a full security audit
$health = Invoke-WebRequest -Uri "$base/health" -UseBasicParsing
if ($health.StatusCode -ne 200 -or $health.Headers["X-Content-Type-Options"] -notcontains "nosniff" -or $health.Headers["X-Frame-Options"] -notcontains "DENY") { throw "Security header check failed" }
Write-Host "PASS Health and security headers"

Invoke-RestMethod -Uri $url -Method Delete -Headers $a | Out-Null
Assert-Status 404 { Invoke-RestMethod -Uri $url -Headers $a }
Write-Host "All smoke tests passed."

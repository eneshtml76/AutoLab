namespace AutoLab.Api.Services;

/// <summary>
/// Represents the urgency status of a scheduled vehicle maintenance item.
/// </summary>
public enum MaintenanceUrgency
{
    Healthy = 0,
    Upcoming = 1,
    DueSoon = 2,
    Overdue = 3,
    Due = 4
}

/// <summary>
/// Encapsulates the calculated distance, timeline, urgency, and remaining interval score for a single maintenance item.
/// </summary>
/// <param name="NextServiceKm">The target odometer reading for the next scheduled service.</param>
/// <param name="RemainingKm">Remaining distance in kilometers before service is due (negative if overdue).</param>
/// <param name="NextServiceDate">The calculated due date based on the time interval, if applicable.</param>
/// <param name="RemainingDays">Remaining days until the due date (negative if overdue), if applicable.</param>
/// <param name="Urgency">The evaluated urgency level combining both distance and time thresholds.</param>
/// <param name="MaintenanceScore">Normalized remaining interval percentage (0.0 to 100.0) for this specific maintenance item.</param>
public sealed record MaintenanceForecast(
    int NextServiceKm,
    int RemainingKm,
    DateOnly? NextServiceDate,
    int? RemainingDays,
    MaintenanceUrgency Urgency,
    double MaintenanceScore
);

/// <summary>
/// Provides distance- and time-based predictive maintenance calculations for vehicles.
/// </summary>
public static class MaintenanceService
{
    private const int DueSoonKmThreshold = 500;
    private const int DueSoonDaysThreshold = 7;
    private const int UpcomingDaysThreshold = 30;
    private const double UpcomingKmRatioThreshold = 0.15;

    /// <summary>
    /// Analyzes a single maintenance item against the vehicle's current odometer and optional service date.
    /// </summary>
    /// <param name="currentKm">The vehicle's current odometer reading in kilometers.</param>
    /// <param name="lastServiceKm">The odometer reading recorded at the last completed service.</param>
    /// <param name="intervalKm">The manufacturer-recommended service interval in kilometers.</param>
    /// <param name="lastServiceDate">Optional date when the last service was performed (must be paired with <paramref name="intervalMonths"/>).</param>
    /// <param name="intervalMonths">Optional time-based service interval in months (must be paired with <paramref name="lastServiceDate"/>).</param>
    /// <param name="referenceDate">Optional reference date used for deterministic evaluation and unit testing (defaults to UTC today).</param>
    /// <returns>A <see cref="MaintenanceForecast"/> containing remaining distance, time, urgency, and maintenance score.</returns>
    /// <exception cref="ArgumentOutOfRangeException">
    /// Thrown when odometer readings are negative, intervals are non-positive, or chronological/odometer sequence is invalid.
    /// </exception>
    /// <exception cref="ArgumentException">
    /// Thrown when only one of <paramref name="lastServiceDate"/> or <paramref name="intervalMonths"/> is provided.
    /// </exception>
    /// <exception cref="OverflowException">
    /// Thrown when <paramref name="lastServiceKm"/> + <paramref name="intervalKm"/> exceeds <see cref="int.MaxValue"/>.
    /// </exception>
    public static MaintenanceForecast AnalyzeMaintenance(
        int currentKm,
        int lastServiceKm,
        int intervalKm,
        DateOnly? lastServiceDate = null,
        int? intervalMonths = null,
        DateOnly? referenceDate = null)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(currentKm);
        ArgumentOutOfRangeException.ThrowIfNegative(lastServiceKm);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(intervalKm);

        if (currentKm < lastServiceKm)
        {
            throw new ArgumentOutOfRangeException(
                nameof(currentKm),
                currentKm,
                "Current odometer reading cannot be less than the last recorded service reading.");
        }

        if (lastServiceDate.HasValue != intervalMonths.HasValue)
        {
            throw new ArgumentException(
                "Last service date and interval months must be provided together.");
        }

        if (intervalMonths.HasValue)
        {
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(
                intervalMonths.Value,
                nameof(intervalMonths));
        }

        // 1. Distance-based calculation with overflow protection
        int nextServiceKm = checked(lastServiceKm + intervalKm);
        int remainingKm = nextServiceKm - currentKm;

        // 2. Exact calendar-based time calculation
        DateOnly? nextServiceDate = null;
        int? remainingDays = null;

        if (lastServiceDate.HasValue && intervalMonths.HasValue)
        {
            DateOnly effectiveDate = referenceDate ?? DateOnly.FromDateTime(DateTime.UtcNow);
            if (effectiveDate < lastServiceDate.Value)
            {
                throw new ArgumentOutOfRangeException(
                    nameof(lastServiceDate),
                    lastServiceDate.Value,
                    "Last service date cannot be in the future relative to the reference date.");
            }

            nextServiceDate = lastServiceDate.Value.AddMonths(intervalMonths.Value);
            remainingDays = nextServiceDate.Value.DayNumber - effectiveDate.DayNumber;
        }

        // 3. Normalized maintenance interval score (0.0 to 100.0)
        double kmRatio = Math.Clamp((double)remainingKm / intervalKm, 0.0, 1.0);
        double effectiveRatio = kmRatio;

        if (remainingDays.HasValue &&
            nextServiceDate.HasValue &&
            lastServiceDate.HasValue)
        {
            int totalIntervalDays =
                nextServiceDate.Value.DayNumber -
                lastServiceDate.Value.DayNumber;

            if (totalIntervalDays > 0)
            {
                double timeRatio = Math.Clamp((double)remainingDays.Value / totalIntervalDays, 0.0, 1.0);
                effectiveRatio = Math.Min(kmRatio, timeRatio);
            }
        }

        double maintenanceScore = Math.Round(effectiveRatio * 100.0, 1);

        // 4. Evaluate overall urgency
        MaintenanceUrgency urgency = DetermineUrgency(remainingKm, intervalKm, remainingDays);

        return new MaintenanceForecast(
            NextServiceKm: nextServiceKm,
            RemainingKm: remainingKm,
            NextServiceDate: nextServiceDate,
            RemainingDays: remainingDays,
            Urgency: urgency,
            MaintenanceScore: maintenanceScore
        );
    }

    private static MaintenanceUrgency DetermineUrgency(
        int remainingKm,
        int intervalKm,
        int? remainingDays)
    {
        if (remainingKm < 0 || remainingDays is < 0)
        {
            return MaintenanceUrgency.Overdue;
        }

        if (remainingKm == 0 || remainingDays == 0)
        {
            return MaintenanceUrgency.Due;
        }

        if (remainingKm <= DueSoonKmThreshold ||
            remainingDays <= DueSoonDaysThreshold)
        {
            return MaintenanceUrgency.DueSoon;
        }

        if (remainingKm <= intervalKm * UpcomingKmRatioThreshold ||
            remainingDays <= UpcomingDaysThreshold)
        {
            return MaintenanceUrgency.Upcoming;
        }

        return MaintenanceUrgency.Healthy;
    }
}


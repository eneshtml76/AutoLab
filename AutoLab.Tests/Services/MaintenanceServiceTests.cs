using Xunit;
using AutoLab.Api.Services;

namespace AutoLab.Tests.Services;

public class MaintenanceServiceTests
{
    [Fact]
    public void AnalyzeMaintenance_ShouldReturnCorrectRemainingKm()
    {
        // Arrange
        int currentKm = 90000;
        int lastServiceKm = 85000;
        int intervalKm = 10000;

        // Act
        var result = MaintenanceService.AnalyzeMaintenance(
            currentKm,
            lastServiceKm,
            intervalKm
        );

        // Assert
        Assert.Equal(5000, result.RemainingKm);
    }
    [Fact]
    public void AnalyzeMaintenance_ShouldReturnOverdue_WhenIntervalExceeded()
    {
        // Arrange
        int currentKm = 97000;
        int lastServiceKm = 85000;
        int intervalKm = 10000;

        // Act
        var result = MaintenanceService.AnalyzeMaintenance(
            currentKm,
            lastServiceKm,
            intervalKm
        );

        // Assert
        Assert.Equal(-2000, result.RemainingKm);
        Assert.Equal(MaintenanceUrgency.Overdue, result.Urgency);
        Assert.Equal(0.0, result.MaintenanceScore);
    }
    [Fact]
    public void AnalyzeMaintenance_ShouldThrow_WhenCurrentKmIsNegative()
    {
        // Arrange
        int currentKm = -5000;
        int lastServiceKm = 0;
        int intervalKm = 10000;

        // Act & Assert
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MaintenanceService.AnalyzeMaintenance(
                currentKm,
                lastServiceKm,
                intervalKm
            )
        );
    }
    [Theory]
    [InlineData(90000, MaintenanceUrgency.Healthy)]
    [InlineData(94000, MaintenanceUrgency.Upcoming)]
    [InlineData(94800, MaintenanceUrgency.DueSoon)]
    [InlineData(95000, MaintenanceUrgency.Due)]
    [InlineData(96000, MaintenanceUrgency.Overdue)]
    public void AnalyzeMaintenance_ShouldReturnCorrectUrgency(
    int currentKm,
    MaintenanceUrgency expectedUrgency)
    {
        // Arrange
        int lastServiceKm = 85000;
        int intervalKm = 10000;

        // Act
        var result = MaintenanceService.AnalyzeMaintenance(
            currentKm,
            lastServiceKm,
            intervalKm
        );

        // Assert
        Assert.Equal(expectedUrgency, result.Urgency);
    }
    [Fact]
    public void AnalyzeMaintenance_ShouldPrioritizeTimeOverDistance()
    {
        // Arrange & Act
        var result = MaintenanceService.AnalyzeMaintenance(
            currentKm: 85000,
            lastServiceKm: 85000,
            intervalKm: 10000,
            lastServiceDate: new DateOnly(2026, 1, 1),
            intervalMonths: 12,
            referenceDate: new DateOnly(2027, 1, 4)
        );

        // Assert
        Assert.Equal(10000, result.RemainingKm);
        Assert.Equal<int?>(-3, result.RemainingDays);
        Assert.Equal(MaintenanceUrgency.Overdue, result.Urgency);
        Assert.Equal(0.0, result.MaintenanceScore);
    }
    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-5000)]
    public void AnalyzeMaintenance_ShouldThrow_WhenIntervalIsInvalid(
    int intervalKm)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MaintenanceService.AnalyzeMaintenance(
                currentKm: 90000,
                lastServiceKm: 85000,
                intervalKm: intervalKm
            )
        );
    }
    [Fact]
    public void AnalyzeMaintenance_ShouldThrow_WhenKmOverflows()
    {
        Assert.Throws<OverflowException>(() =>
            MaintenanceService.AnalyzeMaintenance(
                currentKm: int.MaxValue,
                lastServiceKm: int.MaxValue,
                intervalKm: 10000
            )
        );
    }
    [Fact]
    public void AnalyzeMaintenance_ShouldThrow_WhenIntervalMonthsMissing()
    {
        Assert.Throws<ArgumentException>(() =>
            MaintenanceService.AnalyzeMaintenance(
                currentKm: 90000,
                lastServiceKm: 85000,
                intervalKm: 10000,
                lastServiceDate: new DateOnly(2026, 1, 1)
            )
        );
    }
}

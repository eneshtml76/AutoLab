using AutoLab.Api.Services;

namespace AutoLab.Tests.Services;

public class BoundaryTests
{
    [Theory]
    [InlineData(0, MaintenanceUrgency.Due)]
    [InlineData(1, MaintenanceUrgency.DueSoon)]
    [InlineData(500, MaintenanceUrgency.DueSoon)]
    [InlineData(501, MaintenanceUrgency.Upcoming)]
    [InlineData(1500, MaintenanceUrgency.Upcoming)]
    [InlineData(1501, MaintenanceUrgency.Healthy)]
    public void DistanceThresholds(int left, MaintenanceUrgency expected)
    {
        var result = MaintenanceService.AnalyzeMaintenance(10000 - left, 0, 10000);
        Assert.Equal(expected, result.Urgency);
    }

    [Theory]
    [InlineData(-1, MaintenanceUrgency.Overdue)]
    [InlineData(0, MaintenanceUrgency.Due)]
    [InlineData(7, MaintenanceUrgency.DueSoon)]
    [InlineData(8, MaintenanceUrgency.Upcoming)]
    [InlineData(30, MaintenanceUrgency.Upcoming)]
    [InlineData(31, MaintenanceUrgency.Healthy)]
    public void CalendarThresholds(int daysLeft, MaintenanceUrgency expected)
    {
        var date = new DateOnly(2026, 1, 1);
        var result = MaintenanceService.AnalyzeMaintenance(0, 0, 10000, date, 12, date.AddYears(1).AddDays(-daysLeft));
        Assert.Equal(expected, result.Urgency);
    }

    [Fact]
    public void MonthEndFollowsLeapYearCalendar()
    {
        var f = MaintenanceService.AnalyzeMaintenance(0, 0, 10000,
            new DateOnly(2024, 1, 31), 1, new DateOnly(2024, 2, 15));
        Assert.Equal(new DateOnly(2024, 2, 29), f.NextServiceDate);
        Assert.Equal(14, f.RemainingDays);
        Assert.Equal(48.3, f.MaintenanceScore);
    }

    [Fact]
    public void RejectsFutureService()
    {
        var day = new DateOnly(2026, 1, 1);
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MaintenanceService.AnalyzeMaintenance(20, 10, 5000, day.AddDays(1), 1, day));
    }
}

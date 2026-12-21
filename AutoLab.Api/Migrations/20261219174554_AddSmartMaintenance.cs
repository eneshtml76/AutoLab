using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AutoLab.Api.Migrations;

/// <inheritdoc />
public partial class _20261219174554_AddSmartMaintenance : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "CurrentKm",
            table: "Vehicles",
            type: "INTEGER",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "MaintenanceRules",
            columns: table => new
            {
                VehicleId = table.Column<int>(type: "INTEGER", nullable: false),
                Code = table.Column<string>(type: "TEXT", nullable: false),
                LastServiceKm = table.Column<int>(type: "INTEGER", nullable: false),
                IntervalKm = table.Column<int>(type: "INTEGER", nullable: false),
                LastServiceDate = table.Column<DateOnly>(type: "TEXT", nullable: true),
                IntervalMonths = table.Column<int>(type: "INTEGER", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_MaintenanceRules", x => new { x.VehicleId, x.Code });
                table.ForeignKey(
                    name: "FK_MaintenanceRules_Vehicles_VehicleId",
                    column: x => x.VehicleId,
                    principalTable: "Vehicles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "MaintenanceRules");

        migrationBuilder.DropColumn(
            name: "CurrentKm",
            table: "Vehicles");
    }
}

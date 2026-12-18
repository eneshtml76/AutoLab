using Microsoft.EntityFrameworkCore.Migrations;
namespace AutoLab.Api.Migrations;

public partial class AddVehiclePhoto : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<string>(name: "Photo", table: "Vehicles", type: "TEXT", nullable: true);
    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn(name: "Photo", table: "Vehicles");
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace AutoLab.Api.Migrations;

public partial class AddServicePlans : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ServicePlans",
            columns: table => new {
                Id = table.Column<int>(type: "INTEGER", nullable: false).Annotation("Sqlite:Autoincrement", true),
                VehicleId = table.Column<int>(type: "INTEGER", nullable: false),
                Title = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                Workshop = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                DueDate = table.Column<DateOnly>(type: "TEXT", nullable: false),
                DueOdometer = table.Column<int>(type: "INTEGER", nullable: true),
                PartsCost = table.Column<decimal>(type: "TEXT", nullable: false),
                LaborCost = table.Column<decimal>(type: "TEXT", nullable: false),
                Completed = table.Column<bool>(type: "INTEGER", nullable: false)
            },
            constraints: table => {
                table.PrimaryKey("PK_ServicePlans", x => x.Id);
                table.ForeignKey(name: "FK_ServicePlans_Vehicles_VehicleId", column: x => x.VehicleId, principalTable: "Vehicles", principalColumn: "Id", onDelete: ReferentialAction.Cascade);
            });
        migrationBuilder.CreateIndex("IX_ServicePlans_VehicleId", "ServicePlans", "VehicleId");
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropTable("ServicePlans");
}

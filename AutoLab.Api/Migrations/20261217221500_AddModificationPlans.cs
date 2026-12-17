using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AutoLab.Api.Migrations;

public partial class AddModificationPlans : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ModificationPlans",
            columns: table => new
            {
                Id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                VehicleId = table.Column<int>(type: "INTEGER", nullable: false),
                Color = table.Column<string>(type: "TEXT", maxLength: 7, nullable: false),
                PartIdsJson = table.Column<string>(type: "TEXT", maxLength: 2000, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ModificationPlans", x => x.Id);
                table.ForeignKey(
                    name: "FK_ModificationPlans_Vehicles_VehicleId",
                    column: x => x.VehicleId,
                    principalTable: "Vehicles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });
        migrationBuilder.CreateIndex(
            name: "IX_ModificationPlans_VehicleId",
            table: "ModificationPlans",
            column: "VehicleId",
            unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "ModificationPlans");
    }
}

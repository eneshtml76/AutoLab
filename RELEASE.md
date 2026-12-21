## Smart maintenance and Photo Studio

AutoLab 1.3 helps you decide which service to schedule next and what a proposed upgrade might cost. Try both in the sample garage without creating an account.

### Plan maintenance by mileage and date

- Track a separate service history and interval for each part. The first limit reached determines urgency.
- Filter 91 workshop items across 10 groups by petrol, diesel, hybrid, electric or LPG powertrain.
- See which item drives the vehicle's remaining interval score. The score reflects your schedule and cannot diagnose mechanical faults.

### Preview a build before buying parts

- Compare factory wheels with silver, graphite and bronze previews. Adjust the placement and lighting on each photo.
- Switch between gloss, satin and metallic paint, compare with the original and export a PNG.
- Add a labour allowance to the parts estimate and export the itemised build sheet. Prices are historical examples and fitment requires separate confirmation.

### Upgrade from v1.2

Stop the API and back up your SQLite database, including any sidecar files. Follow the [installation guide](https://github.com/eneshtml76/AutoLab/blob/v1.3.0/INSTALL.md) to apply the AddSmartMaintenance migration. Existing expenses remain intact. Enter the last confirmed service for each item to start its schedule.

**Windows demo** — Extract the source ZIP, run `DEMO.cmd` with Node.js installed and select **Open demo garage**. Run `START.cmd` for the local API and persistent garage.

[Studio preview](https://github.com/eneshtml76/AutoLab/blob/v1.3.0/docs/photo-studio.png) · [Changes since v1.2](https://github.com/eneshtml76/AutoLab/compare/v1.2...v1.3.0)

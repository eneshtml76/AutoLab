# Release notes

## [1.3.0](RELEASE.md)

- Combined smart maintenance, workshop filtering and the updated photo studio in the local web application.
- Updated the Windows setup guide and added a release workflow that waits for the test suite.
- Upgrading from v1.2 requires the AddSmartMaintenance migration. See [installation instructions](INSTALL.md).

## 1.3.0-rc.2 · Photo studio

- Added photographic alloy previews in silver, graphite and bronze with lighting controls and detail crops.
- Added a Civic body mask, gloss, satin and metallic previews, a mask reset and a split comparison slider.
- Added labour and budget planning in TRY and extended the build sheet.
- No API schema or migration changes since RC1. The full archive still includes RC1 migrations.

## 1.3.0-rc.1 · Smart vehicle management

- Added per-vehicle mileage and service intervals, calendar deadlines, priority filtering and a remaining-interval score.
- Connected the 91-item workshop list to the same fuel profiles as Smart care. Existing Turkish part labels can still match stored records.
- Added account-scoped schedule endpoints, validation and migration tests. Extended the PowerShell regression suite and CI.
- Updated the interface, messages, documentation and Windows launchers for English-speaking users. Prices remain in TRY. Local names and user data retain their original spelling.

### Upgrade

Read [INSTALL.md](INSTALL.md) before applying the migration. There is no automatic conversion of old expenses into replacement intervals. This avoids treating estimates or ambiguous history as completed work.

### Known limits

The demo is temporary. Actual schedules require an account. A service interval must include a mileage threshold. Calendar-only rules and automatic manufacturer schedules are outside this release. No production deployment or Git tag is included.

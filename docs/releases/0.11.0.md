# Desktop 0.11.0

## What's new

- Redesigned Dashboard, Portfolio, Site Audit, Recommendations and Reports.
- Workflow-grouped navigation, keyboard command palette, persistent System/Light/Dark themes.
- Refined Settings, Onboarding, Integrations and Tasks; English, Russian and Chinese localization.
- Lazy-loaded locale bundles and process plugin.

## Engine and compatibility

Engine 0.18.2, SQLite schema 17. Back up workspace data and configuration before upgrading. Roll back using a verified pre-upgrade backup; do not downgrade a migrated database in place.

## Qualification

Browser qualification with synthetic IPC fixtures: 504/504 route matrix, 84/84 media checks and 9/9 interactive scenarios. Native platform installation and signed updater verification remain separate release gates. No new provider writes or automatic rendering.
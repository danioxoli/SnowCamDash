# Resort census import — 22 November 2026

This records the initial import. The later explicitly requested technical demo overrides link-only activation: see [DEMO_EMBEDS.md](DEMO_EMBEDS.md). Reuse classifications are retained.

The supplied workbook inventories resort pages, not individual camera feeds. Imported all 399 data rows from its three location sheets into 299 distinct locality records. Exact country/locality matches join the Italian inventory and verified-pages sheets; separate resorts sharing a regional directory remain separate. Every record retains workbook filename, sheet and row references.

| Workbook classification | Unique localities | Public integration |
| --- | ---: | --- |
| Green candidate | 15 | Source links; Valtline setup required |
| Yellow | 160 | Resort or discovery links; embed permission unverified |
| Pending | 124 | Internal registry only |

`data/cameras.json` contains 181 selectable sources: these 175 entries plus the six existing individual embeds. There are still **six in-page views**, not 181 live camera feeds. France Montagnes entries without a verified resort URL open the relevant regional discovery directory and are labelled accordingly. Reported webcam counts are workbook counts, not independently verified feed counts. No raw images, streams or thumbnails were copied.

`data/source-registry.json` preserves all 299 locality records, including pending entries. “Internal” means application data, not confidential: static JSON files can be fetched from a published site. `data/providers.json` defines openness and provider-level conditions. Per-camera `rights.embedAllowed`, `rights.activation` and `type` govern actual activation through `src/providers.js`; colour alone never grants embedding. Green/yellow reuse classifications are unrelated to the grey/green/red live-status indicators.

The [Valtline terms](https://webcam.valtline.it/embed/terms), checked on the import date, describe free embedding using an issued URL/key for a specified page. A link is optional and changes the image version; provider content and advertising may change. No SnowCamDash code/key was supplied or requested. Green candidates therefore remain links until camera-specific configuration is obtained. Their classification does not authorize copying resort feeds, including Abetone footage from other owners.

The six existing embeds retain their prior checks and limitations in [SOURCES.md](SOURCES.md). Published Foto-Webcam.eu terms permit attributed reuse; `repostAllowed: false` describes SnowCamDash's implemented capability, not a claim that the provider prohibits every reuse. Commercial advertising rights have not been approved across this catalog.

## Updating the catalog

Read the workbook without modifying it, exporting each sheet to a JSON array of rows (including headers), then run `node scripts/import-census.mjs path/to/extracted.json`. The importer preserves non-census cameras and stable IDs, reconciles duplicate rows, and generates both catalogs. Reimporting preserves independently discovered demo endpoints for existing IDs; new records begin as source links.

Before activating another provider, record the exact permission evidence, credit requirements and issued embed URL. Add its precise URL pattern to `src/providers.js`, build validation and the page CSP, then cover it with tests. Do not put private credentials in static JSON. Provider-issued public embed tokens require review before publication.

Run `npm test`, `npm run build` and `node tests/browser.mjs` with Playwright available. Browser checks use local provider fixtures, so they test application behaviour rather than remote uptime.

# Global census v2 — 23 November 2026

Imported 239 new locality records from the Austria, Switzerland, Germany, Slovenia and Liechtenstein sheets. The 37 source-ready records were added to the public selector; 202 pending records remain in the registry. The additional verified-pages sheet supplies terms references where matching locality names exist. Existing camera IDs and embedded views were preserved.

The world backlog sheet contains country-level research tasks, not camera endpoints; it is not presented as cameras. Prior Italian and French records are already present.

For the new sources, 19 entries offer direct camera endpoints, 12 offer an in-page source website, and six remain external: Andermatt, Engelberg/TITLIS, Grindelwald, Zermatt/Klein Matterhorn, Kope and Malbun. TITLIS returned HTTP 429 during discovery; no restriction was bypassed. These outcomes describe this check, not permanent availability.

Totals: 218 selectable sources, 191 in-page entries and 538 inventory records. Technical loading and reuse permissions remain separate as specified in DEMO_EMBEDS.md. All new entries retain workbook sheet/row provenance. HTTP checks do not certify image freshness or playback.

Run `node scripts/import-global-v2.mjs path/to/extracted-workbook.json` with sheets exported as arrays including their header rows. The importer is incremental and preserves existing IDs. Reviewed technical endpoints are stored in embed-inputs.json and regenerated with `node scripts/apply-demo-views.mjs`.

Validation: Node tests, static build and browser regression suite passed, including search with overlapping old/new resort names.

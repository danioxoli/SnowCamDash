# Skyline mountain-source discovery — 11 December 2026

The demo adds **344 sources across 32 countries**, associated with 142 provider-listed places: **215 official Skyline image embeds** and **129 public YouTube embeds** discovered in Skyline's “From the Web” listings. The dashboard now has **808 source records** and **1,419 places**, including places without a usable source.

## Coverage and technical evidence

Eight public category listings were reviewed: skiing, mountain landscapes, volcanoes, and the five continental “From the Web” lists. These contained 2,351 distinct page URLs; 344 were selected for mountain, ski, volcano or mountain-landscape relevance. This is a bounded discovery pass, **not an exhaustive worldwide census**. Skiing yielded 128 actual cards; marketing totals were not substituted for observed records. Geographic grouping follows provider breadcrumbs and may describe a wider municipality or province rather than the precise viewpoint. No elevations or coordinates were inferred.

Every selected source page returned HTTP 200. All 344 selected embed endpoints returned HTTP 200 during the check. The 215 image endpoints returned an image content type, and all 129 YouTube sources returned oEmbed data. One response (6TBwCJK_RLE, Col Margherita) supplies an iframe but omits broadcaster metadata; its attribution remains explicitly unverified. Header success and oEmbed availability do not prove current video playback, image freshness, regional accessibility, rights ownership or permission. No photographs, video streams or provider screenshots are stored in the repository. Browser integration tests substitute local fixtures.

- [Discovery manifest and category scope](../../internal/discovery/skyline-2026-12-11.json)
- [Per-endpoint checks, response headers, timestamps and broadcaster metadata](../../internal/discovery/skyline-endpoints-2026-12-11.json)
- [Discovery-to-camera mapping](../../internal/discovery/skyline-import-2026-12-11.json)

## Permissions are separate from availability

The [provider policy record](../../internal/skyline-provider-policy.json) and each camera's [internal authorization card](../../internal/authorizations.json) retain the evidence and unresolved conditions. All new records are yellow; **none is cleared for commercial production**. No permission request was sent and no partnership is documented.

Skyline's [terms](https://www.skylinewebcams.com/it/terms-of-use.html), updated 4 November 2026, condition website embedding on the unchanged code from Share / Embed. Written authorization is required for commercial, advertising or editorial use. Recording, copying, screenshots, rehosting, obscuring branding, automated extraction and access to streams outside its provider are restricted. This research inventory does not establish authorization for automated harvesting. No recurring Skyline discovery crawler is shipped.

The [FAQ](https://www.skylinewebcams.com/it/support/faq.html) describes an image whose source updates every two minutes; external live video is reserved for the camera owner. The demo retains the supplied image-and-link HTML without adding attributes or cache-busting parameters. It loads only after user activation, fits the whole image without cropping, and identifies it as a snapshot. Reload requests the same official URL; browser/provider caching can still return an older image. The site does not promise automatic two-minute refresh.

“From the Web” entries use the official YouTube embed rather than extracting Skyline video URLs. Their broadcasters retain their rights. oEmbed confirms technical exposure and attribution metadata, **not a licence for SnowCamDash's commercial use**. See [YouTube terms](https://www.youtube.com/static?template=terms) and [embedding documentation](https://support.google.com/youtube/answer/171780). Camera-specific rights review remains outstanding.

Before monetisation, obtain the applicable permissions and replace the site's inactive contact placeholder. Provider contact: https://www.skylinewebcams.com/it/contact.html. This batch does not retroactively clear earlier sources in the dashboard.

## Rebuild from the recorded evidence (offline)

```sh
node scripts/import-skyline.mjs
node scripts/apply-demo-views.mjs
node scripts/build-locations.mjs
python scripts/review-skyline.py
node --test tests/*.test.mjs
python -m unittest discover -s tests -p "test_*.py"
node scripts/build.mjs
```

The importer reuses stable records and exact endpoints instead of adding duplicate sources. These commands do not recrawl Skyline or refresh historical check dates. Existing audit scripts remain available for separately authorized technical reviews.

With the local demo running, `node tests/browser.mjs` and `node tests/skyline-browser.mjs` verify interaction, consent gating, exact official markup, status wording, stop/reset and responsive behaviour. Set `PLAYWRIGHT_MODULE_PATH` if Playwright is installed outside the project.

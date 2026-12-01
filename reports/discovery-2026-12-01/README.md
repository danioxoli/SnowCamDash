# Mountain locations and local webcam expansion

Checked on 1 December 2026. This is a technical discovery report, not a permission grant, uptime monitor or exhaustive mountain inventory.

## Coverage

- 1,285 grouped locations across 38 countries, combining the existing censuses with the public European directory.
- 405 locations have at least one integrated source; 880 have no integrated source and remain selectable as explicit placeholders.
- 464 source records in total: 434 support an in-page mode in their recorded checks (378 camera views/photographs, 56 source websites), while 30 retain external links.
- This batch adds 103 sources: 81 from Valtline discovery pages, 14 from La Valsassina, six from MTBi, one Foppolo source with multiple views and one ReLiveCam page for Pian delle Betulle / Alpe di Paglio. It also adds three direct images to the existing Colere record.
- Of the 103 additions, 100 have an available in-page endpoint and three have failed endpoints. This batch checked 123 candidate endpoints: 116 images returned HTTP 200, four frame endpoints had no observed framing block, and three image endpoints returned 404.

The 651 unique directory URLs came from all 33 observed [Skipedia Europe pages](https://skipedia.org/it/europe). The site advertises 660 entries, but nine cards repeat between pages. That discrepancy is preserved in `internal/discovery/europe-locations.json`. No missing places were invented. Only factual place names, countries and reference URLs are imported, not photo captions, photographs or destination descriptions. Names come from card headings. Known naming variants for Foppolo, Colere and Pian delle Betulle are grouped; other differently named ski areas and villages may still overlap.

## Sources and limitations

| Discovery source | Integration |
| --- | --- |
| [Valtline](https://webcam.valtline.it/webcam-valtellina) | Public image endpoints and publicly exposed provider frames, with page references and the image credits found on the source. Official registered widgets were not created and site keys were not copied. |
| [MTBi / Oga](https://www.mtbi.it/bike/bormio/webcam/oga-dallalbergo-al-forte) | Original public endpoints referenced by the page. Oga's `alfortelive.jpg` and `ogalivenew.jpg`, and Bormio's `bormiocent.jpg`, returned 404; those specific sources remain links. Other Bormio endpoints were integrated. |
| [Foppolo on Skiresort](https://www.skiresort.it/comprensorio-sciistico/foppolo-carona-brembo-ski/webcam/) and [Foppolo Webcam](https://foppolowebcam.com/) | Original photographs and an exposed Orobie Meteo provider frame. Twitch frames configured for another parent domain were not reused. |
| [Colere](https://www.colere.it/webcam) | Three original Furaco images: Malga Polzone, Ferrantino and Cima Bianca. The original source page remains a view option. |
| [Alpe di Paglio on Skiinfo](https://www.skiinfo.it/lombardia/alpe-di-paglio/webcam) | No camera endpoint found on that page in this pass. The locality instead offers the [ReLiveCam provider page](https://www.relivecam.com/it/webcam/Italia/Lombardia/Lecco/Margno/Pian-delle-Betulle.html), linked by a local planning source. No underlying HLS stream was extracted. |
| [La Valsassina](https://www.lavalsassina.com/webcam_id-7.html) | Main original images from 14 webcam pages; related-camera thumbnails are not used as webcam endpoints. |

`endpoint-checks.json` records the individual HTTP results. `browser-samples.json` records successful real browser image loads for Colere, Livigno via Valtline, Val Biandino via La Valsassina and Foppolo. This sample does not certify every viewpoint or image freshness. Earlier sources retain their historical check dates.

## Rights and privacy

Technical availability and permission remain separate. New sources have yellow/unverified rights metadata, `productionAllowed: false` and individual review cards in `internal/authorizations.json`. Green status is not inferred from HTTP 200. Review image hotlinking, official widgets, attribution, commercial use and any required partnership with each rights holder.

[Valtline's widget terms](https://webcam.valtline.it/embed/terms) describe a registered, site-specific integration. A public image endpoint is not evidence that such a registration or permission has been obtained. No registration was submitted and no domain-specific credentials were reused.

X-Frame-Options and CSP frame-ancestors concern framing, not image hotlinking. Their presence on an image response is preserved as evidence; image display is not presented as cleared reuse. No restrictive header is removed, no proxy is used, and no footage is recorded or rehosted. Every third-party image/frame still requires explicit activation in the dashboard. Location-only selections create no external image, frame or status indicator.

## Refresh commands

Run from the repository root with Node.js 22+ and Python 3 (standard library only). Network discovery is optional; the normalized discovery manifests are versioned.

```sh
# Refresh factual European place names (respects the site's crawl delay).
python scripts/discover-europe-locations.py --refresh

# Optional: rediscover candidate URLs from the saved list of public source pages.
node scripts/discover-embeds.mjs internal/discovery/local-pages.json tmp/local-pages-results.json
python scripts/prepare-local-webcams.py

# Recheck candidate endpoints and merge them without duplicating source IDs.
python scripts/import-local-webcams.py
node scripts/apply-demo-views.mjs
node scripts/build-locations.mjs
python scripts/rights_registry.py
npm test
python -m unittest discover -s tests -p "test_*.py"
npm run build
```

Review changes before publication. Source HTML changes may require extractor updates. `import-local-webcams.py` refreshes this batch's report; archive a copy or use the existing dated compliance audit for ongoing history. Existing manually reviewed authorization fields are preserved by synchronization. Internal manifests and reports are not included in the deployed site.

## Validation

- 13 Node tests and 14 Python tests passed.
- Static build validates source IDs and location/source associations.
- Browser checks passed for initial empty panels, activation, country/region/provider filters, paged location results, location placeholders, persistence, shared views, independent panel views, reset, keyboard controls and responsive widths, with no JavaScript errors.
- Four real image loads passed; the main browser suite uses fixtures to keep UI checks independent of provider uptime.

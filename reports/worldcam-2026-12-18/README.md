# Sormano and WorldCam mountain sources — 18 December 2026

Added five source records with **nine camera views**: eight public photographs and one Panomax viewer. The catalog now contains 813 sources and 1,423 locations. This is a bounded Italian mountain discovery pass, not an exhaustive WorldCam import.

| Location | Added views | Discovery / original source |
| --- | --- | --- |
| Sormano | Observatory south and north | [User-supplied Observatory page](https://archivio.osservatoriosormano.it/it/live/webcam+osservatorio) |
| Piani di Artavaggio | Rifugio Nicola towards Resegone/Grigna and Sodadura; Rifugio Sassi Castelli sledding area | [WorldCam](https://it.worldcam.eu/webcams/europe/italy/26816-piani-di-artavaggio-rifugio-nicola) → [operator collection](https://www.pianidiartavaggio.it/webcam/) |
| Santo Stefano d'Aveto | Prato della Cipolla and Monte Bue, Piacenza side | [WorldCam](https://it.worldcam.eu/webcams/europe/italy/34532-santo-stefano-daveto-rifugio-prato-della-cipolla) → [operator collection](https://impiantivaldaveto.it/en/webc) |
| Lago Nambino | Rifugio Lago Nambino | [WorldCam](https://it.worldcam.eu/webcams/europe/italy/41723-madonna-di-campiglio-rifugio-lago-nambino) → [rifugio](https://nambino.com/) → PanoramaWebcam image |
| Valle di Ledro | Lake and valley, 360° | [WorldCam](https://it.worldcam.eu/webcams/europe/italy/36208-lago-di-ledro-valle-di-ledro) → [Panomax](https://ledro.panomax.com/) |

Sormano and WorldCam have provider registry entries. The provider filter includes WorldCam as the discovery directory while retaining each original operator as a separate filter and panel credit. WorldCam entries link back to both their discovery page and original source. Artavaggio joins the existing location without duplicating existing image endpoints. The existing Skyline Artavaggio view and Campo Felice sources were not reimported.

All nine selected endpoints returned HTTP 200 over HTTPS. Image endpoints returned image content types, including Nambino's extensionless URL and Sormano's PHP endpoints. The Cipolla URL redirects to TripWebcam; both image origins are allowed in CSP. Ledro returned HTML without restrictive framing headers. Two Protezione Civile Moggio images timed out and were excluded. Primaneve's current operator page embeds Twitch with its own parent domain and was left out of this pass.

Checks establish endpoint availability, not image freshness, successful video playback or reuse permission. Status remains grey, images load only after activation, and existing image proportions and operator credits are preserved. No third-party imagery is committed or rehosted. Rights remain yellow and production permission unverified; WorldCam directory inclusion does not grant rights to the underlying images.

Evidence: [reviewed manifest and exclusions](../../internal/discovery/worldcam-2026-12-18.json), [HTTP metadata](../../internal/discovery/worldcam-endpoints-2026-12-18.json). Technical checks are dated individually; earlier sources retain their historical check dates.

Offline rebuild:

```sh
node scripts/import-worldcam.mjs
node scripts/apply-demo-views.mjs
node scripts/build-locations.mjs
python scripts/rights_registry.py
node --test tests/*.test.mjs
python -m unittest discover -s tests -p "test_*.py"
node scripts/build.mjs
```

With `node scripts/serve.mjs --dist` running, `node tests/worldcam-browser.mjs` verifies discovery filtering, operator credits, Sormano viewpoint switching, activation and stopping with local image fixtures. The existing general and Skyline browser suites also remain applicable. Set `PLAYWRIGHT_MODULE_PATH` when Playwright is installed outside the project.

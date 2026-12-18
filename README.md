# SnowCamDash

**Less scrolling. More mountain time.**

Your mountain webcam dashboard. Compare your favourite views on one page and plan your next adventure. An English-language static demo with three or six panels, searchable webcam sources, local preferences and shareable views. No backend, account, analytics or runtime dependencies.

## Getting started

Requires Node.js 22 or later. No dependency installation is needed for development, unit tests or builds.

```sh
npm run dev
# http://127.0.0.1:4173/SnowCamDash/
npm test
npm run build
# Output: dist/
```

Serve over HTTP: opening index.html directly with file:// is not supported because the catalog loads with fetch.

## Features

- **Empty on first visit:** each panel says “Select a webcam”, with no image, provider, camera status or source credit until a camera is chosen.
- Selecting an in-page camera reveals its details and a local illustrated preview. Source-only entries show an external link and their activation limitation. Its external provider loads only after clicking **Enable webcam**.
- Three desktop columns, two on tablet and one on phones. Six panels add space for three more independent choices.
- Browse sources grouped by location; search names and aliases, with country, region, provider and viewing-mode filters. Results load in batches of 80 locations.
- Locations without an integrated webcam remain selectable and shareable, with an explicit empty placeholder and a location reference.
- Layout and selections are saved locally. Returning visitors keep their choices, including hidden panels. Missing or removed IDs become empty panels.
- Shared URLs preserve selected and empty panels in their original positions.
- Stop individual providers or all providers, reload and expand. Reducing the layout stops hidden providers without reloading visible ones.
- Keyboard navigation, native dialogs, Escape and focus handling, reduced-motion support and a restrictive CSP.
- “Clear preferences and reset” clears local preferences and empties every panel.
- Original SVG previews, clearly labelled as illustrations. No copied webcam images or external thumbnails.

## Webcam sources and camera status

**18 December 2026 update:** added the Sormano Observatory's north/south images and seven mountain views discovered through WorldCam (Artavaggio, Santo Stefano d'Aveto, Lago Nambino and Valle di Ledro). Sormano and WorldCam are included in the provider filters, with original operator credits retained. The catalog now has **813 sources and 1,423 locations**. See the [Sormano and WorldCam report](reports/worldcam-2026-12-18/README.md) for checked endpoints, exclusions and offline import commands. The following December 1 figures describe the earlier discovery batch.

As of 1 December 2026, the dashboard lists **1,285 locations across 38 countries**: 405 have integrated sources and 880 are labelled as locations without an integrated webcam. The list combines the existing censuses and 651 unique places observed across all 33 Skipedia Europe pages. It is not an exhaustive inventory of mountain places; differently named areas may overlap.

There are **464 selectable webcam sources**. The technical demo enables 434 in-page entries: 378 offer camera views or photographs and 56 show a source website. The remaining 30 retain external links. Each endpoint has its own check date; these totals do not mean every existing source was rechecked on 1 December. The latest discovery added 103 sources (100 in-page, three failed endpoints), plus three direct photographs for the existing Colere entry. See the [discovery report](reports/discovery-2026-12-01/README.md).

Use **Camera view** inside a panel to switch between individual viewpoints. Sources include feratel, Panomax, Skaping, Webcam HD, Roundshot and YouTube. Explicit activation is still required. Public photographs load directly from their source, retain their aspect ratio, and are not downloaded or rehosted by the application.

The user explicitly requested demo loading regardless of reuse classification. `rights` retains the workbook classification and permission caveats; `embedding` and each view's `technical` record describe availability independently. A green Valtline candidate does not confer green rights on an alternative provider. `providerOpenness` records that distinction. See [the technical demo report](docs/DEMO_EMBEDS.md).

**Grey** means current camera status cannot be independently verified. An iframe load event, oEmbed response or HTTP response does not prove a live broadcast. The cameraStatus function accepts green/red only with provider API evidence no more than two minutes old. This demo has no active status API: “Provider requested” never means “camera online”.

See [the census import and openness rules](docs/CENSUS_IMPORT.md) and [the source register](docs/SOURCES.md) for checks and limitations. This is a non-commercial demo. Review permissions, privacy notices and hosting requirements before advertising. External providers may use their own language; SnowCamDash does not modify their content.

## Deployment

### GitHub Pages

The workflow in .github/workflows/deploy.yml tests and builds, then deploys only dist/ on pushes to main when Pages is available. Pull requests only test and build. Select **GitHub Actions** in **Settings → Pages → Build and deployment**.

Expected URL: https://danioxoli.github.io/SnowCamDash/. Relative paths work at both a repository subpath and a domain root.

The repository can remain private if the GitHub plan supports Pages for private repositories. Otherwise the workflow skips deployment while retaining tests, the build and a downloadable artifact.

**Initial hosting check, 22 November 2026:** GitHub rejected Pages activation with HTTP 422 because the account plan did not support this private repository. Publishing requires a compatible host or GitHub plan. Repository visibility remains private.

### Netlify, Cloudflare Pages or another static host

- Build command: npm run build
- Publish directory: dist
- Node.js: 22 or later
- No secrets or API keys required
- Netlify configuration is included in netlify.toml.
- Alternatively, upload the contents of dist/ directly to a static host.

## Testing

Unit tests cover empty defaults, corrupted preferences, preserved selections, removed IDs, shared URLs with empty slots, search, filters, evidence expiry and catalog metadata. The build validates the catalog again.

Browser tests require Playwright and Chrome:

```sh
npm install --no-save --package-lock=false playwright
# Terminal 1, after npm run build
node scripts/serve.mjs --dist
# Terminal 2
node tests/browser.mjs
```

Alternatively set PLAYWRIGHT_MODULE_PATH to an existing Playwright installation. Browser tests simulate provider frames to isolate application behaviour from external uptime. They check empty panels, selection, privacy gating, layouts, persistence, sharing, reset, keyboard interaction and responsive widths. Screenshots are written to the ignored test-results/ directory.

Run node scripts/check-sources.mjs for read-only checks of the six remote endpoints. HTTP 200 does not certify a live stream. In the initial manual browser check, Sassolungo displayed an older timestamp while Ritten / Renon displayed the date of the check. All indicators remain grey.

## Project structure

```text
index.html                 Page, metadata and dialogs
src/app.js                 Interactions and provider lifecycle
src/state.js               Preferences, search, sharing and status
src/styles.css             Responsive layout and empty panels
src/theme.css              Colours
data/cameras.json          Catalog and source reviews
data/locations.json        Places, source associations and discovery references
assets/                    Favicon and original SVG illustrations
scripts/                   Build, server, source checks and art generator
tests/                     Unit and browser tests
docs/SOURCES.md             Source verification and limitations
```

## Adding a webcam

Add a stable ID, accurate place and region, official HTTPS embed URL, source, clickable credit and documented permissions. Update the build allowlist, tests and CSP when adding a provider. Do not accept arbitrary visitor-supplied URLs. The current build requires at least six catalog entries; it does not preselect them. Run tests, build and browser checks before pushing.

After changing source records, run `node scripts/build-locations.mjs` to regenerate the location/source associations. The build rejects missing or duplicate associations. The [discovery report](reports/discovery-2026-12-01/README.md) includes commands to refresh this batch without importing third-party photographs or descriptions into the repository.

## Before a wider public launch

The private repository's issue tracker is accessible only to collaborators. Add a public operator contact for support, privacy and removal requests before a wider launch. Complete the operator privacy notice, periodic source reviews and checks required before monetisation. The demo displays `rights@snowcamdash.example`, explicitly labelled as an inactive placeholder; replace it with a working public address before launch.

## Compliance audits

Run `python scripts/audit_headers.py` for provider framing reports and `node scripts/audit_privacy.mjs` for browser activation/privacy evidence. See [setup, commands, limitations and publication checklist](docs/COMPLIANCE.md). These checks do not certify legal compliance or guarantee AdSense approval.

Authorization cards live in `internal/authorizations.json`; dated audit reports live in `reports/`. Both are versioned separately from the public site and never copied into `dist/`. See [review cards](internal/README.md) and [periodic audit commands](reports/README.md). Technical results never automatically grant permissions or change the demo.

The [Skyline discovery report](reports/skyline-2026-12-11/README.md) documents 344 additional mountain sources, official snapshot embedding, YouTube attribution, technical evidence and unresolved commercial permissions. Offline import commands and focused browser checks are included.

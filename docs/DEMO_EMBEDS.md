# In-page technical demo

Completed on 23 November 2026 using endpoint checks collected on 22 November 2026.

The user explicitly requested in-page viewing regardless of the workbook's reuse classification. This demo therefore separates technical capability from reuse permission. It does not turn a yellow or restrictive source into an authorized production source.

## Coverage

Of 181 selectable source entries, 160 offer in-page viewing:

- 110 imported entries offer direct camera views or source-hosted photographs.
- 44 imported entries show the source website inside the panel.
- Six retain the original YouTube and Foto-Webcam.eu embeds.
- The remaining 21 entries retain an external link because the checked endpoints were blocked, unreachable or lacked a compatible view.

Counts describe source entries, not unique cameras or certified live feeds. Some regional collections are shared across resort entries and are explicitly labelled. The Camera view selector exposes multiple available viewpoints within a panel. Viewpoint selections are independent per panel for the current visit; saved/shared views retain the resort/source IDs.

Providers include feratel, Panomax, Skaping, Webcam HD, Roundshot and YouTube. Valtline candidate records use alternative public endpoints from the resort when available. They do not use someone else's Valtline key. Original source links and provider attribution remain visible.

## Data and runtime

- `data/embed-inputs.json`: compact public discovery evidence and assignments used to reproduce the catalog. No downloaded provider HTML or photographs are published.
- `data/embed-audit.json`: HTTP results, frame headers, final URL, date and limitations. These checks do not certify image freshness, video playback or every browser environment.
- `data/cameras.json`: `views`, `embedding` and `rights` for each source. `rights.openness` retains the workbook classification. `rights.providerOpenness` describes the alternative endpoint's unverified rights. `demoOverride: true` and `productionAllowed: false` make this distinction explicit.
- `src/embed-endpoints.js`: exact permitted URLs generated from the checked catalog. The CSP includes only the corresponding origins.

Reuse colours do not prevent demo loading, including red records if added later. Technical frame restrictions are respected: no proxy, stripping of headers, authentication bypass or reuse of site-specific credentials is implemented. Public images load directly from their provider after activation, with their aspect ratio preserved. They are not rehosted by the application.

The iframe load event cannot distinguish every provider error page from successful playback. The interface therefore says “Frame requested”, keeps the uptime indicator unverified and provides the original source link. Provider consent dialogs, advertising, weather, darkness and outages can affect the view.

## Verification and regeneration

Run `node scripts/apply-demo-views.mjs` to reproduce the catalog, endpoint allowlist and CSP from committed evidence. The optional argument accepts a replacement evidence JSON with `assignments`, `checks` and `checkedAt`.

`scripts/discover-embeds.mjs` and `scripts/prepare-demo-views.mjs` are manual research utilities using ignored `tmp/embed-discovery/` captures. They are not required by the build or CI. Inspect discoveries and update the committed evidence before regenerating; do not treat a discovered URL as permission.

Validation: Node unit tests, static build and browser regression tests cover the permission/availability separation, unsafe URLs, source counts, privacy gating, independent viewpoint selection, layout changes and mobile widths. Browser regression tests use provider fixtures. A separate real-provider check on 22 November showed images in Livigno, Ponte di Legno–Tonale, La Clusaz, Albiez Montrond, Aussois and Cervinia without frame-policy errors in that sample. This is not a visual certification of all endpoints.

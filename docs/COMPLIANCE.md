# Compliance evidence and publication checklist

This repository provides technical evidence, not legal certification. Current status: technical demo, no SnowCamDash advertising or analytics. Some publicly reachable sources remain uncleared or restrictive. Do not treat the demo catalog as a commercially licensed catalog.

## Header audit (Python, no dependencies)

From the repository directory in PowerShell:

```powershell
python scripts/audit_headers.py
# Repeat against the actual intended publication origin, not its URL path:
python scripts/audit_headers.py --site-origin https://danioxoli.github.io
# Quick sample:
python scripts/audit_headers.py --limit 10
```

If Windows uses the Python launcher, replace `python` with `py`. Reports are saved in a new timestamped `reports/audits/` directory, with `report.json`, `report.csv` and `README.md`. They contain per-URL findings, grouped provider counts, source IDs, rights flags, response headers, redirects and timestamps. These logs can be committed to Git and are excluded from the static build. See [periodic logging](../reports/README.md) and [internal authorization cards](../internal/README.md). Default concurrency is four; lower `--workers` if providers rate-limit you. Do not run continuously.

The script deduplicates all camera views, including currently blocked views; entries without views use their embed or source URL. It performs GET requests but does not read or archive response bodies. It follows ordinary HTTPS redirects without bypassing access controls. Cookies are not retained or sent back. HTTP errors, timeouts and login/access challenges require manual review. A successful HTTP response can still be a login page, stale image or anti-bot challenge.

Enforced CSP `frame-ancestors` takes precedence over XFO in modern browsers; multiple CSP policies intersect. Report-only CSP does not block. Host wildcards, schemes, ports and self are evaluated for the supplied top-level origin; unsupported syntax yields review. Images are marked not applicable because these framing headers do not authorise or block image hotlinking. CSP from nested provider frames, script-based refusals and actual rendering require browser checks. No-block-observed means only that: it is not permission, rights clearance or proof the camera works. Reports do not automatically alter the catalog.

## Copyright and reuse policy discovery

The header script can also collect policy evidence, using only Python's standard library:

```powershell
# Headers plus policy discovery for the catalog:
python scripts/audit_headers.py --policies --site-origin https://danioxoli.github.io
# Policies only, keeping previous header reports in their own directory:
python scripts/audit_headers.py --policies-only --output output/policy-audit
# Small discovery sample:
python scripts/audit_headers.py --policies-only --limit 4 --policy-pages 3 --output output/policy-sample
```

The JSON report gains `policyEvidence`; `policies.csv` contains provider, endpoint host, camera IDs, page URL, topic labels, source excerpts, timestamps and fetch errors. The Markdown summary lists inspected provider/host groups. `--policies-only` explicitly skips header checks; it does not import previous results. A run overwrites reports in the selected output directory.

Discovery starts from catalog/provider terms URLs and endpoint-host homepages, then follows same-host links mentioning terms, copyright, licences, legal notices, embedding or partnerships. It inspects four pages per provider/host by default (`--policy-pages 1` to `10`), caches repeated URLs within a run, spaces requests and respects robots disallow/crawl-delay directives. If robots cannot be checked (except an absent 404 file), discovery is skipped. Cross-host redirects are reported for manual review, not followed. Endpoint-specific subdomains are separate groups; a full catalog run may take time.

The script extracts visible HTML/text without executing scripts, limits each page to 512 KiB, and retains up to eight short excerpts rather than archiving full pages. SHA-256 hashes of extracted text help compare saved runs, but changes can reflect navigation/footer changes rather than changed terms. Topic patterns cover common English, Italian, German and French phrases; they are not exhaustive. PDFs, script-rendered terms, gated pages and other languages require manual review. Error/challenge pages may also contain copyright text: a keyword match alone is not evidence of applicable terms.

Every group remains `manual-review-required`, with `legalClearance: false`. No evidence does not mean permission; a copyright footer does not prove embedding is prohibited. General platform terms may not cover a specific webcam, owner, advertising model or republication. Review the linked page and complete conditions before updating the catalog's rights flags; the script never updates those flags automatically.

## Browser privacy audit

Requires Node 22+, Google Chrome and Playwright for the audit only (the site still has no runtime dependencies):

```powershell
npm install --no-save --package-lock=false playwright
npm run dev
# In a second terminal, in the same repository:
node scripts/audit_privacy.mjs
# Optional real provider sample: this contacts that provider from your machine.
node scripts/audit_privacy.mjs --live --camera renon
```

Use `--url https://your-host/SnowCamDash/` to inspect a deployment. `--camera` accepts an embedded camera ID from `data/cameras.json`. Without `--live`, remote requests receive isolated local fixtures: it tests the application's activation gate, not provider tracking. Both modes collect request origins/paths by phase, cookie metadata without values, top-level storage keys, frame URLs and frame removal after stop. Reports are saved in timestamped `reports/privacy/` directories; a failed behavioural check exits nonzero. Query strings are omitted, but reports still contain source paths: review before sharing.

Repeat live samples across provider families, image sources, regions and browser settings. A single sample is not a catalog-wide audit. Third-party storage, fingerprinting, server-side logging, transfers and retention cannot be excluded by seeing no cookies. Stop removes embedded content; it cannot erase data already transmitted or provider cookies. Review any requests continuing after stop, including service workers. Source credits and providers should be checked against their own current policies.

## Human review still required

- Identify the publisher/controller and provide a working public privacy and removal contact. The private GitHub issues page is not an adequate general public contact.
- Document processing purposes, lawful bases, recipients, hosting logs, retention, international transfers and mechanisms for access, erasure and other data-subject requests. Complete the privacy notice before public launch; no identities or contact addresses have been invented here.
- Inspect each provider's tracking and cookie behaviour and obtain required prior consent. A click-to-load control limits unsolicited connections; it is not a blanket GDPR permission or a certified CMP. IP transmission alone does not mean that every iframe legally requires a Google-certified CMP. Nonessential storage/tracking and GDPR processing obligations must be assessed separately.
- Obtain and record source-specific embedding and commercial-use evidence; respect credits, watermarks, restrictions and revocations. Technical availability, an openness colour, an official embed button or attribution alone does not establish permission for every proposed use. Review recognisable people and number plates in footage.
- Do not defeat XFO/CSP, paywalls, domain keys or access restrictions. `robots.txt` is a crawler convention, not a copyright licence; `ai.txt` does not certify embedding rights or privacy compliance.

## AdSense readiness

The dashboard now includes original guidance on comparing elevations, timestamps, viewpoints and visibility, with clear original-source links and no ads over camera controls. This improves usefulness but does not establish that Google will find sufficient original value. Review resort-specific editorial material before monetisation; avoid mass-generated descriptions used merely to pad pages.

Do not put ads on empty panels, error states, consent dialogs or navigation-only screens. Keep ads clearly labelled and separate from enable/source controls, with less promotional material than publisher content. Do not obscure provider credits or imply affiliation. No ad code, advertising IDs, fictitious `ads.txt` entries or unconfigured CMP have been added.

Before serving Google ads, complete rights/privacy review, publisher details, substantive editorial review, and Google's current consent requirements for EEA/UK/Switzerland traffic using a Google-certified CMP integrating TCF where required. Test consent rejection, acceptance and withdrawal before ad/provider requests. This demo's activation button is not that integration. Google makes the approval decision; there is no guaranteed page structure, word count or disclaimer that prevents rejection.

## Primary references checked 24 November 2026

- [CJEU, VG Bild-Kunst, C-392/19](https://curia.europa.eu/juris/liste.jsf?num=C-392/19): authorised original publication and framing restrictions matter; absence of technical blocks does not resolve all rights or contractual questions.
- [Garante: cookie and tracking guidelines, 10 June 2021](https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9677876).
- [Google: replicated content](https://support.google.com/publisherpolicies/answer/11190248?hl=en): embedded content needs substantial added value.
- [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938?hl=en).
- [Google CMP requirements for publishers](https://support.google.com/adsense/answer/13554116?hl=en).

Validation: `python -m unittest discover -s tests -p "test_*.py"`, `npm test`, `npm run build`, and the browser privacy audit. Re-run header audits against the real deployment origin after catalog or provider-policy changes.

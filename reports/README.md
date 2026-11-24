# Periodic audit logs

Header/policy audits now write timestamped runs into `reports/audits/` by default. This directory is tracked by Git and excluded from the static site. Reports contain separate technical observations, authorization review snapshots and (with `--policies`) discovered policy evidence. Runs do not modify demo availability.

```powershell
python scripts/rights_registry.py
python scripts/audit_headers.py --site-origin https://danioxoli.github.io
# Include bounded policy discovery:
python scripts/audit_headers.py --policies --site-origin https://danioxoli.github.io
git add internal/authorizations.json reports/audits
git commit -m "audit: record periodic provider review"
git push
```

Audits run when invoked, not on a schedule. Files are saved locally first; Git commit/push is explicit. `--output` overrides the timestamped destination (and overwrites files there). `--limit` creates a clearly labelled sample. Reports include URL queries/headers and evidence excerpts: review before committing, particularly when new providers have signed URLs. Never commit credentials or private agreements. Browser privacy audits save dated diagnostics under `reports/privacy/` (or `--output`). Review their cookie names, source paths and failures before committing; values and URL queries are omitted. These are sample observations, not GDPR certification.

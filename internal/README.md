# Internal authorization reviews

This directory is versioned in the private repository but excluded from the static build. Do not put credentials, private emails or signed contracts here; record a reference to a separately secured document instead. Repository access is not a substitute for document security.

`authorizations.json` contains one review card per camera. Run `python scripts/rights_registry.py` after an import to add new cards and refresh inventory; manual review fields are preserved. Removed cameras are retained for history. The current catalog's rights flags are retained as `inventory.legacyRights`, not silently promoted into a verified permission.

Manually review `rightsHolder`, `embedding`, `commercialUse`, `imageHotlinking`, `thumbnailReuse` and `recording` separately. Use `unknown`, `permitted`, `conditional` or `prohibited`; document conditions in `notes`. Record source-specific URLs/document references in `permissionEvidence`, authorized domains, required attribution, reviewer and review dates. Record official widget URLs and evidence separately from partnership evidence. For cameras with multiple providers, explain precisely which endpoint each permission covers. Camera-wide permission must not be assumed for every view.

`reviewStatus` starts as `unreviewed`; use `in-review` or `reviewed` after a human assessment. Review status does not imply permission. The report does not automatically clear commercial publication, change colors or alter the demo. Official widgets and documented partnerships are preferred review targets, not automatic licences.

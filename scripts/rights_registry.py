"""Internal source reviews: never served by the static site or inferred from HTTP success."""
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / 'internal/authorizations.json'


def synchronize():
    cameras = json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf-8'))
    registry = json.loads(REGISTRY.read_text(encoding='utf-8')) if REGISTRY.exists() else {'schemaVersion': 1, 'cameras': {}}
    for cam in cameras:
        entry = registry['cameras'].setdefault(cam['id'], {
            'rightsHolder': cam.get('owner'),
            'reviewStatus': 'unreviewed',
            'embedding': 'unknown', 'commercialUse': 'unknown',
            'imageHotlinking': 'unknown', 'thumbnailReuse': 'unknown', 'recording': 'unknown',
            'officialWidget': {'status': 'unverified', 'url': None, 'evidence': []},
            'partnership': {'status': 'not-documented', 'evidence': []},
            'permissionEvidence': [], 'authorizedDomains': [],
            'requiredAttribution': cam.get('credit'),
            'reviewedBy': None, 'reviewedAt': None, 'reviewDueAt': None,
            'notes': 'Imported metadata is a lead for review, not proof of permission. Check each endpoint and its owner separately.',
        })
        # Refresh factual inventory only. Never overwrite a person's review or evidence.
        entry['inventory'] = {
            'name': cam['name'], 'location': cam['location'], 'provider': cam['provider'],
            'sourceUrl': cam['sourceUrl'], 'legacyRights': cam['rights'],
            'views': [{'url': v['url'], 'provider': v.get('provider', cam['provider']),
                       'kind': v.get('kind', 'webcam')} for v in cam.get('views', [])]
        }
    registry['inventoryUpdatedAt'] = datetime.now(timezone.utc).isoformat()
    REGISTRY.parent.mkdir(parents=True, exist_ok=True)
    REGISTRY.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Updated inventory for {len(cameras)} cameras; manual reviews preserved.')


def review_report(camera_ids):
    registry = json.loads(REGISTRY.read_text(encoding='utf-8')) if REGISTRY.exists() else {'cameras': {}}
    records = []
    for cid in sorted(camera_ids):
        entry = registry['cameras'].get(cid)
        if not entry:
            records.append({'cameraId': cid, 'reviewStatus': 'missing-record', 'commercialPublicationCleared': False})
            continue
        records.append({'cameraId': cid, **{k: v for k, v in entry.items() if k != 'inventory'},
                        'commercialPublicationCleared': False,
                        'publicationNote': 'Manual source-specific decision required; HTTP availability and keyword matches do not grant rights.'})
    return {'scope': 'cameras in this audit selection', 'reviewStatusCounts': dict(Counter(r['reviewStatus'] for r in records)),
            'preferredIntegration': 'Official widget with documented scope and attribution; record partnership evidence where applicable.',
            'demoBehaviour': 'Unchanged: technical availability governs demo viewing; this report never enables or disables a source.',
            'records': records}


if __name__ == '__main__':
    synchronize()

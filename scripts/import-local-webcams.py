"""Check and merge discovered public endpoints. Does not grant reuse permission."""
import concurrent.futures
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from audit_headers import check

ROOT = Path(__file__).resolve().parents[1]


def main():
    read = lambda path: json.loads((ROOT / path).read_text(encoding='utf-8'))
    candidates = read('internal/discovery/local-webcam-candidates.json')['entries']
    cameras, registry, inputs = read('data/cameras.json'), read('data/source-registry.json'), read('data/embed-inputs.json')
    items = {v['url']: {'url':v['url'], 'kind':v['kind'], 'providers':[urlsplit(v['url']).hostname],
                      'cameras':[c['id']], 'rights':['yellow']} for c in candidates for v in c['views']}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda item: check(item, 'https://danioxoli.github.io', 12), items.values()))
    by_id = {c['id']:c for c in cameras}
    added = 0
    for candidate in candidates:
        cid = candidate['id']
        if cid not in by_id:
            cam = {k:v for k,v in candidate.items() if k != 'views'}
            cam.update(provider=urlsplit(candidate['views'][0]['url']).hostname, owner=candidate['credit'],
                       creditUrl=candidate['sourceUrl'], sourceKind='camera-view', type='link', embedUrl=None,
                       art='alpine-1.svg', health=None, importVersion=5,
                       rights={'openness':'yellow','embedAllowed':False,'productionAllowed':False,
                               'basis':'Public source discovery; technical demo only. Rights not granted by accessibility.',
                               'termsUrl':'https://webcam.valtline.it/embed/terms' if 'valtline.it' in candidate['sourceUrl'] else None,
                               'reviewedAt':'2026-12-01', 'commercialUse':'Unverified', 'repostAllowed':False,
                               'restrictions':'Keep source attribution and original image proportions. No proxy, recording or rehosting. Official Valtline widgets require site-specific registration; no keys copied.',
                               'verification':'Endpoint reachability checked separately from permission and image freshness.'},
                       provenance=[{'type':'public-source-discovery','url':candidate['sourceUrl'],'reviewedAt':'2026-12-01'}])
            cameras.append(cam)
            by_id[cid] = cam
            added += 1
        current = inputs['assignments'].setdefault(cid, [])
        known = {v['url'] for v in current}
        current.extend(v for v in candidate['views'] if v['url'] not in known)
        if not any(r['id']==cid for r in registry['entries']):
            registry['entries'].append(by_id[cid])
    urls = set(items)
    inputs['checks'] = [c for c in inputs['checks'] if c['url'] not in urls]
    for result in results:
        inputs['checks'].append({'url':result['url'], 'status':result.get('httpStatus'), 'finalUrl':result.get('finalUrl'),
                                'xFrameOptions':', '.join(result.get('xFrameOptions',[])),
                                'csp':'; '.join(result.get('csp',[])), 'checkedAt':result['checkedAt'],
                                **({'error':result['reason']} if result['status'] in ('unverified','blocked','review') else {})})
    for name,value in [('data/cameras.json',cameras),('data/source-registry.json',registry),('data/embed-inputs.json',inputs)]:
        (ROOT / name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    folder = ROOT / 'reports/discovery-2026-12-01'
    folder.mkdir(parents=True,exist_ok=True)
    report={'checkedAt':datetime.now(timezone.utc).isoformat(),'addedSources':added,'candidateSources':len(candidates),
            'checkedEndpoints':len(results),'results':results,'legalClearance':False}
    (folder/'endpoint-checks.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Added {added} sources; checked {len(results)} endpoints',flush=True)


if __name__ == '__main__':
    main()

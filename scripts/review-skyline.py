"""Attach source-specific provider findings without replacing manual authorizations."""
import json
from pathlib import Path
from rights_registry import synchronize
synchronize()
p=Path('internal/authorizations.json'); data=json.loads(p.read_text(encoding='utf-8'))
mappings=json.loads(Path('internal/discovery/skyline-import-2026-12-11.json').read_text(encoding='utf-8'))['mappings']
for m in mappings:
 review=data['cameras'][m['cameraId']]
 reviews=review.setdefault('providerPolicyReviews',[])
 reviews[:]=[r for r in reviews if r.get('sourceUrl')!=m['sourceUrl']]
 reviews.append({'sourceUrl':m['sourceUrl'],'endpoint':m['url'],'providerPolicyId':m['providerPolicyId'],'checkedAt':'2026-12-11','officialWidget':'Documented Skyline Share / Embed HTML' if m['kind']=='image' else 'Public YouTube embed; broadcaster-specific review required','commercialUse':'Written permission required; not obtained' if m['kind']=='image' else 'Not verified','partnership':'Not documented','productionAllowed':False,'policyRecord':'internal/skyline-provider-policy.json','technicalEvidence':'internal/discovery/skyline-endpoints-2026-12-11.json'})
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Attached provider policy evidence to {len(mappings)} discovery records.')

"""Read-only framing audit. Python 3.10+, standard library only; never a rights clearance."""
import argparse
import concurrent.futures
import csv
import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parents[1]


def origin(url):
    p = urlsplit(url)
    return (p.scheme.lower(), (p.hostname or '').lower(), p.port or (443 if p.scheme == 'https' else 80))


def matches(token, site, target):
    if token == "'none'":
        return False
    if token == "'self'":
        return origin(site) == origin(target)
    if token == '*':
        return True
    if re.fullmatch(r'https?:', token):
        return origin(site)[0] == token[:-1]
    # Unsupported or malformed expressions require browser review, never an allow verdict.
    if not re.fullmatch(r'(https?://)?(?:\*\.)?[a-zA-Z0-9.-]+(?::(?:\d+|\*))?', token):
        return None
    scheme = token.split('://')[0] if '://' in token else origin(target)[0]
    host = token.split('://')[-1]
    host, sep, port = host.partition(':')
    ss, sh, sp = origin(site)
    hm = sh.endswith('.' + host[2:]) if host.startswith('*.') else sh == host.lower()
    return ss == scheme and hm and (port == '*' or sp == (int(port) if sep else (443 if scheme == 'https' else 80)))


def evaluate(headers, site, target, kind='webcam'):
    if kind == 'image':
        return 'not-applicable', 'XFO/frame-ancestors do not govern image hotlinking; review rights and browser loading separately.'
    policies = []
    for value in headers.get_all('Content-Security-Policy', []):
        for policy in value.split(','):
            for directive in policy.split(';'):
                words = directive.strip().split()
                if words and words[0].lower() == 'frame-ancestors':
                    policies.append(words[1:])
                    break
    if policies:
        uncertain = False
        for tokens in policies:
            results = [matches(t, site, target) for t in tokens]
            if not any(r is True for r in results):
                if None in results:
                    uncertain = True
                else:
                    return 'blocked', 'Enforced CSP frame-ancestors excludes the supplied site origin.'
        return ('review', 'Unsupported CSP expression; verify in a browser.') if uncertain else ('no-block-observed', 'Enforced frame-ancestors permits this origin; not permission to reuse.')
    values = [v.strip().upper() for value in headers.get_all('X-Frame-Options', []) for v in value.split(',')]
    if 'DENY' in values or ('SAMEORIGIN' in values and origin(site) != origin(target)):
        return 'blocked', 'X-Frame-Options blocks this origin.'
    if any(v not in ('DENY', 'SAMEORIGIN') for v in values):
        return 'review', 'Unrecognised/obsolete X-Frame-Options directive.'
    return 'no-block-observed', 'No applicable header block observed; this is not legal clearance or proof the frame works.'


class Redirects(HTTPRedirectHandler):
    def __init__(self):
        self.chain = []

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        self.chain.append({'url': req.full_url, 'status': code, 'location': newurl})
        if urlsplit(newurl).scheme != 'https':
            raise ValueError('Non-HTTPS redirect refused')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def inventory():
    entries = {}
    for cam in json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf-8')):
        views = cam.get('views') or [{'url': cam.get('embedUrl') or cam['sourceUrl'], 'kind': 'source-page'}]
        for view in views:
            key = (view['url'], view.get('kind', 'webcam'))
            item = entries.setdefault(key, {'url': key[0], 'kind': key[1], 'providers': [], 'cameras': [], 'rights': []})
            for field, value in [('providers', view.get('provider') or cam['provider']), ('cameras', cam['id']), ('rights', cam['rights']['openness'])]:
                if value not in item[field]:
                    item[field].append(value)
    return list(entries.values())


def check(item, site, timeout):
    result = dict(item, checkedAt=datetime.now(timezone.utc).isoformat())
    redirects = Redirects()
    try:
        if urlsplit(item['url']).scheme != 'https':
            raise ValueError('Only HTTPS endpoints are audited')
        req = Request(item['url'], headers={'User-Agent': 'SnowCamDash-HeaderAudit/1.0', 'Accept': 'text/html,image/*;q=0.8'})
        try:
            response = build_opener(redirects).open(req, timeout=timeout)
        except HTTPError as exc:
            response = exc
        with response:
            headers, status, final = response.headers, response.code, response.url
            # Read no response body: no videos, images or page content are archived.
            verdict, reason = evaluate(headers, site, final, item['kind'])
            if not 200 <= status < 300:
                verdict, reason = 'unverified', f'HTTP {status}; no successful representation audited.'
            result.update(status=verdict, reason=reason, httpStatus=status, finalUrl=final,
                          xFrameOptions=headers.get_all('X-Frame-Options', []),
                          csp=headers.get_all('Content-Security-Policy', []),
                          cspReportOnly=headers.get_all('Content-Security-Policy-Report-Only', []),
                          setsCookies=bool(headers.get_all('Set-Cookie', [])))
    except Exception as exc:
        result.update(status='unverified', reason=str(exc))
    result['redirects'] = redirects.chain
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site-origin', default='http://127.0.0.1:4173')
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--timeout', type=float, default=15)
    parser.add_argument('--limit', type=int, default=0, help='Sample only; zero audits the entire catalog')
    parser.add_argument('--output', type=Path, default=ROOT / 'reports/audits' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
    parser.add_argument('--policies', action='store_true', help='Also discover copyright/reuse policy evidence')
    parser.add_argument('--policies-only', action='store_true', help='Discover policies without repeating header requests')
    parser.add_argument('--policy-pages', type=int, default=4, help='Maximum pages per provider/endpoint host (1-10)')
    args = parser.parse_args()
    if not 1 <= args.policy_pages <= 10 or args.limit < 0:
        parser.error('--policy-pages must be 1-10 and --limit must be nonnegative')
    if urlsplit(args.site_origin).scheme not in ('http', 'https') or not urlsplit(args.site_origin).hostname:
        parser.error('--site-origin must be an HTTP(S) origin')
    items = inventory()
    total = len(items)
    if args.limit:
        items = items[:args.limit]
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(args.workers, 8))) as pool:
        rows = [] if args.policies_only else list(pool.map(lambda item: check(item, args.site_origin, args.timeout), items))
    counts = dict(Counter(r['status'] for r in rows))
    providers = {}
    for row in rows:
        for provider in row['providers']:
            counts_for_provider = providers.setdefault(provider, Counter())
            counts_for_provider[row['status']] += 1
    report = {'siteOrigin': args.site_origin, 'catalogEndpoints': total, 'auditedEndpoints': len(rows),
              'headerAuditStatus': 'skipped' if args.policies_only else 'performed',
              'scope': 'complete' if len(rows) == total else 'sample', 'summary': counts,
              'providers': providers, 'legalClearance': False, 'results': rows}
    from rights_registry import review_report
    report['authorizationReview'] = review_report({cid for item in items for cid in item['cameras']})
    if args.policies or args.policies_only:
        from audit_policies import audit
        report['policyEvidence'] = audit(ROOT, items, args.timeout, args.policy_pages)
        report['policyEvidence']['scope'] = 'complete inventory, bounded discovery' if len(items) == total else 'sample, bounded discovery'
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    with (args.output / 'authorizations.csv').open('w', newline='', encoding='utf-8-sig') as f:
        writer = csv.writer(f)
        writer.writerow(['Camera ID', 'Review status', 'Embedding', 'Commercial use', 'Official widget', 'Partnership', 'Evidence references', 'Notes'])
        for record in report['authorizationReview']['records']:
            values = [record['cameraId'], record['reviewStatus'], record.get('embedding', 'unknown'),
                      record.get('commercialUse', 'unknown'), record.get('officialWidget', {}).get('status', 'unverified'),
                      record.get('partnership', {}).get('status', 'not-documented'),
                      json.dumps(record.get('permissionEvidence', []), ensure_ascii=False), record.get('notes', '')]
            writer.writerow(["'" + v if v.lstrip().startswith(('=', '+', '-', '@')) else v for v in values])
    with (args.output / 'report.csv').open('w', newline='', encoding='utf-8-sig') as f:
        writer = csv.writer(f)
        writer.writerow(['Providers', 'URL', 'Kind', 'Result', 'Reason', 'Rights flags', 'HTTP', 'XFO', 'CSP'])
        for r in rows:
            writer.writerow(['; '.join(r['providers']), r['url'], r['kind'], r['status'], r['reason'], ', '.join(r['rights']), r.get('httpStatus'), r.get('xFrameOptions'), r.get('csp')])
    lines = ['# Header audit', '', f'Origin: {args.site_origin}. Audited {len(rows)}/{total} endpoints.', '',
             'Technical observations only. No legal or GDPR certification. No catalog entries changed.', '', '| Provider | Results |', '| --- | --- |']
    lines += [f'| {p.replace(chr(124), " ")} | {dict(c)} |' for p, c in sorted(providers.items())]
    lines += ['', '## Separate authorization review', '',
              str(report['authorizationReview']['reviewStatusCounts']), '',
              report['authorizationReview']['preferredIntegration'], '',
              report['authorizationReview']['demoBehaviour'], '',
              'See authorizationReview in report.json. Unknown rights are not permission. Official-widget and partnership evidence require manual verification.']
    if 'policyEvidence' in report:
        lines += ['', '## Copyright and reuse evidence', '', 'All findings require human review. No automatic permission or prohibition decision. See policies.csv for excerpts and report.json for provenance, timestamps, hashes and crawl errors.', '']
        with (args.output / 'policies.csv').open('w', newline='', encoding='utf-8-sig') as f:
            writer = csv.writer(f)
            writer.writerow(['Provider', 'Endpoint host', 'Camera IDs', 'Policy URL', 'Status', 'Topics', 'Excerpt', 'Checked at', 'Error'])
            for group in report['policyEvidence']['results']:
                lines.append(f"- {group['provider']}: {group['endpointHost']} — {len(group['pages'])} pages inspected; manual review required.")
                for page in group['pages']:
                    for evidence in page['evidence'] or [{'topics': [], 'excerpt': ''}]:
                        values = [group['provider'], group['endpointHost'], '; '.join(group['cameras']), page['url'], page['status'], '; '.join(evidence['topics']), evidence['excerpt'], page['checkedAt'], page.get('reason', '')]
                        writer.writerow(["'" + v if v.lstrip().startswith(('=', '+', '-', '@')) else v for v in values])
    (args.output / 'README.md').write_text('\n'.join(lines), encoding='utf-8')
    print(json.dumps({'output': str(args.output), 'summary': counts, 'audited': len(rows), 'total': total}))


if __name__ == '__main__':
    main()

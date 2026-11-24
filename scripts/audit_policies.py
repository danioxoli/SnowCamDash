"""Bounded policy discovery. Evidence candidates only, never legal decisions."""
import hashlib
import json
import re
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, urldefrag
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser

AGENT = 'SnowCamDash-PolicyAudit'
LINK = re.compile(r'terms|copyright|licen[cs]|legal|impressum|nutzungs|bedingungen|diritti|condizioni|utilizzo|mentions|utilisation|embed|einbind|partner', re.I)
TOPICS = {
    'embedding': r'embed|iframe|framing|einbind|incorpor|intégr',
    'commercial-use': r'commercial|kommerziell|werbung|pubblicit|publicit',
    'reuse-and-rights': r'copyright|all rights reserved|tutti i diritti|tous droits|urheber|riprodu|reproduc|redistribut|re.?publish|licen[cs]|riutilizz|reuse',
    'permission-or-restriction': r'permission|consent|authori[sz]|autorizz|vietat|prohibit|not permitted|not allowed|interdit|genehmigung|verbot',
    'attribution': r'attribution|credit|attribuz|quellen|watermark|fonte|source link',
}


def safe_url(value):
    try:
        u = urlsplit(value)
        return u.scheme == 'https' and bool(u.hostname) and not u.username and not u.password and u.port in (None, 443)
    except ValueError:
        return False


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.links = [], []
        self.hidden = 0
        self.anchor = None

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'noscript'):
            self.hidden += 1
        if self.hidden:
            return
        if tag == 'a':
            self.anchor = [dict(attrs).get('href', ''), '']
        if tag in ('p', 'div', 'li', 'h1', 'h2', 'h3', 'br'):
            self.parts.append('\n')

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'noscript'):
            self.hidden = max(0, self.hidden - 1)
        if tag == 'a' and self.anchor:
            self.links.append(tuple(self.anchor))
            self.anchor = None
        if tag in ('p', 'div', 'li'):
            self.parts.append('\n')

    def handle_data(self, value):
        if not self.hidden:
            self.parts.append(value)
            if self.anchor:
                self.anchor[1] += value


def extract(html, url):
    page = Page()
    page.feed(html)
    text = '\n'.join(' '.join(line.split()) for line in ''.join(page.parts).splitlines() if line.strip())
    evidence, seen = [], set()
    for line in text.splitlines():
        topics = [name for name, pattern in TOPICS.items() if re.search(pattern, line, re.I)]
        if topics and line not in seen:
            seen.add(line)
            # Preserve negations in the source text, never translate snippets into allow/deny decisions.
            evidence.append({'topics': topics, 'excerpt': ' '.join(line.split()[:60]), 'truncated': len(line.split()) > 60})
    # Prefer substantive conditions over short navigation labels and duplicate footer text.
    evidence.sort(key=lambda e: (len(e['excerpt'].split()) >= 8,
                                'permission-or-restriction' in e['topics'], len(e['topics'])), reverse=True)
    evidence = evidence[:8]
    links = []
    for href, label in page.links:
        target = urldefrag(urljoin(url, href))[0]
        if safe_url(target) and urlsplit(target).netloc == urlsplit(url).netloc and LINK.search(label + ' ' + href) and target not in links:
            links.append(target)
    return text, evidence, links


class SiteRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not safe_url(newurl) or urlsplit(newurl).netloc != urlsplit(req.full_url).netloc:
            raise ValueError('Cross-host or unsafe redirect: review destination manually')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Fetcher:
    def __init__(self, timeout):
        self.timeout, self.cache, self.robots, self.last = timeout, {}, {}, {}
        self.opener = build_opener(SiteRedirects())

    def request(self, url):
        host = urlsplit(url).netloc
        time.sleep(max(0, 0.5 - (time.monotonic() - self.last.get(host, 0))))
        self.last[host] = time.monotonic()
        req = Request(url, headers={'User-Agent': AGENT + '/1.0', 'Accept': 'text/html,text/plain;q=0.8'})
        return self.opener.open(req, timeout=self.timeout)

    def allowed(self, url):
        u = urlsplit(url)
        base = f'{u.scheme}://{u.netloc}'
        if base not in self.robots:
            try:
                with self.request(base + '/robots.txt') as response:
                    raw = response.read(262145)
                    if len(raw) > 262144:
                        raise ValueError('Oversized robots.txt')
                    parser = RobotFileParser()
                    parser.parse(raw.decode('utf-8', errors='replace').splitlines())
                    self.robots[base] = parser
            except HTTPError as exc:
                self.robots[base] = True if exc.code == 404 else False
            except Exception:
                self.robots[base] = False
        rule = self.robots[base]
        if isinstance(rule, bool):
            return rule
        delay = rule.crawl_delay(AGENT) or rule.crawl_delay('*') or 0
        if delay > 10:
            return False
        time.sleep(max(0, delay - (time.monotonic() - self.last.get(u.netloc, 0))))
        return rule.can_fetch(AGENT, url)

    def fetch(self, url):
        if url in self.cache:
            return self.cache[url]
        row = {'url': url, 'checkedAt': datetime.now(timezone.utc).isoformat(), 'evidence': [], 'links': []}
        try:
            if not safe_url(url):
                raise ValueError('Unsafe/non-HTTPS URL')
            if not self.allowed(url):
                raise ValueError('Robots restriction or robots.txt unavailable; skipped')
            with self.request(url) as response:
                row.update(finalUrl=response.url, httpStatus=response.status)
                if response.headers.get_content_type() not in ('text/html', 'text/plain', 'application/xhtml+xml'):
                    raise ValueError('Not an HTML/text page (PDF and media need manual review)')
                raw = response.read(524289)
                row['bodyTruncated'] = len(raw) > 524288
                html = raw[:524288].decode(response.headers.get_content_charset() or 'utf-8', errors='replace')
                text, evidence, links = extract(html, response.url)
                row.update(status='evidence-found' if evidence else 'no-evidence-found', evidence=evidence,
                           links=links, textHash=hashlib.sha256(text.encode('utf-8')).hexdigest())
        except Exception as exc:
            row.update(status='unverified', reason=str(exc))
        self.cache[url] = row
        return row


def audit(root, items, timeout, page_limit=4):
    cameras = {c['id']: c for c in json.loads((root / 'data/cameras.json').read_text(encoding='utf-8'))}
    policies = json.loads((root / 'data/providers.json').read_text(encoding='utf-8'))['policies']
    known = {p['provider']: p.get('termsUrl') for p in policies}
    groups = {}
    for item in items:
        for provider in item['providers']:
            host = urlsplit(item['url']).netloc
            group = groups.setdefault((provider, host), {'provider': provider, 'endpointHost': host, 'cameras': [], 'seeds': []})
            seeds = [known.get(provider)]
            for cid in item['cameras']:
                if cid not in group['cameras']:
                    group['cameras'].append(cid)
                cam = cameras[cid]
                # Resort terms apply to that source, not automatically to every upstream provider.
                if cam['provider'] == provider:
                    seeds.append(cam['rights'].get('termsUrl'))
            seeds.append('https://' + host + '/')
            for seed in seeds:
                if seed and safe_url(seed) and seed not in group['seeds']:
                    group['seeds'].append(seed)
    fetcher, results = Fetcher(timeout), []
    for group in groups.values():
        queue, seen, pages = list(group['seeds']), set(), []
        while queue and len(pages) < page_limit:
            url = queue.pop(0)
            if url in seen:
                continue
            seen.add(url)
            page = fetcher.fetch(url)
            pages.append({k: v for k, v in page.items() if k != 'links'})
            queue.extend(link for link in page['links'] if link not in seen and link not in queue)
        results.append(dict(group, pages=pages, status='manual-review-required', legalClearance=False,
                            discoveryTruncated=bool(queue)))
    return {'method': 'bounded same-host HTML link discovery plus catalog terms URLs',
            'pageLimitPerProviderHost': page_limit, 'providerHostGroups': len(results),
            'limitations': ['Keywords are evidence candidates, not legal interpretation.', 'No evidence is not permission. General terms may not cover the specific camera or commercial use.', 'JavaScript-rendered policies, PDFs, other languages and cross-host redirects require manual review.', 'Robots rules control this crawler, not reuse rights. No rights colours are changed.'],
            'results': results}

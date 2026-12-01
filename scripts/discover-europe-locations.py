"""Read factual resort names from the public, paginated Skipedia directory."""
import hashlib
import json
import re
import time
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://skipedia.org'
AGENT = 'ChatGPT-User'
COUNTRIES = {'at':'Austria','fr':'France','ch':'Switzerland','it':'Italy','de':'Germany','fi':'Finland',
             'no':'Norway','se':'Sweden','es':'Spain','ad':'Andorra','pl':'Poland','cz':'Czechia','sk':'Slovakia',
             'si':'Slovenia','hr':'Croatia','ba':'Bosnia and Herzegovina','rs':'Serbia','me':'Montenegro',
             'mk':'North Macedonia','bg':'Bulgaria','ro':'Romania','ua':'Ukraine','ru':'Russia','by':'Belarus',
             'ee':'Estonia','lv':'Latvia','lt':'Lithuania','gb':'United Kingdom','uk':'United Kingdom',
             'is':'Iceland','gr':'Greece','tr':'Turkey','ge':'Georgia','am':'Armenia','az':'Azerbaijan',
             'pt':'Portugal','be':'Belgium','nl':'Netherlands','li':'Liechtenstein','hu':'Hungary',
             'al':'Albania','cy':'Cyprus','dk':'Denmark','sm':'San Marino','xk':'Kosovo'}


class Cards(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = None
        self.cards = {}
        self.heading_depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a' and 'group grid' in a.get('class', ''):
            self.active = {'url': BASE + a['href']}
        if tag == 'img' and self.active is not None:
            flag = re.search(r'/flags/([a-z]+)\.svg', a.get('src', ''))
            if flag:
                self.active['country'] = COUNTRIES.get(flag[1], flag[1].upper())
        if tag == 'div' and self.active is not None:
            if self.heading_depth:
                self.heading_depth += 1
            elif 'font-extrabold' in a.get('class', '') and 'leading-tight' in a.get('class', ''):
                self.heading_depth = 1
                self.active['name'] = ''

    def handle_data(self, data):
        if self.active is not None and self.heading_depth:
            self.active['name'] += data

    def handle_endtag(self, tag):
        if tag == 'div' and self.heading_depth:
            self.heading_depth -= 1
        if tag == 'a' and self.active:
            if 'name' in self.active:
                self.active['name'] = ' '.join(self.active['name'].split())
            self.cards[self.active['url']] = self.active
            self.active = None
            self.heading_depth = 0


def main():
    def fetch(url):
        with urlopen(Request(url, headers={'User-Agent': AGENT + ' (SnowCamDash location research)'}), timeout=25) as response:
            return response.read(2500000).decode('utf-8')
    robots = RobotFileParser()
    # Empty/comment-only lines do not terminate a REP group. urllib otherwise
    # drops a user-agent block when an empty line precedes its first directive.
    robots.parse([line for line in fetch(BASE + '/robots.txt').splitlines()
                  if line.strip() and not line.lstrip().startswith('#')])
    delay = max(3, robots.crawl_delay(AGENT) or 0)
    entries, checked, expected, last_page = {}, [], None, 1
    cache = ROOT / 'tmp/skipedia-pages'
    cache.mkdir(parents=True, exist_ok=True)
    page = 1
    while page <= last_page:
        url = f'{BASE}/it/europe?page={page}'
        if not robots.can_fetch(AGENT, url):
            raise RuntimeError('Directory discovery disallowed by robots.txt')
        cached = cache / f'{page}.html'
        if cached.exists() and '--refresh' not in sys.argv:
            html = cached.read_text(encoding='utf-8')
        else:
            time.sleep(delay)
            html = fetch(url)
            cached.write_text(html, encoding='utf-8')
        if page == 1:
            last_page = max(map(int, re.findall(r'/it/europe\?page=(\d+)', html)))
            match = re.search(r'(\d+)(?:<!--.*?-->|\s)*stazioni sciistiche', html)
            expected = int(match[1]) if match else None
        cards = Cards()
        cards.feed(html)
        if not cards.cards:
            raise RuntimeError(f'No location cards on page {page}; refusing a silent partial import')
        for item in cards.cards.values():
            if not item.get('name') or not item.get('country'):
                raise RuntimeError(f'Incomplete card: {item}')
            item['id'] = 'place-' + hashlib.sha256(item['url'].encode()).hexdigest()[:16]
            item['discoveredOn'] = url
            entries[item['url']] = item
        checked.append({'url': url, 'records': len(cards.cards)})
        if page % 5 == 0:
            print(f'Pages {page}/{last_page}; {len(entries)} locations', flush=True)
        page += 1
    result = {'source': BASE + '/it/europe', 'checkedAt': datetime.now(timezone.utc).isoformat(),
              'pages': checked, 'expectedCount': expected, 'count': len(entries),
              'scope': 'All observed European directory pages; not an exhaustive list of mountain places.',
              'entries': list(entries.values())}
    result['duplicateCards'] = sum(p['records'] for p in checked) - len(entries)
    result['countMatchesDirectory'] = expected == len(entries) if expected is not None else None
    # Ties in the provider's ranking can repeat entries on different pages.
    # Preserve the discrepancy instead of inventing missing places or completeness.
    folder = ROOT / 'internal/discovery'
    folder.mkdir(parents=True, exist_ok=True)
    (folder / 'europe-locations.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'Saved {len(entries)} locations from {len(checked)} pages', flush=True)


if __name__ == '__main__':
    main()

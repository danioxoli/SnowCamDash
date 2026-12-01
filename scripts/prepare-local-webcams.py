"""Extract camera URLs from saved public discovery pages, never from thumbnails or credentials."""
import hashlib
import json
import re
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


def text(value):
    return ' '.join(unescape(re.sub('<[^>]+>', '', value)).split())


def main():
    rows = json.loads((ROOT / 'tmp/local-pages-results.json').read_text(encoding='utf-8'))
    output = []
    for row in rows:
        if row.get('status') != 200:
            continue
        url = row['url']
        html = (ROOT / row['path']).read_text(encoding='utf-8')
        tags = Tags()
        tags.feed(html)
        heading = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S)
        name = text(heading[1]) if heading else ''
        views, region, country, credit = [], 'Lombardia', 'Italy', urlsplit(url).hostname
        location, target_id = name, None
        def image(src, label, base=url):
            endpoint = urljoin(base, unescape(src))
            if endpoint.startswith('https://') and not any(v['url'] == endpoint for v in views):
                views.append({'url': endpoint, 'label': label, 'kind': 'image', 'discoveredOn': url})
        if 'webcam.valtline.it/webcam-' in url:
            graphs = []
            for block in re.findall(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S):
                try:
                    obj = json.loads(block)
                    graphs += obj.get('@graph', [obj])
                except ValueError:
                    pass
            pictures = [o for o in graphs if o.get('@type') == 'ImageObject' and o.get('representativeOfPage')]
            if not pictures:
                continue  # region/navigation pages are not cameras
            crumbs = next((o['itemListElement'] for o in graphs if o.get('@type') == 'BreadcrumbList'), [])
            region = crumbs[1]['name'] if len(crumbs) > 2 else 'Alps'
            country = 'Switzerland' if region in ('Engadina', 'Valposchiavo', 'Val Müstair') or 'Soglio' in name else 'Italy'
            location = re.sub(r'^Webcam\s+', '', name)
            credit = 'Valtline · ' + pictures[0].get('creditText', 'Camera operator')
            for embed in row['embeds']:
                endpoint = embed['url']
                if re.search(r'^https://(?:webtv\.feratel\.com|[^/]+\.panomax\.com|[^/]+\.roundshot\.com|www\.youtube(?:-nocookie)?\.com)/', endpoint):
                    if not any(v['url'] == endpoint for v in views):
                        views.append({'url': endpoint, 'label': location+' — provider view', 'kind': 'webcam', 'discoveredOn': url})
            for pic in pictures:
                image(pic['contentUrl'], location+' — latest image')
        elif 'lavalsassina.com/webcam_id-' in url:
            region = 'Valsassina'
            # Only the main, explicitly labelled image, not the related-camera gallery.
            for tag, a in tags.tags:
                if tag == 'img' and a.get('alt') == name and 'img-responsive' in a.get('class', ''):
                    image(a['src'], name)
            location = {'Vista sulla Grigna da Barzio': 'Barzio', 'Piani di Bobbio: Arrivo cabinovia': 'Piani di Bobbio',
                        "Piani d’Erna: Vista su Lecco": "Piani d'Erna", "Piani d'Erna: Vista su Lecco": "Piani d'Erna",
                        'Centro di Moggio': 'Moggio', 'Panoramica su Moggio': 'Moggio',
                        'Mandello del Lario verso la Grigna': 'Mandello del Lario',
                        'Vista dal Rifugio Nicola': 'Rifugio Nicola',
                        'Zuccone Campelli dal Monte Orscellera': 'Monte Orscellera'}.get(name, name)
        elif 'mtbi.it/bike/bormio/webcam/' in url:
            location = 'Oga' if '/oga-' in url else 'Bormio'
            for tag, a in tags.tags:
                if tag == 'img' and 'camerawd' in a.get('class', ''):
                    image(a.get('data-src', a.get('src', '')), 'Oga — Albergo al Forte' if 'al-forte' in url else text(name).replace('Webcam Bormio ', ''))
            for embed in row['embeds']:
                if re.search('panomax|feratel|roundshot', embed['url']):
                    views.append({'url': embed['url'], 'label': name, 'kind': 'webcam', 'discoveredOn': url})
            credit = 'Camera owner credited by MTBi'
        elif 'colere.it/webcam' in url:
            location, name, target_id = 'Colere (Presolana)', 'Colere — camera views', 'census-italy-colere-presolana'
            for tag, a in tags.tags:
                if tag == 'img' and a.get('src', '').startswith('https://www.furaco.it/webcam/colere/'):
                    part = a['src'].split('/')[-2]
                    image(a['src'], {'polzone':'Malga Polzone','ferrantino':'Ferrantino','cimabianca':'Cima Bianca'}[part])
            credit = 'Colere Infinite Mountain / Furaco'
        elif url == 'https://foppolowebcam.com/':
            location, name, credit = 'Foppolo', 'Foppolo and Rifugio Montebello', 'Camera owners credited by Foppolo Webcam'
            for tag, a in tags.tags:
                if tag == 'img' and re.search(r'(residencek2\.com/webcam/|clan2cdm\.it/public_html/webcam)', a.get('src', '')):
                    image(a['src'], a.get('alt') or 'Foppolo — '+a['src'].split('/')[-1].removesuffix('.jpg'))
            for embed in row['embeds']:
                # Twitch URLs restricted to a different parent domain are not copied.
                if embed['url'].startswith('https://stream.orobiemeteo.com/'):
                    views.append({'url': embed['url'], 'label': 'Foppolo — provider stream', 'kind': 'webcam', 'discoveredOn': url})
        elif 'relivecam.com/it/webcam/Italia/Lombardia/Lecco/Margno/Pian-delle-Betulle.html' in url:
            location, name, credit = 'Pian delle Betulle - Alpe di Paglio', 'Pian delle Betulle — provider website', 'ReLiveCam'
            # Keep the actual provider page/branding rather than extracting its HLS stream.
            views = [{'url': url, 'label': 'Pian delle Betulle — ReLiveCam', 'kind':'source-page', 'discoveredOn':url}]
        else:
            continue
        if views:
            output.append({'id': target_id or 'discovery-'+hashlib.sha256(url.encode()).hexdigest()[:16],
                           'country':country,'region':region,'location':location,'name':name,'sourceUrl':url,
                           'credit':credit,'views':views})
    # De-duplicate identical endpoints across the source's locality and camera pages.
    seen = set()
    for item in output:
        item['views'] = [v for v in item['views'] if v['url'] not in seen and not seen.add(v['url'])]
    output = [item for item in output if item['views']]
    folder = ROOT / 'internal/discovery'
    folder.mkdir(parents=True, exist_ok=True)
    (folder / 'local-webcam-candidates.json').write_text(json.dumps({'checkedAt':'2026-12-01', 'entries':output}, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'{len(output)} source records; {sum(len(e["views"]) for e in output)} candidate endpoints')


if __name__ == '__main__':
    main()

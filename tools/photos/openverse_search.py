#!/usr/bin/env python3
"""Find freely licensed watch photos through Openverse (Flickr-hosted images).

Openverse (https://openverse.org) indexes openly licensed images. This script
searches it for every model family in the catalogue, keeps only images whose
licence allows commercial use AND modification (CC0, public domain, CC BY,
CC BY-SA), and downloads a small preview of each for review on contact sheets.

Anonymous Openverse use is limited (about 100 requests a minute and 1,000 a
day), so the queries are few and broad, and results are cached: re-running
skips queries that already ran.

Usage (from the repository root):
    node tools/photos/export_catalog.js > tools/photos/cache/catalog.json
    python3 tools/photos/openverse_search.py            # search + previews
    python3 tools/photos/openverse_search.py --previews  # previews only
Output: tools/photos/cache/ov_pools.json and cache/ov_previews/<id>.jpg
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
PREVIEWS = os.path.join(CACHE, 'ov_previews')
OUT = os.path.join(CACHE, 'ov_pools.json')
API = 'https://api.openverse.org/v1/images/'
UA = 'MeridianCatalogPhotoTool/1.0 (static site image curation)'
OK_LICENCES = {'by', 'by-sa', 'cc0', 'pdm'}

# (query, pages, [collections it feeds])
QUERIES = [
    ('rolex submariner', 3, ['submariner']),
    ('rolex daytona', 3, ['cosmograph-daytona']),
    ('rolex gmt master', 3, ['gmt-master-ii']),
    ('rolex datejust', 3, ['datejust']),
    ('rolex day-date', 2, ['day-date']),
    ('rolex president', 1, ['day-date', 'datejust']),
    ('rolex oyster perpetual', 2, ['oyster-perpetual', 'datejust']),
    ('rolex explorer', 2, ['explorer', 'explorer-ii']),
    ('rolex sea-dweller', 1, ['sea-dweller', 'deepsea']),
    ('rolex deepsea', 1, ['deepsea', 'sea-dweller']),
    ('rolex yacht-master', 2, ['yacht-master', 'yacht-master-ii']),
    ('rolex sky-dweller', 1, ['sky-dweller']),
    ('rolex milgauss', 1, ['milgauss']),
    ('rolex air-king', 1, ['air-king']),
    ('rolex cellini', 1, ['cellini']),
    ('rolex 1908', 1, ['1908']),
    ('rolex land-dweller', 1, ['land-dweller']),
    ('rolex pearlmaster', 1, ['pearlmaster']),
    ('rolex oysterquartz', 1, ['oysterquartz']),
    ('audemars piguet royal oak', 3, ['royal-oak', 'royal-oak-offshore']),
    ('royal oak offshore', 2, ['royal-oak-offshore']),
    ('richard mille', 3, ['rm-sport', 'rm-chronograph', 'rm-tourbillon', 'rm-women']),
    ('omega speedmaster', 3, ['speedmaster']),
    ('omega seamaster', 3, ['seamaster-diver-300m', 'seamaster-300', 'seamaster-planet-ocean', 'seamaster-aqua-terra']),
    ('omega planet ocean', 1, ['seamaster-planet-ocean']),
    ('omega aqua terra', 1, ['seamaster-aqua-terra']),
    ('omega constellation', 1, ['constellation']),
    ('panerai luminor', 2, ['luminor', 'submersible']),
    ('panerai submersible', 1, ['submersible']),
    ('panerai radiomir', 1, ['radiomir']),
    ('panerai', 1, ['luminor', 'radiomir', 'submersible']),
    ('heuer monaco', 2, ['monaco']),
    ('heuer carrera', 2, ['carrera']),
    ('tag heuer aquaracer', 1, ['aquaracer']),
    ('heuer autavia', 1, ['autavia']),
]
BRAND_WORD = {'rolex': 'rolex', 'audemars-piguet': 'audemars|royal oak|\\bap\\b', 'richard-mille': 'richard mille|\\brm ?\\d',
              'omega': 'omega', 'panerai': 'panerai|luminor|radiomir', 'tag-heuer': 'heuer'}
SKIP = re.compile(r'\b(logo|store|shop window|boutique|sign|building|advert|poster|billboard|clock|car|cars|boat|yacht club|race|golf|tennis|sailing|regatta|tournament|trophy|museum|exhibition hall)\b', re.I)


def get(url, binary=False, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                return data if binary else json.loads(data.decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                wait = int(e.headers.get('Retry-After') or 0) or 30 * (i + 1)
                print('  rate limited, waiting %ds' % wait, flush=True)
                time.sleep(wait)
                continue
            if e.code in (500, 502, 503, 504) and i < tries - 1:
                time.sleep(3 * (i + 1))
                continue
            raise
        except urllib.error.URLError:
            if i < tries - 1:
                time.sleep(3 * (i + 1))
                continue
            raise


def search():
    catalog = json.load(open(os.path.join(CACHE, 'catalog.json')))
    brand_of = {w['collection']: w['brand'] for w in catalog}
    data = json.load(open(OUT)) if os.path.exists(OUT) else {'done': [], 'images': {}}
    for q, pages, colls in QUERIES:
        for page in range(1, pages + 1):
            key = '%s#%d' % (q, page)
            if key in data['done']:
                continue
            params = {'q': q, 'license_type': 'commercial,modification', 'source': 'flickr', 'page_size': 20, 'page': page, 'mature': 'false'}
            try:
                res = get(API + '?' + urllib.parse.urlencode(params))
            except urllib.error.HTTPError as e:
                if e.code in (400, 404):  # past the last page
                    data['done'].append(key)
                    continue
                raise
            kept = 0
            for r in res.get('results', []):
                if r.get('license') not in OK_LICENCES or r.get('source') != 'flickr':
                    continue
                text = ' '.join([r.get('title') or '', ' '.join(t['name'] for t in r.get('tags') or [])])
                brand = brand_of[colls[0]]
                if not re.search(BRAND_WORD[brand], text, re.I) or SKIP.search(r.get('title') or ''):
                    continue
                img = data['images'].setdefault(r['id'], {
                    'id': r['id'], 'title': r.get('title') or '', 'url': r['url'], 'landing': r.get('foreign_landing_url'),
                    'creator': r.get('creator') or 'Unknown', 'creator_url': r.get('creator_url'),
                    'license': r['license'], 'license_version': r.get('license_version') or '', 'license_url': r.get('license_url'),
                    'width': r.get('width'), 'height': r.get('height'), 'tags': [t['name'] for t in r.get('tags') or []][:25],
                    'collections': [], 'brand': brand,
                })
                for c in colls:
                    if c not in img['collections']:
                        img['collections'].append(c)
                kept += 1
            data['done'].append(key)
            print('%-28s p%d: %2d results, %2d kept (total %d)' % (q, page, len(res.get('results', [])), kept, len(data['images'])), flush=True)
            json.dump(data, open(OUT, 'w'), indent=1)
            if page >= (res.get('page_count') or 1):
                for p2 in range(page + 1, pages + 1):
                    data['done'].append('%s#%d' % (q, p2))
                break
            time.sleep(1.2)
    return data


def previews(data):
    os.makedirs(PREVIEWS, exist_ok=True)
    n = 0
    for img in data['images'].values():
        dest = os.path.join(PREVIEWS, img['id'] + '.jpg')
        if os.path.exists(dest):
            continue
        try:
            open(dest, 'wb').write(get(img['url'], binary=True))
            n += 1
        except Exception as e:
            print('  preview failed', img['id'], e)
        time.sleep(0.15)
    print('previews downloaded:', n)


if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    d = json.load(open(OUT)) if '--previews' in sys.argv else search()
    previews(d)

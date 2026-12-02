#!/usr/bin/env python3
"""Step 1: find candidate photos on Wikimedia Commons for every reference.

Groups the catalog by brand + reference, runs a few searches per group,
keeps only freely licensed images that mention the brand, and downloads a
small preview of each candidate for review.

Usage (from the repository root):
    node tools/photos/export_catalog.js > tools/photos/cache/catalog.json
    python3 tools/photos/search_candidates.py            # all brands
    python3 tools/photos/search_candidates.py omega      # one brand
Output: tools/photos/cache/candidates.json and cache/previews/*.jpg
"""
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import commons  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
PREVIEWS = os.path.join(CACHE, 'previews')
MIMES = ('image/jpeg', 'image/png', 'image/webp')
SKIP_WORDS = re.compile(r'\b(logo|box|boxes|advert|advertisement|poster|catalogue page|store front|boutique|shop window|sign)\b', re.I)


def preview_name(title):
    return hashlib.sha1(title.encode('utf-8')).hexdigest()[:16] + '.jpg'


def groups(catalog, brand=None):
    out = {}
    for w in catalog:
        if brand and w['brand'] != brand:
            continue
        key = w['brand'] + '|' + w['ref']
        g = out.setdefault(key, {'brand': w['brand'], 'brandName': w['brandName'], 'ref': w['ref'], 'name': w['name'],
                                 'collection': w['collectionName'], 'nicknames': set(), 'listings': []})
        if w['nickname']:
            g['nicknames'].add(w['nickname'].split(' · ')[0])
        g['listings'].append({'id': w['id'], 'dial': w['dial'], 'material': w['material']})
    return out


def queries(g):
    b, ref, name = g['brandName'], g['ref'], g['name']
    qs = [b + ' ' + ref, '"' + ref + '"', b + ' ' + name]
    for n in sorted(g['nicknames']):
        qs.append(b + ' ' + n)
    seen, out = set(), []
    for q in qs:
        if q.lower() not in seen:
            seen.add(q.lower())
            out.append(q)
    return out


def score(c, g):
    text = (c['title'] + ' ' + c['description'] + ' ' + c['object']).lower()
    ref = g['ref'].lower()
    s = 0
    compact = lambda t: re.sub(r'[\s.]', '', t)
    if ref and (ref in text or compact(ref) in compact(text)):
        s += 6
    for word in re.findall(r'[a-z0-9-]{4,}', g['name'].lower()):
        if word in text:
            s += 1
    for n in g['nicknames']:
        if n.lower() in text:
            s += 2
    s += min(3, (min(c['width'], c['height']) // 800))
    return s


def main():
    brand = sys.argv[1] if len(sys.argv) > 1 else None
    os.makedirs(PREVIEWS, exist_ok=True)
    catalog = json.load(open(os.path.join(CACHE, 'catalog.json')))
    out_path = os.path.join(CACHE, 'candidates.json')
    result = json.load(open(out_path)) if os.path.exists(out_path) else {}
    gs = groups(catalog, brand)
    print('%d reference groups' % len(gs))
    for i, (key, g) in enumerate(sorted(gs.items())):
        found = {}
        for q in queries(g):
            try:
                for c in commons.search_files(q, limit=40):
                    found.setdefault(c['title'], c)
            except Exception as e:  # keep going on a single failed query
                print('  query failed:', q, e)
        brand_word = g['brandName'].split()[0].lower()
        keep = []
        for c in found.values():
            text = (c['title'] + ' ' + c['description'] + ' ' + c['object']).lower()
            if not c['licence_ok'] or c['mime'] not in MIMES:
                continue
            if min(c['width'], c['height']) < 640 or brand_word not in text or SKIP_WORDS.search(c['title']):
                continue
            c['score'] = score(c, g)
            keep.append(c)
        keep.sort(key=lambda c: -c['score'])
        keep = keep[:30]
        for c in keep:
            dest = os.path.join(PREVIEWS, preview_name(c['title']))
            c['preview'] = os.path.relpath(dest, HERE)
            if not os.path.exists(dest) and c['thumb']:
                try:
                    commons.download(c['thumb'], dest)
                except Exception as e:
                    print('  preview failed:', c['title'], e)
        result[key] = {'brand': g['brand'], 'ref': g['ref'], 'name': g['name'], 'collection': g['collection'],
                       'listings': g['listings'], 'candidates': keep}
        print('[%d/%d] %s: %d candidates' % (i + 1, len(gs), key, len(keep)))
        json.dump(result, open(out_path, 'w'), indent=1)


if __name__ == '__main__':
    main()

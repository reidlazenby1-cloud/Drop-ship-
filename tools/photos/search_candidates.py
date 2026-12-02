#!/usr/bin/env python3
"""Step 1: gather candidate photos from Wikimedia Commons, one pool per model family.

For every collection in the catalogue (Submariner, Royal Oak, Speedmaster ...)
this collects freely licensed images from the matching Commons categories and
from full-text searches, keeps those that mention the brand and look like
watch photographs, notes any catalogue reference numbers found in their
titles or descriptions, and downloads a small preview of each for review.

Usage (from the repository root):
    export WIKIMEDIA_CONTACT="you@example.com"
    node tools/photos/export_catalog.js > tools/photos/cache/catalog.json
    python3 tools/photos/search_candidates.py              # all families
    python3 tools/photos/search_candidates.py submariner   # one collection slug
Output: tools/photos/cache/pools.json and cache/previews/*.jpg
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
SKIP = re.compile(r'\b(logo|box|boxes|advert|advertisement|poster|store|shop window|boutique|sign|building|headquarters|clock|nebula|museum hall|showroom|bracelet only|movement only|caliber only)\b', re.I)
WATCHY = re.compile(r'\b(watch|wristwatch|armbanduhr|uhr|montre|reloj|orologio|chronograph|speedmaster|seamaster|constellation|planet ocean|aqua terra|dial)\b', re.I)
MAX_PER_POOL = 48

# Commons search terms and categories per collection; defaults are "<Brand> <Collection>"
ALIASES = {
    'cosmograph-daytona': ['Rolex Daytona', 'Rolex Cosmograph Daytona'],
    'gmt-master-ii': ['Rolex GMT-Master', 'Rolex GMT-Master II'],
    'oyster-perpetual': ['Rolex Oyster Perpetual', 'Rolex Bubbleback'],
    'explorer-ii': ['Rolex Explorer II'],
    'day-date': ['Rolex Day-Date', 'Rolex President Day-Date'],
    'yacht-master-ii': ['Rolex Yacht-Master II'],
    '1908': ['Rolex 1908', 'Rolex Perpetual 1908'],
    'seamaster-diver-300m': ['Omega Seamaster Diver 300M', 'Omega Seamaster Professional', 'Omega Seamaster 300M'],
    'seamaster-planet-ocean': ['Omega Planet Ocean', 'Omega Seamaster Planet Ocean'],
    'seamaster-aqua-terra': ['Omega Aqua Terra', 'Omega Seamaster Aqua Terra'],
    'seamaster-300': ['Omega Seamaster 300'],
    'speedmaster': ['Omega Speedmaster', 'Omega Speedmaster Professional', 'Omega Moonwatch'],
    'constellation': ['Omega Constellation'],
    'monaco': ['TAG Heuer Monaco', 'Heuer Monaco'],
    'carrera': ['TAG Heuer Carrera', 'Heuer Carrera'],
    'aquaracer': ['TAG Heuer Aquaracer'],
    'autavia': ['Heuer Autavia', 'TAG Heuer Autavia'],
    'luminor': ['Panerai Luminor', 'Panerai Luminor Marina'],
    'submersible': ['Panerai Submersible', 'Panerai Luminor Submersible'],
    'radiomir': ['Panerai Radiomir'],
    'royal-oak': ['Audemars Piguet Royal Oak'],
    'royal-oak-offshore': ['Audemars Piguet Royal Oak Offshore'],
    'rm-sport': ['Richard Mille RM', 'Richard Mille watch'],
    'rm-chronograph': ['Richard Mille RM 011', 'Richard Mille chronograph'],
    'rm-tourbillon': ['Richard Mille tourbillon'],
    'rm-women': ['Richard Mille RM 07'],
}


def preview_name(title):
    return hashlib.sha1(title.encode('utf-8')).hexdigest()[:16] + '.jpg'


def compact(t):
    return re.sub(r'[\s.\-]', '', t.lower())


def families(catalog, only=None):
    fam = {}
    for w in catalog:
        if only and w['collection'] != only:
            continue
        f = fam.setdefault(w['collection'], {'brand': w['brand'], 'brandName': w['brandName'], 'collection': w['collection'],
                                             'collectionName': w['collectionName'], 'refs': {}, 'listings': []})
        f['refs'].setdefault(w['ref'], []).append(w['id'])
        f['listings'].append({'id': w['id'], 'ref': w['ref'], 'dial': w['dial'], 'material': w['material'], 'name': w['name']})
    for slug, f in fam.items():
        terms = ALIASES.get(slug) or [f['brandName'] + ' ' + f['collectionName']]
        f['queries'] = terms[:3]
        f['categories'] = ['Category:' + t for t in terms[:2]]
    return fam


def refs_in(text, refs):
    t, tc = text.lower(), compact(text)
    found = []
    for r in refs:
        rc = compact(r)
        if len(rc) < 4:
            continue
        if r.lower() in t or (len(rc) >= 5 and rc in tc):
            found.append(r)
    return found


def gather(f):
    found = {}
    def add(items):
        for c in items:
            found.setdefault(c['title'], c)
    for cat in f['categories']:
        try:
            add(commons.category_files(cat))
            for sub in commons.subcategories(cat)[:6]:
                add(commons.category_files(sub, limit=100))
        except commons.RobotPolicyError:
            raise
        except Exception as e:
            print('  category failed:', cat, e)
    for q in f['queries']:
        for offset in (0,):
            try:
                add(commons.search_files(q, limit=50, offset=offset))
            except commons.RobotPolicyError:
                raise
            except Exception as e:
                print('  search failed:', q, e)
    return found


def download_previews(pools, out_path):
    """Phase 2: fetch a 330 px preview of every candidate (needs WIKIMEDIA_CONTACT for most files)."""
    seen, refused, done = set(), 0, 0
    for slug, f in sorted(pools.items()):
        for c in f.get('candidates', []):
            dest = os.path.join(PREVIEWS, preview_name(c['title']))
            c['preview'] = os.path.relpath(dest, HERE)
            if c['title'] in seen or os.path.exists(dest) or not c.get('thumb'):
                continue
            seen.add(c['title'])
            try:
                commons.download(c['thumb'], dest)
                done += 1
                refused = 0
            except commons.RobotPolicyError as e:
                refused += 1
                if refused >= 15:
                    print('Stopping previews: Wikimedia refused 15 in a row (%s)' % e)
                    json.dump(pools, open(out_path, 'w'), indent=1)
                    return False
            except Exception as e:
                print('  preview failed:', c['title'], e)
        print('previews: %s done (%d downloaded so far)' % (slug, done), flush=True)
        json.dump(pools, open(out_path, 'w'), indent=1)
    return True


def gather_pools(only=None):
    """Phase 1: collect candidate metadata for every model family (resumable)."""
    catalog = json.load(open(os.path.join(CACHE, 'catalog.json')))
    out_path = os.path.join(CACHE, 'pools.json')
    pools = json.load(open(out_path)) if os.path.exists(out_path) else {}
    fams = families(catalog, only)
    print('%d model families' % len(fams), flush=True)
    for i, (slug, f) in enumerate(sorted(fams.items())):
        if slug in pools and pools[slug].get('candidates') is not None and not only:
            continue  # resume: already gathered
        found = gather(f)
        brand_word = {'audemars-piguet': 'audemars', 'richard-mille': 'richard mille', 'tag-heuer': 'heuer'}.get(f['brand'], f['brandName'].lower())
        keep = []
        for c in found.values():
            text = ' '.join([c['title'], c['description'], c['object'], ' '.join(c.get('categories', []))])
            low = text.lower()
            if not c['licence_ok'] or c['mime'] not in MIMES or min(c['width'], c['height']) < 700:
                continue
            if brand_word not in low or SKIP.search(c['title']):
                continue
            if f['brand'] == 'omega' and not WATCHY.search(text):
                continue
            c['refs'] = refs_in(text, list(f['refs'].keys()))
            c['score'] = 10 * len(c['refs']) + min(4, min(c['width'], c['height']) // 700) + (2 if any(cat.lower().startswith(q.lower()) for q in f['queries'] for cat in c.get('categories', [])) else 0)
            keep.append(c)
        keep.sort(key=lambda c: (-c['score'], c['title']))
        f['candidates'] = keep[:MAX_PER_POOL]
        pools[slug] = f
        print('[%d/%d] %s: %d candidates (%d mention a reference)' % (i + 1, len(fams), slug, len(f['candidates']), sum(1 for c in f['candidates'] if c['refs'])), flush=True)
        json.dump(pools, open(out_path, 'w'), indent=1)
    return pools


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    only = args[0] if args else None
    previews_only = '--previews-only' in sys.argv
    no_previews = '--no-previews' in sys.argv
    if not commons.CONTACT:
        print('note: WIKIMEDIA_CONTACT is not set; Wikimedia may throttle or refuse requests.')
    os.makedirs(PREVIEWS, exist_ok=True)
    out_path = os.path.join(CACHE, 'pools.json')
    if previews_only:
        pools = json.load(open(out_path))
    else:
        pools = gather_pools(only)
    if not no_previews:
        download_previews(pools, out_path)


if __name__ == '__main__':
    main()

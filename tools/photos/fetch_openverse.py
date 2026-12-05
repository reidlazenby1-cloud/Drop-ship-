#!/usr/bin/env python3
"""Download the Openverse (Flickr) photos chosen in selection_ov.json and give
them the site's uniform background.

selection_ov.json maps a watch id to the photos that genuinely show it:
    {"rolex-gmt-master-ii-126710blro-black": [{"ov": "<openverse id>", "shows": "116710BLNR"}]}
- "ov" is the image id from cache/ov_pools.json (see openverse_search.py).
- "shows" (optional) names a visually identical sibling reference shown instead.

For each chosen image this script:
  1. checks the licence again (CC0, public domain, CC BY or CC BY-SA only),
  2. downloads the 1024 px Flickr rendition (falls back to the indexed size),
  3. cuts the watch out and places it on the bone background (cutout.py),
  4. records credit, licence, source and "Background removed" in meta_ov.json.
Then run build_manifest.py to write site/assets/js/photos.js.

Usage: python3 tools/photos/fetch_openverse.py
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cutout  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SITE = os.path.join(ROOT, 'site')
OUTDIR = os.path.join(SITE, 'assets', 'photos', 'ref')
THUMBS = os.path.join(OUTDIR, 'thumbs')
RAW = os.path.join(HERE, 'cache', 'ov_raw')
UA = 'MeridianCatalogPhotoTool/1.0 (static site image curation)'
LICENCE_NAMES = {'by': 'CC BY', 'by-sa': 'CC BY-SA', 'cc0': 'CC0', 'pdm': 'Public domain'}


def download(url, dest):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
    if len(data) < 5000:
        raise ValueError('too small')
    open(dest, 'wb').write(data)


def large_url(url):
    """Flickr 'b' rendition (1024 px on the long side), same secret as the indexed size."""
    m = re.match(r'^(https://live\.staticflickr\.com/\d+/\d+_[0-9a-f]+)(?:_[a-z])?\.jpg$', url)
    return m.group(1) + '_b.jpg' if m else url


def main():
    sel = json.load(open(os.path.join(HERE, 'selection_ov.json')))
    pools = json.load(open(os.path.join(HERE, 'cache', 'ov_pools.json')))['images']
    meta_path = os.path.join(HERE, 'meta_ov.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for d in (OUTDIR, THUMBS, RAW):
        os.makedirs(d, exist_ok=True)
    wanted = sorted({p['ov'] for k, picks in sel.items() if not k.startswith('_') for p in picks})
    print('%d photos selected' % len(wanted))
    for oid in wanted:
        if oid in meta and os.path.exists(os.path.join(SITE, meta[oid]['src'])):
            continue
        img = pools.get(oid)
        if not img:
            print('  unknown id', oid)
            continue
        if img['license'] not in LICENCE_NAMES:
            print('  refused (licence %s)' % img['license'], oid)
            continue
        raw = os.path.join(RAW, oid + '.jpg')
        if not os.path.exists(raw):
            try:
                download(large_url(img['url']), raw)
            except Exception:
                download(img['url'], raw)
            time.sleep(0.5)
        dest, thumb = os.path.join(OUTDIR, oid + '.jpg'), os.path.join(THUMBS, oid + '.jpg')
        # one process per photo: the model holds several GB and memory is not released between runs
        run = subprocess.run([sys.executable, os.path.join(HERE, 'cutout.py'), raw, dest, thumb], capture_output=True, text=True)
        if run.returncode:
            print('  cut-out failed', oid, run.stderr.strip().splitlines()[-1:], flush=True)
            continue
        q = json.loads(run.stdout.strip().splitlines()[-1])
        lic = LICENCE_NAMES[img['license']] + (' ' + img['license_version'] if img['license'] in ('by', 'by-sa') and img.get('license_version') else '')
        meta[oid] = {
            'src': os.path.relpath(dest, SITE).replace(os.sep, '/'),
            'thumb': os.path.relpath(thumb, SITE).replace(os.sep, '/'),
            'width': cutout.SIZE[0], 'height': cutout.SIZE[1],
            'artist': img['creator'], 'licence': lic, 'licence_url': img.get('license_url') or '',
            'page': img.get('landing') or '', 'title': img['title'], 'sourceName': 'Flickr',
            'modified': 'Background removed', 'quality': {k: (bool(v) if k in ('top', 'bottom') else v) for k, v in q.items()},
        }
        print('  ok', oid, img['title'][:50], meta[oid]['quality'], flush=True)
        json.dump(meta, open(meta_path, 'w'), indent=1)
    json.dump(meta, open(meta_path, 'w'), indent=1)


if __name__ == '__main__':
    main()

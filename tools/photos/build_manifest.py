#!/usr/bin/env python3
"""Step 4: write site/assets/js/photos.js from the curated photos.

Sources, in the order they appear on a product page:
  1. Supplier photos: site/assets/photos/supplier/<watch-id>.jpg, <watch-id>-2.jpg ...
     (photos of the actual watch, supplied with permission to use them).
  2. Freely licensed reference photos picked in tools/photos/selection.json
     and downloaded by fetch_selected.py (credits recorded in meta.json).

Usage: python3 tools/photos/build_manifest.py
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SITE = os.path.join(ROOT, 'site')
PHOTOS = os.path.join(SITE, 'assets', 'photos')
SUPPLIER = os.path.join(PHOTOS, 'supplier')
OUT = os.path.join(SITE, 'assets', 'js', 'photos.js')


def image_size(path):
    try:
        from PIL import Image
        with Image.open(path) as im:
            return im.size
    except Exception:
        return (0, 0)


def supplier_thumb(path):
    """Create a 700 px thumbnail next to a supplier photo when Pillow is available."""
    thumbs = os.path.join(SUPPLIER, 'thumbs')
    dest = os.path.join(thumbs, os.path.basename(path))
    if os.path.exists(dest) and os.path.getmtime(dest) >= os.path.getmtime(path):
        return dest
    try:
        from PIL import Image
        os.makedirs(thumbs, exist_ok=True)
        with Image.open(path) as im:
            im = im.convert('RGB')
            im.thumbnail((700, 700 * 4))
            im.save(dest, quality=84, optimize=True, progressive=True)
        return dest
    except Exception:
        return path


def rel(path):
    return os.path.relpath(path, SITE).replace(os.sep, '/')


def main():
    selection = json.load(open(os.path.join(HERE, 'selection.json')))
    meta_path = os.path.join(HERE, 'meta.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    known = None
    cat_path = os.path.join(HERE, 'cache', 'catalog.json')
    if os.path.exists(cat_path):
        known = {w['id'] for w in json.load(open(cat_path))}

    manifest = {}
    # 1. supplier photos
    if os.path.isdir(SUPPLIER):
        for name in sorted(os.listdir(SUPPLIER)):
            m = re.match(r'^(.+?)(?:-(\d+))?\.(jpe?g|png|webp)$', name, re.I)
            if not m:
                continue
            wid = m.group(1)
            path = os.path.join(SUPPLIER, name)
            w, h = image_size(path)
            manifest.setdefault(wid, []).append({
                'src': rel(path), 'thumb': rel(supplier_thumb(path)), 'w': w, 'h': h,
                'credit': 'Photograph of the watch offered', 'supplier': True
            })
    # 2. licensed reference photos
    missing = []
    for wid, picks in selection.items():
        if wid.startswith('_'):
            continue
        for p in picks:
            m = meta.get(p['file'])
            if not m:
                missing.append(p['file'])
                continue
            entry = {
                'src': m['src'], 'thumb': m['thumb'], 'w': m['width'], 'h': m['height'],
                'credit': m['artist'], 'license': m['licence'], 'licenseUrl': m['licence_url'],
                'source': m['page'], 'title': p['file'][5:] if p['file'].startswith('File:') else p['file']
            }
            for k in ('focus', 'zoom', 'shows', 'fit'):
                if p.get(k) is not None:
                    entry[k] = p[k]
            manifest.setdefault(wid, []).append(entry)
    # 3. Openverse (Flickr) reference photos, cut out onto the uniform background
    sel_ov_path, meta_ov_path = os.path.join(HERE, 'selection_ov.json'), os.path.join(HERE, 'meta_ov.json')
    if os.path.exists(sel_ov_path):
        sel_ov = json.load(open(sel_ov_path))
        meta_ov = json.load(open(meta_ov_path)) if os.path.exists(meta_ov_path) else {}
        for wid, picks in sel_ov.items():
            if wid.startswith('_'):
                continue
            for p in picks:
                m = meta_ov.get(p['ov'])
                if not m:
                    missing.append(p['ov'])
                    continue
                entry = {
                    'src': m['src'], 'thumb': m['thumb'], 'w': m['width'], 'h': m['height'],
                    'credit': m['artist'], 'license': m['licence'], 'licenseUrl': m['licence_url'],
                    'source': m['page'], 'sourceName': m.get('sourceName', 'Flickr'), 'title': m['title'],
                    'modified': m.get('modified', ''), 'fit': 'contain', 'uniform': True
                }
                if p.get('shows'):
                    entry['shows'] = p['shows']
                manifest.setdefault(wid, []).append(entry)
    if known is not None:
        unknown = [k for k in manifest if k not in known]
        for k in unknown:
            print('warning: no catalog entry with id', k)
    if missing:
        print('warning: %d selected photos have not been fetched yet (run fetch_selected.py / fetch_openverse.py)' % len(set(missing)))

    body = json.dumps(manifest, indent=1, ensure_ascii=False, sort_keys=True)
    with open(OUT, 'w') as fh:
        fh.write('/*\n * Photo manifest: generated by tools/photos/build_manifest.py. Do not edit by hand.\n'
                 ' * Maps a watch id to its photographs, with credit and licence details.\n'
                 ' * Watches without an entry show their illustration instead.\n */\n')
        fh.write('window.PHOTOS = ' + body + ';\n')
    photos = sum(len(v) for v in manifest.values())
    print('photos.js: %d watches, %d photos' % (len(manifest), photos))


if __name__ == '__main__':
    main()

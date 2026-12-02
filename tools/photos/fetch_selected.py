#!/usr/bin/env python3
"""Step 3: download the photos chosen in selection.json and record their credits.

selection.json maps a watch id to the Commons files that show it:
  {
    "rolex-submariner-date-126610ln-black": [
      {"file": "File:Rolex Submariner Date.jpg", "focus": "50% 45%", "zoom": 1.1,
       "shows": "116610LN"}
    ]
  }
  focus  CSS object-position used to frame the watch in cards (optional)
  zoom   extra scale applied in cards (optional)
  shows  set when the photo shows a visually identical sibling reference
         rather than the exact reference listed (shown in the caption)

Every file's licence is checked again before download; anything that does
not allow commercial use is refused.

Usage: python3 tools/photos/fetch_selected.py
"""
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import commons  # noqa: E402
import build_manifest  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
PHOTOS = os.path.join(ROOT, 'site', 'assets', 'photos')
THUMBS = os.path.join(PHOTOS, 'thumbs')
FULL_W, THUMB_W = 1600, 640


def slug(title):
    base = re.sub(r'\.(jpe?g|png|webp|tiff?)$', '', title[5:] if title.startswith('File:') else title, flags=re.I)
    base = re.sub(r'[^A-Za-z0-9]+', '-', base).strip('-').lower()[:60]
    return base + '-' + hashlib.sha1(title.encode('utf-8')).hexdigest()[:6]


def optimise(path, width):
    """Re-encode as progressive JPEG at the target width (format change only)."""
    try:
        from PIL import Image
        with Image.open(path) as im:
            im = im.convert('RGB')
            if im.width > width:
                im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(path, 'JPEG', quality=84, optimize=True, progressive=True)
            return im.size
    except Exception:
        return None


def main():
    os.makedirs(THUMBS, exist_ok=True)
    selection = json.load(open(os.path.join(HERE, 'selection.json')))
    meta_path = os.path.join(HERE, 'meta.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    files = sorted({p['file'] for k, picks in selection.items() if not k.startswith('_') for p in picks})
    print('%d files selected, %d already fetched' % (len(files), sum(1 for f in files if f in meta)))
    for title in files:
        if title in meta and os.path.exists(os.path.join(ROOT, 'site', meta[title]['src'])):
            continue
        try:
            info = commons.file_info(title)
        except commons.RobotPolicyError as e:
            print(e); break
        if not info:
            print('not found:', title)
            continue
        if not info['licence_ok']:
            print('REFUSED (licence %r): %s' % (info['licence'], title))
            continue
        name = slug(title) + '.jpg'
        full, thumb = os.path.join(PHOTOS, name), os.path.join(THUMBS, name)
        try:
            # download the original once, then make both sizes locally (format change and resize only)
            commons.download(info['url'], full)
        except commons.RobotPolicyError as e:
            print(e); break
        import shutil
        shutil.copyfile(full, thumb)
        size = optimise(full, FULL_W) or (info['width'], info['height'])
        optimise(thumb, THUMB_W)
        meta[title] = {
            'src': 'assets/photos/' + name, 'thumb': 'assets/photos/thumbs/' + name,
            'width': size[0], 'height': size[1], 'page': info['page'],
            'licence': info['licence'], 'licence_url': info['licence_url'],
            'artist': info['artist'], 'credit': info['credit']
        }
        json.dump(meta, open(meta_path, 'w'), indent=1, ensure_ascii=False)
        print('fetched', title, '->', name, '(%s, %s)' % (info['licence'], info['artist'][:40]))
    build_manifest.main()


if __name__ == '__main__':
    main()

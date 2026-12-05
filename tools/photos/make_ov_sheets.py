#!/usr/bin/env python3
"""Contact sheets of the Openverse candidates, one per model family, for review.

Each tile shows a number, the licence, the size and the start of the title.
The number maps back to an Openverse id in cache/ov_sheets/<collection>.json,
so a reviewer can write picks into selection_ov.json.

Usage: python3 tools/photos/make_ov_sheets.py [collection]
Output: tools/photos/cache/ov_sheets/<collection>.jpg and .json
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
PREV = os.path.join(CACHE, 'ov_previews')
OUT = os.path.join(CACHE, 'ov_sheets')
TILE, COLS, LABEL, PER_SHEET = 300, 5, 34, 40


def font(size):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    os.makedirs(OUT, exist_ok=True)
    images = json.load(open(os.path.join(CACHE, 'ov_pools.json')))['images']
    by_coll = {}
    for img in images.values():
        if os.path.exists(os.path.join(PREV, img['id'] + '.jpg')):
            for c in img['collections']:
                by_coll.setdefault(c, []).append(img)
    fs, fh = font(12), font(16)
    for coll, imgs in sorted(by_coll.items()):
        if only and coll != only:
            continue
        imgs.sort(key=lambda i: i['title'].lower())
        for part in range(0, len(imgs), PER_SHEET):
            chunk = imgs[part:part + PER_SHEET]
            rows = (len(chunk) + COLS - 1) // COLS
            sheet = Image.new('RGB', (COLS * TILE, 34 + rows * (TILE + LABEL)), 'white')
            d = ImageDraw.Draw(sheet)
            name = coll if part == 0 else '%s-%d' % (coll, part // PER_SHEET + 1)
            d.text((8, 8), '%s   (%d-%d of %d)' % (name, part, part + len(chunk) - 1, len(imgs)), fill='black', font=fh)
            index = {}
            for i, img in enumerate(chunk):
                n = part + i
                index[n] = img['id']
                x, y = (i % COLS) * TILE, 34 + (i // COLS) * (TILE + LABEL)
                try:
                    im = Image.open(os.path.join(PREV, img['id'] + '.jpg')).convert('RGB')
                    im.thumbnail((TILE - 8, TILE - 8))
                    sheet.paste(im, (x + (TILE - im.width) // 2, y + (TILE - im.height) // 2))
                except Exception:
                    d.text((x + 10, y + 10), 'no preview', fill='red', font=fs)
                d.rectangle((x + 4, y + 4, x + 44, y + 24), fill='black')
                d.text((x + 8, y + 7), '#%d' % n, fill='white', font=fs)
                d.text((x + 4, y + TILE), '%s %s' % (img['license'].upper(), img.get('license_version', '')), fill='black', font=fs)
                d.text((x + 4, y + TILE + 16), img['title'][:40], fill='#333', font=fs)
            sheet.save(os.path.join(OUT, name + '.jpg'), quality=82)
            json.dump(index, open(os.path.join(OUT, name + '.json'), 'w'), indent=0)
            print('sheet', name, len(chunk))


if __name__ == '__main__':
    main()

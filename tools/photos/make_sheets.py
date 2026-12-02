#!/usr/bin/env python3
"""Step 2: build contact sheets of the candidates, one image per model family.

Each tile shows its index, licence and file name so a reviewer can pick the
photos that genuinely show that reference and dial.

Usage: python3 tools/photos/make_sheets.py [brand]
Output: tools/photos/cache/sheets/<collection>.jpg
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
SHEETS = os.path.join(CACHE, 'sheets')
TILE, COLS, LABEL = 260, 5, 46


def font(size):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def main():
    brand = sys.argv[1] if len(sys.argv) > 1 else None
    os.makedirs(SHEETS, exist_ok=True)
    data = json.load(open(os.path.join(CACHE, 'pools.json')))
    f_small, f_head = font(11), font(15)
    for key, g in sorted(data.items()):
        if brand and key != brand and g['brand'] != brand:
            continue
        cands = g['candidates']
        if not cands:
            continue
        rows = (len(cands) + COLS - 1) // COLS
        head = 30
        sheet = Image.new('RGB', (COLS * TILE, head + rows * (TILE + LABEL)), 'white')
        d = ImageDraw.Draw(sheet)
        d.text((8, 6), '%s  %s  (%d listings, %d candidates)' % (g['brandName'], g['collectionName'], len(g['listings']), len(cands)), fill='black', font=f_head)
        for i, c in enumerate(cands):
            x, y = (i % COLS) * TILE, head + (i // COLS) * (TILE + LABEL)
            try:
                im = Image.open(os.path.join(HERE, c['preview'])).convert('RGB')
                im.thumbnail((TILE - 8, TILE - 8))
                sheet.paste(im, (x + (TILE - im.width) // 2, y + (TILE - im.height) // 2))
            except Exception:
                d.text((x + 10, y + 10), 'no preview', fill='red', font=f_small)
            d.text((x + 4, y + TILE), '#%d  %s  %dx%d  %s' % (i, c['licence'][:14], c['width'], c['height'], ','.join(c.get('refs', []))[:22]), fill='black', font=f_small)
            d.text((x + 4, y + TILE + 15), c['title'][5:44], fill='#333', font=f_small)
            d.text((x + 4, y + TILE + 29), c['title'][44:83], fill='#333', font=f_small)
        name = re.sub(r'[^A-Za-z0-9.-]+', '_', key)
        sheet.save(os.path.join(SHEETS, name + '.jpg'), quality=82)
        print('sheet', name, len(cands))


if __name__ == '__main__':
    main()

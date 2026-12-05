#!/usr/bin/env python3
"""Give every watch photograph the same background.

Each photo is cut out with a background-removal model (BiRefNet, MIT licence,
run locally through rembg) and placed on the site's bone background
(#E8E3D9) at a fixed 4:5 size, centred and scaled the same way every time,
with a soft contact shadow. The result matches the illustrations, which sit on
the same colour, so photographs and drawings look like one set.

Licence note: replacing the background is a modification. Only CC0, public
domain, CC BY and CC BY-SA images are used (all allow modification), and the
credit records "Background removed". CC BY-SA derivatives stay CC BY-SA.

Usage: python3 tools/photos/cutout.py in.jpg out.jpg [thumb.jpg]
Needs: pip install "rembg[cpu]" pillow numpy
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

BG = (232, 227, 217)            # --bone
SIZE = (1200, 1500)             # 4:5, like the product cards
THUMB = (600, 750)
FIT = (0.80, 0.84)              # the watch fills at most 80% of the width, 84% of the height
FIT_CUT_W = 0.64                # width cap when the bracelet runs out of frame (a close-up)
CENTRE_Y = 0.485                # optical centre, a touch above the middle
MODEL = 'birefnet-general'        # the full model; the lite one cuts into polished steel that mirrors the backdrop
_session = [None]


def session():
    if _session[0] is None:
        from rembg import new_session
        _session[0] = new_session(MODEL)
    return _session[0]


def matte(im):
    """RGBA cut-out of the main object."""
    from rembg import remove
    out = remove(im.convert('RGB'), session=session(), post_process_mask=True)
    return out.convert('RGBA')


def isolate(rgba):
    """Keep the largest object (the watch) and pieces touching it; drop other things the model kept."""
    import cv2
    a = np.asarray(rgba.split()[3])
    solid = (a > 100).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    if n <= 2:
        return rgba
    areas = stats[1:, cv2.CC_STAT_AREA]
    main = 1 + int(np.argmax(areas))
    x, y, w, h = stats[main, :4]
    pad = int(max(w, h) * 0.04)
    keep = np.zeros(n, bool)
    keep[main] = True
    for i in range(1, n):
        if i == main or stats[i, cv2.CC_STAT_AREA] < areas.max() * 0.02:
            continue
        xi, yi, wi, hi = stats[i, :4]
        inside = xi >= x - pad and yi >= y - pad and xi + wi <= x + w + pad and yi + hi <= y + h + pad
        if inside:  # a fragment within the watch's own outline (e.g. a separated bracelet link)
            keep[i] = True
    mask = keep[labels].astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((9, 9), np.uint8))          # keep the soft edge of the matte
    out = np.asarray(rgba).copy()
    out[..., 3] = np.minimum(out[..., 3], mask)
    return Image.fromarray(out, 'RGBA')


def object_box(alpha):
    """Bounding box of the solid part of the matte, ignoring stray specks."""
    a = alpha.point(lambda v: 255 if v > 140 else 0)
    a = a.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))   # open: drop specks
    arr = np.asarray(a) > 0
    if arr.sum() < 500:
        return None
    rows, cols = np.where(arr.any(axis=1))[0], np.where(arr.any(axis=0))[0]
    # trim the faintest 0.5% at each edge so thin strands don't set the scale
    ys, xs = np.nonzero(arr)
    y0, y1 = np.percentile(ys, [0.4, 99.6])
    x0, x1 = np.percentile(xs, [0.4, 99.6])
    return int(max(x0, cols[0])), int(max(y0, rows[0])), int(min(x1, cols[-1])) + 1, int(min(y1, rows[-1])) + 1


def quality(alpha, box):
    """Rough cut-out quality: share of the box that is solid, and how much of the image edge the object touches."""
    arr = np.asarray(alpha) > 140
    x0, y0, x1, y1 = box
    fill = arr[y0:y1, x0:x1].mean()
    h, w = arr.shape
    edge = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]]).mean()
    return {'fill': round(float(fill), 3), 'edge': round(float(edge), 3), 'coverage': round(float(arr.mean()), 3)}


def touches(alpha):
    """Which source edges the object runs into (a bracelet cut off by the frame)."""
    arr = np.asarray(alpha) > 140
    band = max(2, arr.shape[0] // 100)
    return {'top': arr[:band].mean() > 0.01, 'bottom': arr[-band:].mean() > 0.01}


def fade_ends(obj, top, bottom, share=0.13):
    """Fade a cut-off bracelet into the background, like the illustrations do."""
    if not (top or bottom):
        return obj
    w, h = obj.size
    ramp = np.ones(h, np.float32)
    n = max(1, int(h * share))
    t = np.linspace(0, 1, n, dtype=np.float32) ** 1.4
    if top:
        ramp[:n] = t
    if bottom:
        ramp[-n:] = t[::-1]
    arr = np.asarray(obj).copy()
    arr[..., 3] = (arr[..., 3].astype(np.float32) * ramp[:, None]).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def compose(rgba, box, cut=None):
    W, H = SIZE
    obj = rgba.crop(box)
    if cut:
        obj = fade_ends(obj, cut['top'], cut['bottom'])
    ow, oh = obj.size
    fw = FIT_CUT_W if cut and (cut['top'] or cut['bottom']) else FIT[0]   # close-ups: keep the case size in line
    scale = min(W * fw / ow, H * FIT[1] / oh)
    obj = obj.resize((max(1, round(ow * scale)), max(1, round(oh * scale))), Image.LANCZOS)
    ow, oh = obj.size
    x = (W - ow) // 2
    y = int(H * CENTRE_Y - oh / 2)
    canvas = Image.new('RGB', SIZE, BG)
    # soft shadow: the silhouette, darkened, blurred and dropped a little
    a = obj.split()[3]
    shadow = Image.new('L', SIZE, 0)
    shadow.paste(a.point(lambda v: int(v * 0.30)), (x, y + int(oh * 0.025)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(8, ow * 0.035)))
    canvas.paste(Image.new('RGB', SIZE, (60, 52, 40)), (0, 0), shadow)
    canvas.paste(obj, (x, y), obj)
    return canvas


def process(src, dest, thumb=None):
    im = Image.open(src)
    im.load()
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGB')
    rgba = isolate(matte(im))
    box = object_box(rgba.split()[3])
    if not box:
        raise ValueError('no object found')
    q = quality(rgba.split()[3], box)
    cut = {k: bool(v) for k, v in touches(rgba.split()[3]).items()}
    q.update(cut)
    out = compose(rgba, box, cut)
    out.save(dest, quality=88, optimize=True, progressive=True)
    if thumb:
        out.resize(THUMB, Image.LANCZOS).save(thumb, quality=84, optimize=True, progressive=True)
    return q


if __name__ == '__main__':
    import json
    print(json.dumps(process(*sys.argv[1:4])))

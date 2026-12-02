"""Shared helpers for fetching freely licensed photos from Wikimedia Commons.

Only images whose licence allows commercial use are accepted: CC0, public
domain, CC BY and CC BY-SA. NonCommercial (NC) and NoDerivatives (ND)
licences, fair use and unclear licences are rejected.

Wikimedia's robot policy (https://w.wiki/4wJS) requires automated clients to
send a User-Agent with contact information; image downloads without one are
refused with HTTP 429. Set it before running the tools:

    export WIKIMEDIA_CONTACT="you@example.com"        # or a URL with contact details
"""
import html
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request

API = 'https://commons.wikimedia.org/w/api.php'
CONTACT = os.environ.get('WIKIMEDIA_CONTACT', '').strip()
USER_AGENT = 'WatchCatalogPhotoTool/1.1 (%s) python-urllib/%s' % (
    CONTACT or 'static site image curation; no contact configured', urllib.request.__version__)
STANDARD_WIDTHS = (120, 250, 330, 500, 960, 1280, 1920)
API_PACE = float(os.environ.get('COMMONS_API_PACE', '3'))       # seconds between API calls
MEDIA_PACE = float(os.environ.get('COMMONS_MEDIA_PACE', '2'))   # seconds between image downloads
_last_call = [0.0]


class RobotPolicyError(RuntimeError):
    """Wikimedia refused the request under its robot policy: stop, do not retry."""


def _get(url, timeout=40, binary=False, pace=0.8):
    """GET with polite pacing; retries transient errors, never robot-policy refusals."""
    for attempt in range(4):
        wait = pace - (time.time() - _last_call[0])
        if wait > 0:
            time.sleep(wait)
        _last_call[0] = time.time()
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
                return data if binary else data.decode('utf-8')
        except urllib.error.HTTPError as e:
            reason = str(e.reason or '') + ' ' + (e.read() or b'')[:400].decode('utf-8', 'ignore')
            if e.code == 429 and re.search(r'robot policy', reason, re.I):
                raise RobotPolicyError('Wikimedia refused %s under its robot policy. Set WIKIMEDIA_CONTACT and retry.'
                                       % url.split('?')[0][-80:])
            if e.code == 429 and attempt < 3:
                delay = int(e.headers.get('Retry-After') or 0) or 45 * (2 ** attempt)
                print('  rate limited by Wikimedia, waiting %ds' % delay, flush=True)
                time.sleep(delay)
                continue
            if e.code in (500, 502, 503, 504) and attempt < 3:
                time.sleep(2 ** attempt * 2)
                continue
            if e.code == 429:
                raise RobotPolicyError('Wikimedia kept rate-limiting requests (HTTP 429). Try again later.')
            raise
        except urllib.error.URLError:
            if attempt < 3:
                time.sleep(2 ** attempt)
                continue
            raise
    raise RuntimeError('unreachable')


def api(params):
    params = dict(params, format='json', formatversion='2')
    return json.loads(_get(API + '?' + urllib.parse.urlencode(params), pace=API_PACE))


def download(url, dest):
    data = _get(url, timeout=120, binary=True, pace=MEDIA_PACE)
    with open(dest, 'wb') as fh:
        fh.write(data)
    return len(data)


def plain(s):
    """Strip HTML from an extmetadata value."""
    s = re.sub(r'<[^>]+>', ' ', s or '')
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


ALLOWED = re.compile(r'^(cc0|cc[- ]zero|public domain|pd\b|pd-|cc by(-sa)?( \d(\.\d)?)?\b)', re.I)
BLOCKED = re.compile(r'\b(nc|nd|noncommercial|noderivs|fair use|non-free)\b', re.I)


def licence_ok(short_name):
    s = (short_name or '').strip()
    return bool(s) and bool(ALLOWED.search(s)) and not BLOCKED.search(s)


def licence_url(short_name, given=''):
    if given:
        return given
    m = re.match(r'cc by(-sa)? (\d\.\d)', (short_name or '').lower())
    if m:
        kind = 'by-sa' if m.group(1) else 'by'
        return 'https://creativecommons.org/licenses/%s/%s/' % (kind, m.group(2))
    if (short_name or '').lower().startswith('cc0'):
        return 'https://creativecommons.org/publicdomain/zero/1.0/'
    return ''


IMAGE_PROPS = {
    'prop': 'imageinfo|categories',
    'clshow': '!hidden',
    'cllimit': 'max',
    'iiprop': 'url|size|mime|extmetadata',
    'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|ObjectName|AttributionRequired|Restrictions',
}


def _pages(data):
    out = []
    for page in (data.get('query') or {}).get('pages', []):
        if 'imageinfo' not in page:
            continue
        c = normalise(page.get('title', ''), page['imageinfo'][0])
        c['categories'] = [x['title'][9:] for x in page.get('categories', [])]
        out.append(c)
    return out


def search_files(query, limit=50, offset=0):
    """Full-text search in the File: namespace."""
    params = dict(IMAGE_PROPS, action='query', generator='search', gsrnamespace=6,
                  gsrsearch=query, gsrlimit=limit, gsroffset=offset, iiurlwidth=330)
    return _pages(api(params))


def category_files(category, limit=200):
    """Files directly in a Commons category (e.g. 'Category:Rolex Submariner')."""
    params = dict(IMAGE_PROPS, action='query', generator='categorymembers', gcmtitle=category,
                  gcmtype='file', gcmlimit=min(limit, 500), iiurlwidth=330)
    return _pages(api(params))


def subcategories(category, limit=50):
    data = api({'action': 'query', 'list': 'categorymembers', 'cmtitle': category, 'cmtype': 'subcat', 'cmlimit': limit})
    return [m['title'] for m in (data.get('query') or {}).get('categorymembers', [])]


def file_info(title):
    params = dict(IMAGE_PROPS, action='query', titles=title, iiurlwidth=330)
    pages = _pages(api(params))
    return pages[0] if pages else None


def normalise(title, info):
    meta = info.get('extmetadata') or {}
    val = lambda k: (meta.get(k) or {}).get('value', '')
    short = plain(val('LicenseShortName'))
    return {
        'title': title,
        'page': info.get('descriptionurl', ''),
        'url': (info.get('url', '') or '').split('?')[0],
        'thumb': thumb_url(info.get('thumburl', ''), 330),
        'width': info.get('width', 0),
        'height': info.get('height', 0),
        'mime': info.get('mime', ''),
        'licence': short,
        'licence_url': licence_url(short, plain(val('LicenseUrl'))),
        'licence_ok': licence_ok(short),
        'artist': plain(val('Artist')) or 'Unknown author',
        'credit': plain(val('Credit')),
        'description': plain(val('ImageDescription'))[:400],
        'object': plain(val('ObjectName')),
        'restrictions': plain(val('Restrictions')),
    }


def thumb_url(url, width):
    """Commons thumbnail URL at a standard width, served from upload.wikimedia.org."""
    if not url or '/thumb/' not in url:
        return (url or '').split('?')[0]
    width = min(STANDARD_WIDTHS, key=lambda w: abs(w - width))
    url = url.split('?')[0].replace('://thumb.wikimedia.org/', '://upload.wikimedia.org/')
    return re.sub(r'/(\d+)px-', '/%dpx-' % width, url)

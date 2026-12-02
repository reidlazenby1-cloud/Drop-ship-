"""Shared helpers for fetching freely licensed photos from Wikimedia Commons.

Only images whose licence allows commercial use are accepted: CC0, public
domain, CC BY and CC BY-SA. NonCommercial (NC) and NoDerivatives (ND)
licences, fair use and unclear licences are rejected.
"""
import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

API = 'https://commons.wikimedia.org/w/api.php'
USER_AGENT = 'WatchCatalogPhotoTool/1.0 (static site image curation; python-urllib)'
_last_call = [0.0]


def _get(url, timeout=40, binary=False):
    """GET with polite pacing and retries on 429/5xx."""
    for attempt in range(5):
        wait = 0.6 - (time.time() - _last_call[0])
        if wait > 0:
            time.sleep(wait)
        _last_call[0] = time.time()
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
                return data if binary else data.decode('utf-8')
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                time.sleep(2 ** attempt * 2)
                continue
            raise
        except urllib.error.URLError:
            if attempt < 4:
                time.sleep(2 ** attempt)
                continue
            raise
    raise RuntimeError('unreachable')


def api(params):
    params = dict(params, format='json', formatversion='2')
    return json.loads(_get(API + '?' + urllib.parse.urlencode(params)))


def download(url, dest):
    data = _get(url, timeout=90, binary=True)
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
    'prop': 'imageinfo',
    'iiprop': 'url|size|mime|extmetadata',
    'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|ObjectName|AttributionRequired|Restrictions',
}


def search_files(query, limit=40, thumb=360):
    """Search the File: namespace and return normalised candidate dicts."""
    params = dict(IMAGE_PROPS, action='query', generator='search', gsrnamespace=6,
                  gsrsearch=query, gsrlimit=limit, iiurlwidth=thumb)
    data = api(params)
    out = []
    for page in (data.get('query') or {}).get('pages', []):
        info = (page.get('imageinfo') or [{}])[0]
        out.append(normalise(page.get('title', ''), info))
    return out


def file_info(title, width=1600):
    params = dict(IMAGE_PROPS, action='query', titles=title, iiurlwidth=width)
    data = api(params)
    pages = (data.get('query') or {}).get('pages', [])
    if not pages or 'imageinfo' not in pages[0]:
        return None
    return normalise(pages[0]['title'], pages[0]['imageinfo'][0])


def normalise(title, info):
    meta = info.get('extmetadata') or {}
    val = lambda k: (meta.get(k) or {}).get('value', '')
    short = plain(val('LicenseShortName'))
    return {
        'title': title,
        'page': info.get('descriptionurl', ''),
        'url': info.get('url', ''),
        'thumb': info.get('thumburl', ''),
        'width': info.get('width', 0),
        'height': info.get('height', 0),
        'mime': info.get('mime', ''),
        'licence': short,
        'licence_url': licence_url(short, plain(val('LicenseUrl'))),
        'licence_ok': licence_ok(short),
        'artist': plain(val('Artist')) or 'Unknown author',
        'credit': plain(val('Credit')),
        'description': plain(val('ImageDescription'))[:300],
        'object': plain(val('ObjectName')),
        'restrictions': plain(val('Restrictions')),
    }


def resized(thumb_url, original_url, width, original_width):
    """Build a Commons thumbnail URL of a given width (falls back to the original)."""
    if original_width and original_width <= width:
        return original_url
    if '/thumb/' in thumb_url:
        return re.sub(r'/(\d+)px-', '/%dpx-' % width, thumb_url)
    return original_url

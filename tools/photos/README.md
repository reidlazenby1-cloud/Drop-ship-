# Photo tools

These scripts give watches real photographs instead of drawn illustrations, with the credit and licence information that free licences require. Nothing in this folder is deployed: the scripts write into `site/`.

There are two kinds of photo:

1. **Supplier photos (preferred).** These are pictures of the actual watch you're selling, from your supplier or taken yourself, with permission to use them.
2. **Reference photos from Wikimedia Commons.** These show the model rather than the exact watch. Only licences that allow commercial use are accepted (CC0, public domain, CC BY, CC BY-SA). Every photo is credited on its product page and on `credits.html`.

Watches with neither show their illustration.

## Supplier photos

1. Save the photo as `site/assets/photos/supplier/<watch-id>.jpg`. Add more angles as `<watch-id>-2.jpg`, `<watch-id>-3.jpg` and so on.
   - The watch id is the last part of the product page URL, `watch.html?id=<watch-id>`.
2. Run `python3 tools/photos/build_manifest.py`.

Supplier photos are listed before any reference photo.

## Reference photos from Wikimedia Commons

Run these from the repository root. They need network access to `commons.wikimedia.org` and `upload.wikimedia.org`, Python 3 and Pillow.

Wikimedia's [robot policy](https://w.wiki/4wJS) refuses image downloads from tools that don't identify a contact. So the steps that download images read your contact address from the `WIKIMEDIA_CONTACT` environment variable. Set it yourself; it is never saved to a file. The tools pace their requests and back off when Wikimedia asks them to slow down.

```sh
mkdir -p tools/photos/cache
node tools/photos/export_catalog.js > tools/photos/cache/catalog.json

# 1. gather candidates for every model family (API only, no contact needed)
python3 tools/photos/search_candidates.py --no-previews

# 2. download previews for review
WIKIMEDIA_CONTACT="you@example.com" python3 tools/photos/search_candidates.py --previews-only
python3 tools/photos/make_sheets.py                # contact sheets in cache/sheets/

# 3. record your choices in selection.json, then download them
WIKIMEDIA_CONTACT="you@example.com" python3 tools/photos/fetch_selected.py
```

`photo_worker.py` runs steps 2 and 3 unattended. Start it once with your contact address and it will:

- wait for the search to finish,
- download the previews,
- download the selected photos whenever `cache/fetch.request` is created.

`selection.json` maps a watch id to the files that genuinely show it:

```json
{
  "rolex-submariner-date-126610ln-black": [
    { "file": "File:Example Submariner.jpg", "focus": "50% 45%", "zoom": 1.1, "shows": "116610LN" }
  ]
}
```

- **`focus`** frames the watch in square cards. It is a CSS `object-position` value.
- **`zoom`** crops in a little further on cards.
- **`shows`** marks a photo of a visually identical sibling reference. The product page caption then names the reference actually shown.

Only assign a photo when its dial, bezel and material match the listing. A photo of a different configuration would misrepresent the watch.

`fetch_selected.py` checks each file's licence again before downloading and refuses anything that doesn't allow commercial use.

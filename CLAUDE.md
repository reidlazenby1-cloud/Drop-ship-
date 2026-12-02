# Project notes

Static luxury watch store in `site/`: Rolex, Audemars Piguet, Richard Mille, Omega, Panerai and TAG Heuer. There are 353 listings, defined in `site/assets/js/catalog/<brand>.js`. See `site/README.md`.

## Pending: real photographs

Every watch currently shows an SVG illustration (`site/assets/js/render.js`). The owner wants real photos. They are sourced from Wikimedia Commons with the tools in `tools/photos/`; see `tools/photos/README.md`.

- Wikimedia refuses image downloads from tools that send no contact address. The owner's contact is in the environment variable `WIKIMEDIA_CONTACT`, which they set in the environment settings. Never write the address into commands, files or commits; the scripts read it from the environment.
- Wikimedia rate-limits this cloud connection, so run the worker in the background:
  ```sh
  node tools/photos/export_catalog.js > tools/photos/cache/catalog.json
  nohup python3 -u tools/photos/photo_worker.py > tools/photos/cache/worker.log 2>&1 &
  ```
  The worker searches each model family (resumable), then downloads previews. After that it waits for `tools/photos/cache/fetch.request`.
- When previews are done, run `python3 tools/photos/make_sheets.py` and review `tools/photos/cache/sheets/*.jpg`. Pick photos into `tools/photos/selection.json`.
- **Matching rule:** only assign a photo when brand, model, dial colour, bezel and case metal match the listing. Set `shows` when the photo is a visually identical sibling reference, and `focus`/`zoom` to frame it.
- Then `touch tools/photos/cache/fetch.request`. The worker downloads the originals, re-checks each licence and rebuilds `site/assets/js/photos.js`.
- QA: serve `site/` with `python3 -m http.server`, check cards, product galleries, captions and `credits.html`, then commit and push.

Do not use official brand or retailer photos: they are copyrighted.

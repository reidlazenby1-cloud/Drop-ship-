#!/usr/bin/env python3
"""Background worker for the Wikimedia downloads that need a contact address.

Wikimedia's robot policy requires image downloads to identify the operator.
Start this worker yourself, with your own contact address in WIKIMEDIA_CONTACT;
the address stays in this process's environment and is never written to disk:

    WIKIMEDIA_CONTACT="you@example.com" nohup python3 -u tools/photos/photo_worker.py \
        > tools/photos/cache/worker.log 2>&1 &

What it does:
  1. gathers candidate photos for every model family (resumable),
  2. downloads a preview of every candidate (for review on contact sheets),
  3. then, each time tools/photos/cache/fetch.request appears (after photos have
     been chosen in selection.json), downloads the chosen originals with
     fetch_selected.py and writes cache/fetch.done.
It exits when cache/worker.stop appears or after 4 hours.
"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
sys.path.insert(0, HERE)

import commons  # noqa: E402
import search_candidates  # noqa: E402
import fetch_selected  # noqa: E402


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def expected_families():
    catalog = json.load(open(os.path.join(CACHE, 'catalog.json')))
    return {w['collection'] for w in catalog}


def main():
    if not commons.CONTACT:
        log('WIKIMEDIA_CONTACT is not set: start the worker with your contact address.')
        sys.exit(1)
    deadline = time.time() + 4 * 3600
    pools_path = os.path.join(CACHE, 'pools.json')
    os.makedirs(search_candidates.PREVIEWS, exist_ok=True)
    log('worker started; gathering candidates for every model family')
    for attempt in range(6):
        try:
            pools = search_candidates.gather_pools()
            break
        except commons.RobotPolicyError as e:
            log('Wikimedia asked us to slow down (%s); pausing 5 minutes' % e)
            time.sleep(300)
    else:
        log('gave up gathering after repeated rate limits')
        sys.exit(2)
    open(os.path.join(CACHE, 'gather.done'), 'w').write('ok')
    log('downloading previews')
    ok = search_candidates.download_previews(pools, pools_path)
    open(os.path.join(CACHE, 'previews.done'), 'w').write('ok' if ok else 'partial')
    log('previews finished:', 'complete' if ok else 'partial')
    req, done, stop = (os.path.join(CACHE, n) for n in ('fetch.request', 'fetch.done', 'worker.stop'))
    while time.time() < deadline and not os.path.exists(stop):
        if os.path.exists(req):
            os.remove(req)
            if os.path.exists(done):
                os.remove(done)
            log('fetching selected photos')
            try:
                fetch_selected.main()
                open(done, 'w').write('ok')
            except Exception as e:
                open(done, 'w').write('error: %s' % e)
            log('fetch finished')
        time.sleep(10)
    log('worker exiting')


if __name__ == '__main__':
    main()

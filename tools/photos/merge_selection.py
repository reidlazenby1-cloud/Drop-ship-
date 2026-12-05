#!/usr/bin/env python3
"""Merge the reviewers' selection_ov.<group>.json files into selection_ov.json.

Only listing entries are kept (keys starting with "_", such as "_rejected",
stay in the group files). Later files do not overwrite earlier picks for the
same listing; their photos are appended, up to two per listing.
Usage: python3 tools/photos/merge_selection.py
"""
import glob
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    out = {}
    for path in sorted(glob.glob(os.path.join(HERE, 'selection_ov.*.json'))):
        for k, picks in json.load(open(path)).items():
            if k.startswith('_'):
                continue
            have = out.setdefault(k, [])
            for p in picks:
                if len(have) < 2 and p['ov'] not in {h['ov'] for h in have}:
                    have.append(p)
        print(os.path.basename(path))
    json.dump(out, open(os.path.join(HERE, 'selection_ov.json'), 'w'), indent=1)
    print('%d listings, %d photos' % (len(out), len({p['ov'] for v in out.values() for p in v})))


if __name__ == '__main__':
    main()

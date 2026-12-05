# Reviewing photo candidates

Reviewers pick which freely licensed photos genuinely show each watch we list. A wrong photo misrepresents the watch for sale, so when in doubt, leave the listing on its illustration.

## Inputs

- `cache/ov_sheets/<collection>.jpg`: contact sheets. Each tile is numbered `#n`.
- `cache/ov_sheets/<collection>.json`: maps `n` to the Openverse id.
- `cache/ov_previews/<id>.jpg`: the full preview, about 500 px. Open it to check details before picking.
- `cache/ov_pools.json` → `images[id]`: title, tags, licence and creator.
- `cache/listings_by_collection.json`: our listings per collection, with id, name, ref, nickname, dial, bezel, material, bracelet and size.

## Matching rule (all must hold)

Brand, model, **dial colour and layout**, **bezel** (type, colour and material: ceramic or aluminium, fluted, smooth, diamond, tachymeter and so on) and **case metal** (steel, yellow, white or rose gold, two-tone, titanium, ceramic, carbon) all match the listing. The bracelet type should match too: Oyster, Jubilee, President, rubber, leather.

- **Exact reference:** if the photo is of exactly that reference, or the title or tags name it, pick it without `shows`.
- **Sibling reference:** if the photo shows a *visually identical* sibling reference, pick it with `"shows": "<that ref>"`. Visually identical means the same dial, bezel, metal and bracelet, with only movement or minor case changes. Examples: 116610LN for 126610LN, 116500LN for 126500LN.
- **Not a sibling:** generations that look different are not siblings and must not be used:
  - aluminium versus ceramic bezel (16610 vs 116610LN),
  - small versus maxi markers,
  - "Pepsi" GMT on Jubilee (126710BLRO) versus older Oyster versions only when the bracelet also differs. Bracelet differences are acceptable only if you note them; prefer exact matches.
- **Vintage:** vintage listings need the same reference family and dial style, for example a gilt dial versus a matte dial.
- **Tags and titles can be wrong:** trust what you see.

## Photo quality (all must hold)

The photo will be cut out by a background-removal model and placed on a plain bone background, so it must cut out cleanly.

- **Subject:** the watch is the clear main subject, sharp and well lit, with the dial readable.
- **Not on the wrist:** no wrist shots, hands, arms or people. The cut-out would keep the arm.
- **Nothing in the way:** no other watches, boxes, papers or straps overlapping or crowding the watch. Objects at a distance are fine.
- **Framing:** the whole watch head is visible. Bracelet ends may be cut off by the frame.
- **No watermarks** or text overlays.
- **No official brand or retailer press images:** reject anything that looks like a manufacturer render or a catalogue shot, such as a perfect white seamless background with a brand-style composition. These are often copyrighted and re-uploaded under the wrong licence.
- **Faces:** no faces anywhere in the frame.

## Output

Write `tools/photos/selection_ov.<your-group>.json`:

```json
{
  "<listing id>": [ {"ov": "<openverse id>", "shows": "116610LN", "why": "black ceramic Sub Date, Oyster bracelet"} ]
}
```

- **Count:** at most 2 photos per listing. The first one becomes the card image, so put the best first.
- **Reusing a photo:** one photo may serve several listings only if they are visually identical configurations.
- **`why`:** a short reason. The lead reads it during QA.
- **Rejected candidates:** list them under `"_rejected"` with a one-line reason each, if useful.

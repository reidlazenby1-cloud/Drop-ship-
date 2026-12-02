# Watch store website

A static luxury watch storefront covering six houses: **353 watches across 39 collections**. It needs no build step or server code.

| Brand | Watches | Collections |
|---|---|---|
| Rolex | 261 | Every current collection, plus discontinued and vintage references |
| Audemars Piguet | 20 | Royal Oak, Royal Oak Offshore |
| Richard Mille | 16 | Sport, Chronographs, Tourbillons, Women's |
| Omega | 26 | Speedmaster, Seamaster Diver 300M, Planet Ocean, Aqua Terra, Seamaster 300, Constellation |
| Panerai | 15 | Luminor, Submersible, Radiomir |
| TAG Heuer | 15 | Monaco, Carrera, Aquaracer, Autavia |

![Homepage](../screenshots/home.png)

![Product page](../screenshots/product.png)

## Pages

| Page | What it does |
|---|---|
| `index.html` | Home: hero carousel, shop by brand, new releases, icons, most wanted, vintage, Royal Oak feature |
| `shop.html` | Full catalogue with filters (brand, collection, availability, style, material, dial colour, case size, price), search, sort and shareable URLs, e.g. `shop.html?brand=omega` or `shop.html?collection=royal-oak` |
| `watch.html?id=…` | Product page: photo gallery with credits (or illustrations), specs, condition, enquiry form, related watches |
| `collections.html` | Every brand and collection |
| `bag.html` | Bag review and order request |
| `wishlist.html` | Saved watches (stored in the browser) |
| `credits.html` | Credits and licences for every photograph in use |
| `about.html`, `contact.html` | Brand story, authentication, warranty, FAQ, contact form |

## Run it locally

```sh
cd site && python3 -m http.server 8000   # then visit http://localhost:8000
```

## Deploy

Any static host works. On Netlify, Cloudflare Pages or Vercel, set the **publish directory** to `site`. There is no build command.

## Photos

Every watch can show real photographs. Until a watch has one, it shows an illustration drawn from its specs. Each case shape is drawn correctly: round, the Panerai cushion with its crown bridge, the Royal Oak octagon, the Richard Mille tonneau and the square Monaco.

There are two ways to add photos. Both are described in [`tools/photos/README.md`](../tools/photos/README.md):

- **Your own or your supplier's photos of the watch for sale.** Drop them into `site/assets/photos/supplier/` and run one script.
- **Freely licensed reference photos from Wikimedia Commons.** Tools search, review and download them, check each licence and record the credits. Each photo is credited on its product page and on `credits.html`.

Official brand and retailer photos are copyrighted and aren't used.

## Customise

- **Brand name, contact details, warranty and returns terms:** `assets/js/config.js`. Also update the `<title>` tags in the HTML files.
- **Watches and prices:** `assets/js/catalog/<brand>.js`. Each `w({...})` call is one listing, and `set({...})` holds the shared fields for the lines that follow it. `price: null` shows "Price on request".
- **Checkout:** by default, "Request order" emails the order to the address in `config.js`. To use Shopify, Stripe or another checkout, set `checkoutMode: 'external'` and `checkoutUrl`.

## Before taking real orders

1. **Prices are placeholder estimates** of late-2026 market values. Replace them with your supplier's numbers.
2. **Contact details are placeholders.**
3. **Promises must match reality.** The copy promises authentication, a 24-month warranty, 14-day returns, insured shipping and a full refund on any non-authentic watch. Edit `config.js`, `about.html` and the FAQ in `contact.html` to match what you and your supplier actually provide.
4. **Genuine stock only.** The footer states the store is independent and not affiliated with any of the six brands. That is required to use their names. Listing counterfeit or "replica" watches is trademark counterfeiting. Any of these brands sold through general dropship catalogues such as CJ or AliExpress falls into that category.
5. **References to double-check:**
   - Some 2026 references were taken from press coverage at launch: the 125602 Daytona, the 134303 Oyster Perpetual "100 Years", the 228235 aventurine Day-Date, the 126680/126688 Yacht-Master II and the Panerai PAM01711.
   - Several Richard Mille calibre names and case dimensions are approximate.
   - Check all of these against the brands' own sites before quoting them to a customer.

## Files

```
site/
  index.html  shop.html  watch.html  collections.html  bag.html  wishlist.html  credits.html  about.html  contact.html
  assets/
    css/styles.css
    js/config.js              store settings
    js/catalog/core.js        catalogue builder
    js/catalog/<brand>.js     one file per brand
    js/catalog/finalize.js    lookups, filters and labels
    js/photos.js              photo manifest (generated)
    js/render.js              illustrations for watches without photos
    js/app.js                 header, footer, bag, wishlist, search, cards, photos
    js/pages/*.js             page-specific scripts
    photos/                   photographs (supplier/ and downloaded reference photos)
    fonts/                    Cormorant Garamond + Inter (SIL Open Font License)
tools/photos/                 photo search, review and download tools (not deployed)
```

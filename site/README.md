# Watch store website

A static luxury watch storefront listing the full Rolex catalogue: **261 watches across 20 collections** (170 current, 66 discontinued, 25 vintage). It needs no build step or server code.

![Homepage](../screenshots/home.png)

![Product page](../screenshots/product.png)

## Pages

| Page | What it does |
|---|---|
| `index.html` | Home: hero carousel, new releases, collections, most wanted, vintage, how it works |
| `shop.html` | Full catalogue with filters (collection, availability, category, material, dial colour, size, price), search, sort and shareable filter URLs, e.g. `shop.html?collection=submariner` |
| `watch.html?id=…` | Product page: 3 image views with zoom, specs, condition, enquiry form, related watches, recently viewed |
| `collections.html` | All 20 collections with descriptions |
| `bag.html` | Bag review and order request form |
| `wishlist.html` | Saved watches (stored in the browser) |
| `about.html`, `contact.html` | Brand story, authentication, warranty, FAQ, contact form |

## Run it locally

Open `index.html` in a browser, or serve the folder:

```sh
cd site && python3 -m http.server 8000   # then visit http://localhost:8000
```

## Deploy

Any static host works. On Netlify, Cloudflare Pages or Vercel, set the **publish directory** to `site`. There is no build command.

## Customise

- **Brand name, contact details, warranty and returns terms:** `assets/js/config.js`. The header, footer and copy read from it. Also update the `<title>` tags in the HTML files.
- **Watches and prices:** `assets/js/catalog.js`. Each `w({...})` call is one listing. `price: null` shows "Price on request".
- **Real photos:** add `image: 'assets/img/your-photo.jpg'` to a listing. The site then shows the photo instead of the illustration.
- **Checkout:** by default, "Request order" emails the order to the address in `config.js`. To use Shopify, Stripe or another checkout, set `checkoutMode: 'external'` and `checkoutUrl` in `config.js`.

## How the watch images work

Every watch is drawn as an SVG illustration by `assets/js/render.js`, from a short description of its case metal, bezel, dial, markers, hands and bracelet. Rolex's own photographs are copyrighted, and its crown logo and name are trademarks. So the illustrations carry **no logos or brand text**, and the product page labels them as renderings.

## Before taking real orders

1. **Prices are placeholder estimates** of late-2026 market values. Replace them with your supplier's numbers.
2. **Contact details are placeholders** (`concierge@example.com`, `+1 (555) 010-0199`).
3. **Promises must match reality.** The copy promises authentication, a 24-month warranty, 14-day returns, insured shipping and a full refund on any non-authentic watch. Edit `config.js`, `about.html` and the FAQ in `contact.html` to match what you and your supplier actually provide.
4. **Genuine stock only.** The footer states the store is independent and not affiliated with Rolex. That is required to use the model names. Listing counterfeit or "replica" watches is trademark counterfeiting. Any "Rolex" from general dropship catalogues such as CJ or AliExpress falls into that category.
5. **Newest references to double-check:** some 2026 references were taken from press coverage around launch: the 125602 Daytona, the 134303 Oyster Perpetual "100 Years", the 228235 aventurine Day-Date and the 126680/126688 Yacht-Master II. One report says the steel Pepsi 126710BLRO was discontinued in 2026; it is listed here as current. Check these against rolex.com.

## Files

```
site/
  index.html  shop.html  watch.html  collections.html  bag.html  wishlist.html  about.html  contact.html
  assets/
    css/styles.css
    js/config.js         store settings
    js/catalog.js        all watches and collections
    js/render.js         SVG watch illustrations
    js/app.js            header, footer, bag, wishlist, search, product cards
    js/pages/*.js        page-specific scripts
    fonts/               Cormorant Garamond + Inter (SIL Open Font License)
    img/favicon.svg
```

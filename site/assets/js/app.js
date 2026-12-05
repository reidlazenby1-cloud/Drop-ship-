/*
 * Shared site shell: header, footer, bag, wishlist, search, cards, photos.
 */
(function (global) {
  'use strict';

  var SITE = global.SITE, Catalog = global.Catalog, WR = global.WatchRender;
  var PHOTOS = global.PHOTOS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- icons ---------------- */
  var I = {
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.5 4 4.2 7.4 4.2c2 0 3.5 1.1 4.6 2.6 1.1-1.5 2.6-2.6 4.6-2.6 3.4 0 5.7 3.3 4.6 6.7-1.6 4.8-9.2 9.4-9.2 9.4z"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12.5H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5 5 19"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 12h17M14 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    shield: '<svg viewBox="0 0 32 32"><path d="M16 3 5 7v8c0 7 4.7 11.6 11 14 6.3-2.4 11-7 11-14V7L16 3z"/><path d="m11 16 3.5 3.5L21 13"/></svg>',
    truck: '<svg viewBox="0 0 32 32"><path d="M3 8h16v14H3zM19 13h6l4 5v4h-10"/><circle cx="9" cy="24" r="2.5"/><circle cx="24" cy="24" r="2.5"/></svg>',
    cert: '<svg viewBox="0 0 32 32"><circle cx="16" cy="13" r="7"/><path d="m11.5 18.5-2.5 10 7-3.5 7 3.5-2.5-10"/><path d="m13 13 2 2 4-4"/></svg>',
    ret: '<svg viewBox="0 0 32 32"><path d="M6 12h15a6 6 0 0 1 0 12h-9"/><path d="m11 7-5 5 5 5"/></svg>',
    chat: '<svg viewBox="0 0 32 32"><path d="M5 7h22v14H14l-6 5v-5H5z"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.6"/></svg>'
  };

  /* ---------------- formatting ---------------- */
  var fmt = new Intl.NumberFormat(SITE.locale || 'en-US', { style: 'currency', currency: SITE.currency || 'USD', maximumFractionDigits: 0 });
  function price(p) { return p == null ? 'Price on request' : fmt.format(p); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function watchUrl(w) { return 'watch.html?id=' + encodeURIComponent(w.id || w); }
  function shopUrl(q) {
    var s = Object.keys(q || {}).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
    return 'shop.html' + (s ? '?' + s : '');
  }
  function collOf(w) { return Catalog.collection(w.collection) || { name: w.collection }; }
  function brandOf(w) { return Catalog.brand(w.brand) || { name: w.brand }; }
  function fullName(w) { return w.name + (w.nickname ? ' “' + w.nickname + '”' : ''); }
  function label(w) { return brandOf(w).name + ' ' + fullName(w); }

  /* ---------------- photos ---------------- */
  function photosOf(w) {
    var list = (PHOTOS[w.id] || []).slice();
    if (w.image) list.unshift({ src: w.image, thumb: w.image, credit: '', supplier: true });
    return list;
  }
  function photoImg(w, ph, opts) {
    opts = opts || {};
    var style = '';
    if (ph.focus) style += 'object-position:' + esc(ph.focus) + ';';
    if (ph.zoom && opts.card) style += '--z:' + (+ph.zoom || 1) + ';';
    if (ph.fit) style += 'object-fit:' + esc(ph.fit) + ';';
    var src = opts.full ? ph.src : (ph.thumb || ph.src);
    var srcset = ph.thumb && ph.src && ph.thumb !== ph.src ? ' srcset="' + esc(ph.thumb) + ' 640w, ' + esc(ph.src) + ' 1600w" sizes="' + (opts.full ? '(max-width: 980px) 100vw, 55vw' : '(max-width: 680px) 50vw, 25vw') + '"' : '';
    return '<img class="photo" src="' + esc(src) + '"' + srcset + ' alt="' + esc(label(w) + ', reference ' + w.ref + ', ' + w.dial + ' dial') + '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async"' + (style ? ' style="' + style + '"' : '') + '>';
  }
  function credit(ph) {
    if (!ph || ph.supplier) return ph && ph.credit ? esc(ph.credit) : '';
    var lic = ph.license ? (ph.licenseUrl ? '<a href="' + esc(ph.licenseUrl) + '" target="_blank" rel="noopener license">' + esc(ph.license) + '</a>' : esc(ph.license)) : '';
    var src = ph.source ? ' via <a href="' + esc(ph.source) + '" target="_blank" rel="noopener">' + esc(ph.sourceName || 'Wikimedia Commons') + '</a>' : '';
    return 'Photo: ' + esc(ph.credit || 'Unknown author') + (lic ? ', ' + lic : '') + src + (ph.modified ? '. ' + esc(ph.modified) : '') + (ph.shows ? '. Shows ref. ' + esc(ph.shows) : '');
  }

  /* ---------------- rendering ---------------- */
  function art(w, opts) {
    opts = opts || {};
    var ph = opts.illustration ? null : photosOf(w)[opts.photo || 0];
    if (ph && opts.view !== 'detail') return photoImg(w, ph, opts);
    return WR.svg(w.look, { view: opts.view, title: opts.title ? label(w) + ', reference ' + w.ref : null, seed: w.id });
  }
  var io = 'IntersectionObserver' in global ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      paint(e.target);
      io.unobserve(e.target);
    });
  }, { rootMargin: '500px 0px' }) : null;
  function paint(el) {
    if (el.dataset.done) return;
    var w = Catalog.byId[el.dataset.id];
    if (w) el.innerHTML = art(w, { view: el.dataset.view, title: el.dataset.title === '1', card: el.dataset.card === '1' });
    el.dataset.done = '1';
  }
  function hydrate(root) {
    $$('.render[data-id]:not([data-done])', root).forEach(function (el) { io ? io.observe(el) : paint(el); });
  }
  function placeholder(w, view, cls, card) {
    var photo = photosOf(w).length && view !== 'detail';
    return '<div class="render' + (photo ? ' is-photo' : '') + (cls ? ' ' + cls : '') + '" data-id="' + esc(w.id) + '"' + (view ? ' data-view="' + view + '"' : '') + (card ? ' data-card="1"' : '') + ' data-title="1"></div>';
  }

  /* ---------------- persistent state ---------------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  var BAG_KEY = 'mrd.bag', WISH_KEY = 'mrd.wish';
  var bag = load(BAG_KEY).filter(function (id) { return Catalog.byId[id]; });
  var wish = load(WISH_KEY).filter(function (id) { return Catalog.byId[id]; });

  function inBag(id) { return bag.indexOf(id) > -1; }
  function inWish(id) { return wish.indexOf(id) > -1; }
  function addToBag(id) {
    if (!inBag(id)) { bag.push(id); save(BAG_KEY, bag); }
    updateCounts(); renderBag(); openDrawer('bag');
    document.dispatchEvent(new CustomEvent('bag:change'));
  }
  function removeFromBag(id) {
    bag = bag.filter(function (x) { return x !== id; }); save(BAG_KEY, bag); updateCounts(); renderBag();
    document.dispatchEvent(new CustomEvent('bag:change'));
  }
  function toggleWish(id) {
    var on;
    if (inWish(id)) { wish = wish.filter(function (x) { return x !== id; }); on = false; }
    else { wish.push(id); on = true; }
    save(WISH_KEY, wish); updateCounts();
    $$('[data-wish="' + id + '"]').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    var w = Catalog.byId[id];
    toast(on ? 'Saved to your wishlist: ' + brandOf(w).name + ' ' + w.ref : 'Removed from your wishlist');
    document.dispatchEvent(new CustomEvent('wish:change'));
  }
  function updateCounts() {
    $$('[data-count="bag"]').forEach(function (e) { e.textContent = bag.length || ''; e.dataset.n = bag.length; });
    $$('[data-count="wish"]').forEach(function (e) { e.textContent = wish.length || ''; e.dataset.n = wish.length; });
    $$('[data-count-label="bag"]').forEach(function (e) { e.textContent = bag.length ? '(' + bag.length + ')' : ''; });
  }

  /* ---------------- cards ---------------- */
  function badges(w) {
    var b = [];
    if (w.tags && w.tags.indexOf('new') > -1) b.push('<span class="badge accent">New ' + (w.year >= 2025 ? w.year : '') + '</span>');
    if (w.status === 'vintage') b.push('<span class="badge dark">Vintage</span>');
    else if (w.status === 'discontinued') b.push('<span class="badge">Discontinued</span>');
    else if (b.length === 0 && w.condition === 'Unworn') b.push('<span class="badge">Unworn</span>');
    return b.slice(0, 2).join('');
  }
  function card(w, opts) {
    if (typeof opts !== 'object' || opts === null) opts = {}; // also safe as an Array.map callback
    var hasPhoto = photosOf(w).length > 0;
    return '<article class="card' + (hasPhoto ? ' has-photo' : '') + (opts.dark ? ' on-dark' : '') + '">' +
      '<a class="media" href="' + watchUrl(w) + '" aria-label="' + esc(label(w)) + ', ' + esc(w.dial) + '">' +
        '<div class="badges">' + badges(w) + '</div>' +
        placeholder(w, null, null, true) +
        '<span class="quick">View ' + I.arrow + '</span>' +
      '</a>' +
      '<button class="wish' + (inWish(w.id) ? ' on' : '') + '" data-wish="' + esc(w.id) + '" aria-pressed="' + inWish(w.id) + '" aria-label="Save to wishlist">' + I.heart + '</button>' +
      '<a class="body" href="' + watchUrl(w) + '" tabindex="-1">' +
        '<span class="coll"><strong>' + esc(brandOf(w).name) + '</strong> — ' + esc(collOf(w).name) + '</span>' +
        '<span class="title">' + esc(w.name) + (w.nickname ? ' <span class="nick">' + esc(w.nickname) + '</span>' : '') + '</span>' +
        '<span class="spec">Ref. ' + esc(w.ref) + ' · ' + esc(w.dial) + '</span>' +
        '<span class="foot"><span class="price">' + (w.price == null ? '<span class="por">Price on request</span>' : price(w.price)) + '</span>' +
        '<span class="size">' + esc(w.sizeLabel || (w.size + ' mm')) + '</span></span>' +
      '</a>' +
    '</article>';
  }

  /* ---------------- header & footer ---------------- */
  function countIn(slug) { return Catalog.all.filter(function (w) { return w.collection === slug; }).length; }
  function countBrand(slug) { return Catalog.all.filter(function (w) { return w.brand === slug; }).length; }
  function topCollections(brand, n) {
    return Catalog.collectionsOf(brand).map(function (c) { return [c, countIn(c.slug)]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, n).map(function (x) { return x[0]; });
  }
  var COORD = '51°28′38″N · 0°00′05″W';
  var MARK = '<svg class="mark" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"/><line x1="13" y1="0.5" x2="13" y2="25.5"/></svg>';
  function logo() {
    return '<a class="logo" href="index.html" aria-label="' + esc(SITE.name) + ' home">' + MARK + '<span class="word">' + esc(SITE.name) + '</span><span class="sub">' + esc(SITE.tagline) + '</span></a>';
  }
  function header(page) {
    var a = function (p) { return page === p ? ' active' : ''; };
    var cols = Catalog.brands.map(function (b) {
      return '<div class="mega-col"><a class="mega-brand" href="' + shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '<small>' + countBrand(b.slug) + ' watches · ' + esc(b.origin || '') + '</small></a><ul>' +
        topCollections(b.slug, 6).map(function (c) { return '<li><a href="' + shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a></li>'; }).join('') +
        '<li class="all"><a href="' + shopUrl({ brand: b.slug }) + '">All ' + esc(b.name) + ' →</a></li></ul></div>';
    }).join('');
    var utility = '<div class="utility" role="note"><div class="wrap">' +
      '<span class="u-left">' + COORD + '</span>' +
      '<span class="u-mid"><span>' + esc(SITE.freeShippingNote) + '</span><span><i>/</i>' + SITE.warrantyMonths + '-month warranty</span><span><i>/</i>' + SITE.returnDays + '-day returns</span></span>' +
      '<span class="u-right"><span class="dot-live" aria-hidden="true"></span><span>Local time <span data-clock>--:--:--</span></span></span>' +
      '</div></div>';
    return utility + '<header class="site-header"><div class="wrap bar">' +
      '<nav class="nav-left" aria-label="Primary">' +
        '<button class="icon-btn menu-toggle" data-open="mnav" aria-label="Open menu">' + I.menu + '</button>' +
        '<a class="nav-link' + a('shop') + '" href="shop.html">Watches</a>' +
        '<div class="has-mega"><a class="nav-link' + a('collections') + '" href="collections.html">Houses</a>' +
          '<div class="mega" role="region" aria-label="Houses and collections"><div class="wrap mega-brands">' + cols + '</div></div>' +
        '</div>' +
        '<a class="nav-link' + a('new') + '" href="' + shopUrl({ tag: 'new' }) + '">New</a>' +
        '<a class="nav-link' + a('vintage') + '" href="' + shopUrl({ status: 'vintage' }) + '">Vintage</a>' +
      '</nav>' +
      logo() +
      '<div class="nav-right">' +
        '<a class="nav-link' + a('about') + '" href="about.html">Maison</a>' +
        '<a class="nav-link' + a('contact') + '" href="contact.html">Concierge</a>' +
        '<button class="icon-btn search-btn" data-open="search" aria-label="Search">' + I.search + '<span>Search</span><kbd>/</kbd></button>' +
        '<a class="icon-btn" href="wishlist.html" aria-label="Wishlist">' + I.heart + '<span class="count" data-count="wish"></span></a>' +
        '<button class="icon-btn" data-open="bag" aria-label="Shopping bag">' + I.bag + '<span class="count" data-count="bag"></span></button>' +
      '</div>' +
    '</div></header>';
  }

  function mobileNav() {
    var brands = Catalog.brands.map(function (b) {
      return '<details><summary>' + esc(b.name) + '</summary><nav><a href="' + shopUrl({ brand: b.slug }) + '">All ' + esc(b.name) + '</a>' +
        Catalog.collectionsOf(b.slug).map(function (c) { return '<a href="' + shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a>'; }).join('') + '</nav></details>';
    }).join('');
    return '<div class="mobile-nav" id="mnav" aria-hidden="true"><div class="scrim" data-close></div><div class="panel" role="dialog" aria-label="Menu">' +
      '<button class="close-x close" data-close aria-label="Close menu">' + I.close + '</button>' +
      '<p class="m-coord">' + COORD + '</p>' +
      '<nav><a href="shop.html">Watches <small>' + Catalog.all.length + '</small></a><a href="collections.html">Houses <small>' + Catalog.brands.length + '</small></a><a href="' + shopUrl({ tag: 'new' }) + '">New arrivals</a><a href="' + shopUrl({ status: 'vintage' }) + '">Vintage</a><a href="about.html">Maison</a><a href="contact.html">Concierge</a><a href="wishlist.html">Wishlist</a></nav>' +
      '<div class="mnav-brands"><span class="label">Shop by house</span>' + brands + '</div>' +
    '</div></div>';
  }

  function footer() {
    var yr = new Date().getFullYear();
    var names = Catalog.brands.map(function (b) { return b.name; });
    var owners = 'Rolex SA, Audemars Piguet Holding SA, Richard Mille SA, Omega SA (Swatch Group), Officine Panerai (Richemont) and TAG Heuer (LVMH)';
    return '<footer class="site-footer"><div class="wrap">' +
      '<div class="f-top">' +
        '<div class="f-intro"><h3>The line time is <em>measured</em> from.</h3>' +
          '<p>An independent house for fine watches from ' + esc(names.slice(0, -1).join(', ')) + ' and ' + esc(names[names.length - 1]) + ': current production, recently discontinued references and collectable vintage, each one inspected before it ships.</p>' +
          '<form class="news" data-newsletter><label class="sr-only" for="fnews">Email address</label><input id="fnews" type="email" placeholder="Join the private list" required><button type="submit">Subscribe ' + I.arrow + '</button></form>' +
        '</div>' +
        '<div><h4>Houses</h4><ul>' + Catalog.brands.map(function (b) { return '<li><a href="' + shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '</a></li>'; }).join('') + '</ul></div>' +
        '<div><h4>Watches</h4><ul><li><a href="shop.html">All watches</a></li><li><a href="' + shopUrl({ tag: 'new' }) + '">New releases</a></li><li><a href="' + shopUrl({ status: 'current' }) + '">Current catalogue</a></li><li><a href="' + shopUrl({ status: 'discontinued' }) + '">Discontinued</a></li><li><a href="' + shopUrl({ status: 'vintage' }) + '">Vintage</a></li><li><a href="collections.html">Houses &amp; collections</a></li></ul></div>' +
        '<div><h4>Client services</h4><ul><li><a href="contact.html">Concierge</a></li><li><a href="contact.html#faq">Shipping &amp; returns</a></li><li><a href="about.html#authenticity">Authenticity</a></li><li><a href="about.html#warranty">Warranty</a></li><li><a href="contact.html#sell">Sell or trade</a></li><li><a href="credits.html">Image credits</a></li><li><a href="mailto:' + esc(SITE.email) + '">' + esc(SITE.email) + '</a></li><li><a href="tel:' + esc(SITE.phone.replace(/[^+\d]/g, '')) + '">' + esc(SITE.phone) + '</a></li></ul></div>' +
      '</div>' +
      '<div class="f-word" aria-hidden="true">Meri<em>d</em>ian</div>' +
      '<div class="f-bar"><span>© ' + yr + ' ' + esc(SITE.name) + ' ' + esc(SITE.tagline) + '</span><span>' + COORD + '</span><span class="clock"><span class="dot-live" aria-hidden="true"></span>Local time <span data-clock>--:--:--</span></span></div>' +
      '<div class="legal"><p>' + esc(SITE.name) + ' is an independent retailer and is not affiliated with, authorised, sponsored or endorsed by ' + owners + ', or any of their subsidiaries. All brand and model names are trademarks of their respective owners and are used only to identify the watches offered. Photographs credited to Wikimedia Commons are reference images of the model, used under their free licences; drawings are illustrative renderings. Photographs of the exact watch are available on request. Prices are subject to change.</p>' +
      '<div class="pay" aria-label="Accepted payments"><span>VISA</span><span>MC</span><span>AMEX</span><span>WIRE</span></div></div>' +
    '</div></footer>';
  }

  /* ---------------- bag drawer ---------------- */
  function drawerHTML() {
    return '<div class="drawer" id="bag" aria-hidden="true"><div class="scrim" data-close></div><aside class="panel" role="dialog" aria-label="Shopping bag">' +
      '<div class="d-head"><h3>Your bag <span class="label" data-count-label="bag"></span></h3><button class="close-x" data-close aria-label="Close bag">' + I.close + '</button></div>' +
      '<div class="d-body" id="bag-body"></div><div class="d-foot" id="bag-foot"></div></aside></div>';
  }
  function bagTotals() {
    var sum = 0, por = 0;
    bag.forEach(function (id) { var w = Catalog.byId[id]; if (w.price == null) por++; else sum += w.price; });
    return { sum: sum, por: por };
  }
  function renderBag() {
    var body = $('#bag-body'), foot = $('#bag-foot');
    if (!body) return;
    if (!bag.length) {
      body.innerHTML = '<div class="empty-bag"><h4>Your bag is empty</h4><p>From the Submariner to the Royal Oak, every reference is a click away.</p><a class="btn" href="shop.html">Explore the watches ' + I.arrow + '</a></div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = bag.map(function (id) {
      var w = Catalog.byId[id];
      return '<div class="line-item"><a class="thumb" href="' + watchUrl(w) + '">' + placeholder(w, 'dial') + '</a><div>' +
        '<div class="s" style="margin:0 0 2px"><strong>' + esc(brandOf(w).name) + '</strong></div><div class="t">' + esc(w.name) + '</div><div class="s">Ref. ' + esc(w.ref) + ' · ' + esc(w.dial) + '<br>' + esc(w.condition) + '</div>' +
        '<div class="row"><button class="rm" data-remove="' + esc(w.id) + '">Remove</button><span class="p">' + price(w.price) + '</span></div></div></div>';
    }).join('');
    var t = bagTotals();
    foot.innerHTML = '<div class="totals"><span>Subtotal</span><span>' + fmt.format(t.sum) + (t.por ? ' + ' + t.por + ' on request' : '') + '</span></div>' +
      '<div class="totals"><span>Insured shipping</span><span>Complimentary</span></div>' +
      '<div class="totals grand"><span>Total</span><span>' + fmt.format(t.sum) + '</span></div>' +
      '<p class="form-note" style="margin:6px 0 16px">Taxes and duties are confirmed with your order. Each watch is reserved for you for 48 hours once your order request is received.</p>' +
      '<a class="btn block" href="bag.html">Checkout ' + I.arrow + '</a>';
    hydrate(body);
  }

  /* ---------------- search ---------------- */
  function searchHTML() {
    var pop = ['Submariner', 'Royal Oak', 'Daytona', 'Speedmaster', 'Luminor', 'RM 011', 'Monaco', 'Pepsi', 'Day-Date', 'Paul Newman'];
    return '<div class="search-overlay" id="search" role="dialog" aria-label="Search" aria-hidden="true"><div class="wrap">' +
      '<div class="top"><svg class="mag" viewBox="0 0 24 24">' + I.search.replace(/<\/?svg[^>]*>/g, '') + '</svg>' +
      '<label class="sr-only" for="q">Search watches</label><input id="q" type="search" placeholder="Search by brand, model, reference or nickname" autocomplete="off">' +
      '<button class="close-x" data-close aria-label="Close search">' + I.close + '</button></div>' +
      '<p class="hint" id="q-hint">Try a reference such as 126610LN or 15510ST, or a nickname such as Batman.</p>' +
      '<div class="popular">' + pop.map(function (p) { return '<button data-q="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>' +
      '<div class="results" id="q-results"></div></div></div>';
  }
  function haystack(w) {
    if (!w._hay) w._hay = (brandOf(w).name + ' ' + (brandOf(w).short || '') + ' ' + w.name + ' ' + w.ref + ' ' + w.ref.replace(/[\s.]/g, '') + ' ' + (w.nickname || '') + ' ' + w.dial + ' ' + collOf(w).name + ' ' + w.material + ' ' + w.status + ' ' + w.bezel + ' ' + w.year).toLowerCase();
    return w._hay;
  }
  function search(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return Catalog.all.filter(function (w) { var h = haystack(w); return terms.every(function (t) { return h.indexOf(t) > -1; }); });
  }
  function runSearch(q) {
    var res = search(q), box = $('#q-results'), hint = $('#q-hint');
    if (!q.trim()) { box.innerHTML = ''; hint.textContent = 'Try a reference such as 126610LN or 15510ST, or a nickname such as Batman.'; return; }
    hint.innerHTML = res.length ? res.length + ' watch' + (res.length === 1 ? '' : 'es') + ' found. <a href="' + shopUrl({ q: q }) + '" style="text-decoration:underline">View all in the shop</a>' : 'No watches match “' + esc(q) + '”. Try a brand, model or reference.';
    box.innerHTML = res.slice(0, 24).map(function (w) {
      return '<a class="r" href="' + watchUrl(w) + '"><span class="thumb">' + placeholder(w, 'dial') + '</span><span><strong>' + esc(w.name) + (w.nickname ? ' · ' + esc(w.nickname) : '') + '</strong><span>' + esc(brandOf(w).name) + ' · Ref. ' + esc(w.ref) + ' · ' + esc(w.dial) + '</span></span><em>' + price(w.price) + '</em></a>';
    }).join('');
    hydrate(box);
  }

  /* ---------------- overlays ---------------- */
  var lastFocus = null;
  function openDrawer(id) {
    var el = document.getElementById(id);
    if (!el) return;
    lastFocus = document.activeElement;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked');
    if (id === 'search') { setTimeout(function () { $('#q').focus(); }, 30); return; }
    if (id === 'bag') renderBag();
    var f = el.querySelector('[data-close]:not(.scrim)') || el.querySelector('button');
    if (f) setTimeout(function () { f.focus(); }, 50);
  }
  function closeAll() {
    $$('.drawer.open, .mobile-nav.open, .search-overlay.open, .modal.open').forEach(function (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); });
    document.body.classList.remove('locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------------- toast ---------------- */
  var toastT;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* ---------------- reveal & rails ---------------- */
  function reveal(root) {
    if (!('IntersectionObserver' in global)) { $$('.reveal', root).forEach(function (e) { e.classList.add('in'); }); return; }
    var ob = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ob.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-stagger]', root).forEach(function (p) {
      var step = parseFloat(p.dataset.stagger) || 0.08;
      $$('.reveal', p).forEach(function (c, i) { if (!c.style.getPropertyValue('--d')) c.style.setProperty('--d', (i * step).toFixed(2) + 's'); });
    });
    $$('.lines', root).forEach(function (l) { $$('.ln > span', l).forEach(function (s, i) { s.style.setProperty('--i', i); }); });
    $$('.reveal:not(.in)', root).forEach(function (e) { ob.observe(e); });
  }
  function rails(root) {
    $$('[data-rail]', root).forEach(function (nav) {
      var rail = document.getElementById(nav.dataset.rail);
      if (!rail || nav.dataset.bound) return;
      nav.dataset.bound = '1';
      $$('button', nav).forEach(function (b) {
        b.addEventListener('click', function () {
          var dir = b.dataset.dir === 'prev' ? -1 : 1;
          rail.scrollBy({ left: dir * rail.clientWidth * 0.9, behavior: 'smooth' });
        });
      });
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var page = document.body.dataset.page || '';
    var h = $('#app-header'), f = $('#app-footer');
    if (h) h.outerHTML = header(page);
    if (f) f.outerHTML = footer();
    document.body.insertAdjacentHTML('beforeend', mobileNav() + drawerHTML() + searchHTML());

    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-open],[data-close],[data-wish],[data-remove],[data-add],[data-q]');
      if (!t) return;
      if (t.dataset.open) { e.preventDefault(); openDrawer(t.dataset.open); }
      else if (t.hasAttribute('data-close')) { e.preventDefault(); closeAll(); }
      else if (t.dataset.wish) { e.preventDefault(); toggleWish(t.dataset.wish); }
      else if (t.dataset.remove) { e.preventDefault(); removeFromBag(t.dataset.remove); }
      else if (t.dataset.add) { e.preventDefault(); addToBag(t.dataset.add); }
      else if (t.dataset.q) { e.preventDefault(); $('#q').value = t.dataset.q; runSearch(t.dataset.q); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll();
      if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openDrawer('search'); }
    });
    var qi = $('#q'), qt;
    qi.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { runSearch(qi.value); }, 120); });
    qi.addEventListener('keydown', function (e) { if (e.key === 'Enter' && qi.value.trim()) location.href = shopUrl({ q: qi.value.trim() }); });
    $$('[data-newsletter]').forEach(function (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); form.reset(); toast('Thank you. You’re on the list.'); });
    });
    updateCounts();
    hydrate(document);
    reveal(document);
    rails(document);
    clocks();
    headerScroll();
  }

  /* ---------------- live clocks & header state ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clocks() {
    function tick() {
      var d = new Date(), t = pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
      $$('[data-clock]').forEach(function (e) { e.textContent = t; });
    }
    tick(); setInterval(tick, 1000);
  }
  function headerScroll() {
    var h = $('.site-header');
    if (!h) return;
    var y0 = h.getBoundingClientRect().top + global.pageYOffset;
    function on() { h.classList.toggle('is-solid', global.pageYOffset > y0 + 40); }
    on(); global.addEventListener('scroll', on, { passive: true });
  }

  global.App = {
    I: I, $: $, $$: $$, esc: esc, price: price, fmt: fmt, watchUrl: watchUrl, shopUrl: shopUrl, collOf: collOf, brandOf: brandOf,
    fullName: fullName, label: label, art: art, placeholder: placeholder, hydrate: hydrate, card: card, badges: badges,
    photosOf: photosOf, photoImg: photoImg, credit: credit, reveal: reveal, rails: rails,
    bag: function () { return bag.slice(); }, bagTotals: bagTotals, addToBag: addToBag, removeFromBag: removeFromBag, inBag: inBag,
    wish: function () { return wish.slice(); }, inWish: inWish, toggleWish: toggleWish,
    search: search, toast: toast, live: function (el) { return WR.live(el); }, logo: logo, COORD: COORD, openDrawer: openDrawer, closeAll: closeAll, countIn: countIn, countBrand: countBrand, boot: boot,
    clearBag: function () { bag = []; save(BAG_KEY, bag); updateCounts(); renderBag(); }
  };
})(window);

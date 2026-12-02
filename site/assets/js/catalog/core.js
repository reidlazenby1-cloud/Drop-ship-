/*
 * Catalog core
 * ------------------------------------------------------------------
 * Shared builder used by the per-brand files in this folder
 * (rolex.js, audemars-piguet.js, ...). Each brand file registers its
 * brand, its collections and its watches; finalize.js then builds the
 * lookups the site uses (window.Catalog).
 *
 * Each watch entry:
 *   brand, collection, name, ref, dial, dialKey, size, material,
 *   metalKey, bezel, bracelet, movement, power, wr, year, endYear,
 *   status ('current' | 'discontinued' | 'vintage'), price (USD or null),
 *   nickname, note, tags ['new','featured','bestseller'], style, look
 *
 * PRICES ARE PLACEHOLDER ESTIMATES. Replace them with your supplier's
 * numbers before taking orders. price: null shows "Price on request".
 */
(function (global) {
  'use strict';

  var BRANDS = [], COLLECTIONS = [], CATALOG = [];
  var ctxDefaults = {}, brandSlug = null;
  var used = {};

  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function merge(a, b) {
    var out = {}, k;
    for (k in a) out[k] = isObj(a[k]) ? merge(a[k], {}) : a[k];
    for (k in b) {
      if (isObj(b[k]) && isObj(out[k])) out[k] = merge(out[k], b[k]);
      else out[k] = isObj(b[k]) ? merge(b[k], {}) : b[k];
    }
    return out;
  }
  function L() { // merge any number of look fragments, left to right
    var out = {};
    for (var i = 0; i < arguments.length; i++) out = merge(out, arguments[i] || {});
    return out;
  }
  function slug(s) {
    return String(s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  /* ---------------- registration ---------------- */
  function brand(b) { BRANDS.push(b); brandSlug = b.slug; }
  function useBrand(s) { brandSlug = s; }
  function collection(c) {
    if (!c.brand) c.brand = brandSlug;
    COLLECTIONS.push(c);
  }
  function set(d) { ctxDefaults = merge({ brand: brandSlug }, d); }
  function w(o) {
    var e = merge(ctxDefaults, o);
    e.look = merge(e.look || {}, {});
    e.look.size = e.look.size || e.size;
    var base = slug(e.brand + ' ' + e.name + ' ' + e.ref + ' ' + (e.dial || ''));
    var id = base, n = 2;
    while (used[id]) id = base + '-' + (n++);
    used[id] = 1;
    e.id = id;
    if (!e.condition) e.condition = e.status === 'current' ? 'Unworn' : (e.status === 'vintage' ? 'Vintage' : 'Pre-owned');
    CATALOG.push(e);
    return e;
  }

  /* ---------------- illustration presets ---------------- */
  // two-tone: steel case and bracelet edges, gold bezel/crown/centre links
  function rolesor(g) {
    return { metal: 'steel', bezelMetal: g, crownMetal: g, markers: { metal: g }, hands: { metal: g }, bracelet: { metal: 'steel', center: g } };
  }
  // solid precious metal (or any single material)
  function gold(g) {
    var tone = (g === 'white' || g === 'platinum' || g === 'titanium' || g === 'steel') ? 'white' : (g === 'ceramic' || g === 'carbon' || g === 'black' ? 'white' : g);
    return { metal: g, bezelMetal: g, crownMetal: g, markers: { metal: tone }, hands: { metal: tone }, bracelet: { metal: g, center: g } };
  }

  // dial colours shared by every brand file
  var C = {
    black: '#0c0c0d', blue: '#1d3f8f', brightBlue: '#2766c0', green: '#0f5a3a', olive: '#5e6b3c', mint: '#9cc8b8',
    slate: '#5d6269', champagne: '#cdb07a', silver: '#d6d7d8', white: '#f3f2ee', chocolate: '#4a2a1c', sundust: '#e0b39c',
    ice: '#cfe4ee', pink: '#e8b3bf', coral: '#d4473c', yellow: '#efc63a', turquoise: '#2ab3b3', aubergine: '#4c2a47',
    azzurro: '#5b8fd8', lavender: '#b6a5d9', pistachio: '#c5d8a3', beige: '#e2d2b4', grey: '#7a7e84', dblue: '#1c55aa',
    navy: '#1b2b55', smoke: '#5b5650', tobacco: '#5a3a22', brown: '#5a3424'
  };
  var GEMS = ['#c4142f', '#e0472b', '#ef8a24', '#f2c12e', '#8fc33e', '#2f9a52', '#1f8fb0', '#2552b8', '#5a35b0', '#a23aa6', '#d23a7c'];

  global.CatalogBuilder = {
    brand: brand, useBrand: useBrand, collection: collection, set: set, w: w,
    merge: merge, L: L, slug: slug, rolesor: rolesor, gold: gold, C: C, GEMS: GEMS,
    _data: { BRANDS: BRANDS, COLLECTIONS: COLLECTIONS, CATALOG: CATALOG }
  };
})(window);

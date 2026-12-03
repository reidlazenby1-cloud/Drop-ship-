/*
 * Builds window.Catalog from everything the brand files registered.
 * Load this after core.js and all brand files.
 */
(function (global) {
  'use strict';
  var D = global.CatalogBuilder._data;
  var BRANDS = D.BRANDS, COLLECTIONS = D.COLLECTIONS, CATALOG = D.CATALOG;

  // display order of the houses
  var ORDER = ['rolex', 'audemars-piguet', 'richard-mille', 'omega', 'panerai', 'tag-heuer'];
  function rank(s) { var i = ORDER.indexOf(s); return i < 0 ? 99 : i; }
  BRANDS.sort(function (a, b) { return rank(a.slug) - rank(b.slug); });
  var collIndex = {};
  COLLECTIONS.forEach(function (c, i) { collIndex[c.slug] = i; });
  COLLECTIONS.sort(function (a, b) { return rank(a.brand) - rank(b.brand) || collIndex[a.slug] - collIndex[b.slug]; });

  var brandBy = {}, collBy = {};
  BRANDS.forEach(function (b) { brandBy[b.slug] = b; });
  COLLECTIONS.forEach(function (c) { collBy[c.slug] = c; });

  // broad material families used by the shop filter
  var FAMILY = {
    'steel': 'steel', 'rolesor-white': 'steel', 'rolesor-yellow': 'two-tone', 'rolesor-everose': 'two-tone', 'two-tone': 'two-tone',
    'yellow': 'yellow', 'everose': 'rose', 'rose': 'rose', 'white': 'white', 'platinum': 'platinum',
    'titanium': 'titanium', 'ceramic': 'ceramic', 'carbon': 'carbon', 'bronze': 'bronze'
  };
  var MATERIAL_LABELS = {
    'steel': 'Stainless steel', 'two-tone': 'Steel and gold', 'yellow': 'Yellow gold', 'rose': 'Rose gold',
    'white': 'White gold', 'platinum': 'Platinum', 'titanium': 'Titanium', 'ceramic': 'Ceramic',
    'carbon': 'Carbon composite', 'bronze': 'Bronze'
  };
  var STYLE_LABELS = {
    'diver': 'Divers’ watches', 'chronograph': 'Chronographs', 'gmt': 'GMT and travel', 'dress': 'Dress and classic',
    'sport': 'Sport and everyday', 'complication': 'High complications'
  };
  var SIZE_BUCKETS = [
    ['xs', 'Up to 34 mm', 0, 34.99], ['s', '35 to 38 mm', 35, 38.99], ['m', '39 to 40 mm', 39, 40.99],
    ['l', '41 to 42 mm', 41, 42.99], ['xl', '43 to 44 mm', 43, 44.99], ['xxl', '45 mm and up', 45, 999]
  ];
  function sizeBucket(mm) {
    for (var i = 0; i < SIZE_BUCKETS.length; i++) if (mm >= SIZE_BUCKETS[i][2] && mm <= SIZE_BUCKETS[i][3]) return SIZE_BUCKETS[i][0];
    return 'm';
  }

  var byId = {};
  CATALOG.forEach(function (e) {
    var c = collBy[e.collection] || {}, b = brandBy[e.brand] || {};
    e.family = e.family || FAMILY[e.metalKey] || 'steel';
    e.style = e.style || c.style || 'sport';
    e.sizeKey = sizeBucket(e.size);
    e.brandName = b.name || e.brand;
    e.collectionName = c.name || e.collection;
    // drop a nickname that the model name already spells out ("RM 011 Felipe Massa" + "Felipe Massa")
    if (e.nickname && e.name.toLowerCase().indexOf(e.nickname.split(' \u00b7 ')[0].toLowerCase()) > -1) e.nickname = '';
    // temporary flat prices per brand (SITE.priceOverride); the catalogue price is kept in listPrice
    var flat = (global.SITE && global.SITE.priceOverride || {})[e.brand];
    if (flat != null) { e.listPrice = e.price; e.price = flat; }
    byId[e.id] = e;
  });

  var DIAL_LABELS = {
    black: 'Black', blue: 'Blue', green: 'Green', white: 'White', silver: 'Silver', grey: 'Grey / Slate', champagne: 'Champagne / Gold',
    brown: 'Brown / Chocolate', pink: 'Pink / Sundust', red: 'Red', yellow: 'Yellow', turquoise: 'Turquoise', purple: 'Purple',
    ice: 'Ice blue', beige: 'Beige / Cream', multi: 'Multicolour', skeleton: 'Skeleton'
  };
  var DIAL_SWATCH = {
    black: '#111', blue: '#1d3f8f', green: '#1f6b3d', white: '#f3f2ee', silver: '#cfd1d4', grey: '#5d6269', champagne: '#cdb07a',
    brown: '#4a2a1c', pink: '#e8b3bf', red: '#d4473c', yellow: '#efc63a', turquoise: '#2ab3b3', purple: '#6b4a8a', ice: '#cfe4ee',
    beige: '#e2d2b4', multi: 'conic-gradient(#f5d547,#ef8ab5,#d83a3f,#3fae7b,#2d6fd2,#f5d547)',
    skeleton: 'repeating-linear-gradient(135deg,#3a3c40 0 3px,#8d9096 3px 5px,#3a3c40 5px 8px)'
  };

  function find(ref, dialStart, brand) {
    ref = String(ref).toLowerCase();
    var d = dialStart ? String(dialStart).toLowerCase() : null;
    for (var i = 0; i < CATALOG.length; i++) {
      var e = CATALOG[i];
      if (brand && e.brand !== brand) continue;
      if (e.ref.toLowerCase() !== ref) continue;
      if (d && e.dial.toLowerCase().indexOf(d) !== 0) continue;
      return e;
    }
    return null;
  }

  global.Catalog = {
    all: CATALOG,
    byId: byId,
    brands: BRANDS,
    brand: function (s) { return brandBy[s]; },
    collections: COLLECTIONS,
    collection: function (s) { return collBy[s]; },
    collectionsOf: function (brand) { return COLLECTIONS.filter(function (c) { return c.brand === brand; }); },
    inBrand: function (brand) { return CATALOG.filter(function (e) { return e.brand === brand; }); },
    inCollection: function (slug) { return CATALOG.filter(function (e) { return e.collection === slug; }); },
    find: find,
    materialLabels: MATERIAL_LABELS,
    styleLabels: STYLE_LABELS,
    sizeBuckets: SIZE_BUCKETS,
    dialLabels: DIAL_LABELS,
    dialSwatch: DIAL_SWATCH
  };
})(window);

(function () {
  'use strict';
  var A = window.App, C = window.Catalog, K = window.Content, esc = A.esc, cnt = K.count;
  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>';
  // the reference drawn for each collection (falls back to its first current watch)
  var hero = { 'submariner': '126610LN', 'cosmograph-daytona': '126500LN', 'gmt-master-ii': '126710BLRO', 'datejust': '126334', 'day-date': '228238', 'oyster-perpetual': '124300', 'sky-dweller': '336934', 'yacht-master': '126622', 'explorer-ii': '226570', 'milgauss': '116400GV', 'deepsea': '136660', 'land-dweller': '127334', '1908': '52506', 'royal-oak': '15510ST', 'royal-oak-offshore': '26238ST.OO.2000ST.01', 'speedmaster': '310.30.42.50.01.001', 'luminor': 'PAM01312', 'submersible': 'PAM00968', 'monaco': 'CAW211P.FC6356', 'carrera': 'CBS2212.FC6535', 'rm-sport': 'RM 67-01', 'rm-chronograph': 'RM 011' };
  function pick(c) {
    var list = C.inCollection(c.slug);
    return (hero[c.slug] && C.find(hero[c.slug])) || list.filter(function (x) { return x.status === 'current'; })[0] || list[0];
  }
  function watches(n) { return n + ' watch' + (n === 1 ? '' : 'es'); }
  function cols(n) { return n <= 4 ? n : n >= 10 && n % 5 === 0 ? 5 : n % 3 === 0 ? 3 : 4; }

  var total = C.brands.length;
  K.facts(A.$('#coll-facts'), [['Houses', total], ['Collections', C.collections.length], ['Watches', C.all.length]]);

  A.$('#house-index').innerHTML = C.brands.map(function (b, i) {
    return '<li><a href="#' + b.slug + '"><span>' + cnt(i + 1) + '</span>' + esc(b.name) + '<small>' + A.countBrand(b.slug) + '</small></a></li>';
  }).join('');

  function tile(c, i) {
    var w = pick(c), n = A.countIn(c.slug);
    return '<a class="cx-coll reveal" style="--d:' + (i % 4) * 0.06 + 's" href="' + A.shopUrl({ collection: c.slug }) + '">' +
      '<span class="cx-coll-top"><span>' + cnt(i + 1) + '</span><span>' + watches(n) + '</span></span>' +
      '<span class="cx-coll-media">' + (w ? A.placeholder(w) : '') + '</span>' +
      '<span class="cx-coll-name">' + esc(c.name) + '</span>' +
      '<span class="cx-coll-tag">' + esc(c.tag || '') + '</span>' +
      '<span class="cx-coll-foot"><span>Since ' + esc(c.since) + '</span>' + arrow + '</span>' +
    '</a>';
  }

  A.$('#brand-sections').innerHTML = C.brands.map(function (b, i) {
    var colls = C.collectionsOf(b.slug);
    return '<section class="cx-house" id="' + b.slug + '" aria-labelledby="h-' + b.slug + '"><div class="wrap">' +
      '<div class="cx-house-meta"><span class="idx">No. ' + cnt(i + 1) + ' / ' + cnt(total) + '</span>' +
        '<span>' + esc(b.origin) + '</span><span>Since ' + esc(b.since) + '</span>' +
        '<span>' + colls.length + ' collection' + (colls.length === 1 ? '' : 's') + '</span><span>' + watches(A.countBrand(b.slug)) + '</span></div>' +
      '<h2 class="display cx-house-name lines reveal" id="h-' + b.slug + '"><span class="ln"><span>' + esc(b.name) + '</span></span></h2>' +
      '<div class="cx-house-intro">' +
        (b.tagline ? '<p class="cx-house-tag reveal">' + esc(b.tagline) + '</p>' : '') +
        '<div class="cx-house-blurb reveal"><p class="cx-body">' + esc(b.blurb) + '</p>' +
        '<a class="link-arrow" href="' + A.shopUrl({ brand: b.slug }) + '">Shop all ' + esc(b.name) + ' ' + arrow + '</a></div>' +
      '</div>' +
      '<div class="cx-colls" style="--cols:' + cols(colls.length) + '">' + colls.map(tile).join('') + '</div>' +
    '</div></section>';
  }).join('');

  // floating jump navigation, shown between the hero and the closing section
  var jump = A.$('#brand-jump');
  jump.innerHTML = '<span class="label">Houses</span>' + C.brands.map(function (b) {
    return '<a href="#' + b.slug + '">' + esc(b.name) + '</a>';
  }).join('');
  var heroEl = A.$('#coll-hero'), cta = A.$('.cx-cta');
  if ('IntersectionObserver' in window) {
    var vis = { hero: true, cta: false };
    var ob = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target === heroEl ? 'hero' : 'cta'] = e.isIntersecting; });
      jump.classList.toggle('is-on', !vis.hero && !vis.cta);
    }, { rootMargin: '0px 0px -25% 0px' });
    ob.observe(heroEl); ob.observe(cta);
  } else jump.classList.add('is-on');
  K.spy(jump, A.$$('.cx-house'), function (id) {
    var a = jump.querySelector('a[href="#' + id + '"]');
    if (a && jump.scrollWidth > jump.clientWidth) jump.scrollTo({ left: a.offsetLeft - 60, behavior: K.reduce ? 'auto' : 'smooth' });
  });

  A.hydrate(document);
  A.reveal(document);
  K.scrollToHash();
})();

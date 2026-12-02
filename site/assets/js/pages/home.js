(function () {
  'use strict';
  var A = window.App, C = window.Catalog, esc = A.esc;
  function find(ref, dial) { return C.find(ref, dial); }
  function firstOf(brand) { return C.all.filter(function (w) { return w.brand === brand; })[0]; }

  /* ---------------- hero ---------------- */
  var slides = [
    find('126500LN', 'White'), find('16202ST'), find('310.30.42.50.01.001'), find('RM 011'),
    find('PAM01312'), find('CAW211P.FC6356'), find('126710BLRO')
  ].filter(Boolean);
  var art = A.$('#hero-art'), cap = A.$('#hero-caption'), dots = A.$('#hero-dots');
  function heroArt(w) {
    var ph = A.photosOf(w)[0];
    if (ph) return '<figure class="hero-photo">' + A.photoImg(w, ph, { full: true, eager: true }) + '</figure>';
    return A.art(w, { title: true });
  }
  art.innerHTML = slides.map(function (w, i) {
    return '<a class="slide' + (i === 0 ? ' on' : '') + '" href="' + A.watchUrl(w) + '" aria-label="' + esc(A.label(w)) + '"' + (i ? ' tabindex="-1"' : '') + '>' + heroArt(w) + '</a>';
  }).join('');
  dots.innerHTML = slides.map(function (w, i) { return '<button class="' + (i === 0 ? 'on' : '') + '" aria-label="Show ' + esc(A.label(w)) + '"></button>'; }).join('');
  var cur = 0, timer;
  function show(i) {
    cur = (i + slides.length) % slides.length;
    A.$$('.slide', art).forEach(function (s, j) { s.classList.toggle('on', j === cur); s.tabIndex = j === cur ? 0 : -1; });
    A.$$('button', dots).forEach(function (d, j) { d.classList.toggle('on', j === cur); });
    var w = slides[cur];
    cap.innerHTML = esc(A.brandOf(w).name) + ' · ' + esc(A.collOf(w).name) + ' · Ref. ' + esc(w.ref) + '<strong>' + esc(A.fullName(w)) + ' — ' + A.price(w.price) + '</strong>';
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { show(cur + 1); }, 5200); }
  A.$$('button', dots).forEach(function (d, i) { d.addEventListener('click', function () { show(i); auto(); }); });
  show(0);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) auto();

  A.$('#stat-total').textContent = C.all.length;
  A.$('#stat-coll').textContent = C.collections.length;

  /* ---------------- brands ---------------- */
  var brandArt = {
    'rolex': find('126610LN'), 'audemars-piguet': find('15510ST', 'Blue'), 'richard-mille': find('RM 011'),
    'omega': find('310.30.42.50.01.001'), 'panerai': find('PAM01312'), 'tag-heuer': find('CAW211P.FC6356')
  };
  A.$('#brand-grid').innerHTML = C.brands.map(function (b) {
    var w = brandArt[b.slug] || firstOf(b.slug);
    return '<a class="brand-tile reveal" href="' + A.shopUrl({ brand: b.slug }) + '">' +
      '<div><div class="bname">' + esc(b.name) + '</div><div class="bmeta">' + A.countBrand(b.slug) + ' watches · since ' + b.since + ' · ' + esc(b.origin) + '</div>' +
      '<div class="btag">' + esc(b.tagline) + '</div></div>' +
      '<div class="art">' + A.placeholder(w, 'dial') + '</div></a>';
  }).join('');

  /* ---------------- new releases ---------------- */
  var fresh = C.all.filter(function (w) { return w.tags && w.tags.indexOf('new') > -1; })
    .sort(function (a, b) { return b.year - a.year || (b.price || 1e9) - (a.price || 1e9); });
  A.$('#rail-new').innerHTML = fresh.map(A.card).join('');

  /* ---------------- collections ---------------- */
  var tiles = [['submariner', '126610LV'], ['royal-oak', '16202ST'], ['cosmograph-daytona', '126508'], ['speedmaster', '310.30.42.50.01.001'],
    ['gmt-master-ii', '126710BLNR'], ['luminor', 'PAM01313'], ['monaco', 'CAW211P.FC6356'], ['datejust', '126334']];
  A.$('#coll-grid').innerHTML = tiles.map(function (t) {
    var c = C.collection(t[0]), w = find(t[1]) || C.inCollection(t[0])[0];
    return '<a class="coll-tile reveal" href="' + A.shopUrl({ collection: c.slug }) + '">' +
      '<span class="eyebrow muted cat">' + esc(C.brand(c.brand).name) + '</span>' +
      '<div class="art">' + A.placeholder(w, 'dial') + '</div>' +
      '<div class="name">' + esc(c.name) + '</div>' +
      '<div class="meta"><span>' + A.countIn(c.slug) + ' watches · since ' + c.since + '</span><span class="go">Shop</span></div></a>';
  }).join('');

  /* ---------------- editorial splits ---------------- */
  A.$('#icons-art').innerHTML = A.placeholder(find('126610LN'));
  A.$('#ro-art').innerHTML = A.placeholder(find('16202ST'));

  /* ---------------- most wanted ---------------- */
  var order = ['rolex', 'audemars-piguet', 'omega', 'richard-mille', 'panerai', 'tag-heuer'];
  var best = C.all.filter(function (w) { return w.tags && w.tags.indexOf('bestseller') > -1; });
  // interleave brands so the grid shows the range of houses
  var byBrand = {}, picked = [];
  best.forEach(function (w) { (byBrand[w.brand] = byBrand[w.brand] || []).push(w); });
  for (var round = 0; picked.length < 8 && round < 6; round++) {
    order.forEach(function (b) { if (picked.length < 8 && byBrand[b] && byBrand[b][round]) picked.push(byBrand[b][round]); });
  }
  A.$('#grid-best').innerHTML = picked.map(A.card).join('');

  /* ---------------- vintage ---------------- */
  var vint = C.all.filter(function (w) { return w.status === 'vintage'; })
    .sort(function (a, b) { return (b.price || 1e7) - (a.price || 1e7); });
  A.$('#rail-vintage').innerHTML = vint.map(A.card).join('');

  A.hydrate(document);
  A.reveal(document);
  A.rails(document);
})();

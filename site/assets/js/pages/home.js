(function () {
  'use strict';
  var A = window.App, C = window.Catalog, esc = A.esc;
  var by = function (id) { return C.byId[id]; };
  function pick(ids) { return ids.map(by).filter(Boolean); }

  /* hero slides */
  var slides = pick([
    'cosmograph-daytona-126500ln-white-black-counters',
    'gmt-master-ii-126710blro-black',
    'land-dweller-40-127334-white-honeycomb-motif',
    'submariner-date-126610ln-black'
  ]);
  var art = A.$('#hero-art'), cap = A.$('#hero-caption'), dots = A.$('#hero-dots');
  art.innerHTML = slides.map(function (w, i) {
    return '<a class="slide' + (i === 0 ? ' on' : '') + '" href="' + A.watchUrl(w) + '" aria-label="' + esc(A.fullName(w)) + '"' + (i ? ' tabindex="-1"' : '') + '>' + A.art(w, { title: true }) + '</a>';
  }).join('');
  dots.innerHTML = slides.map(function (w, i) { return '<button class="' + (i === 0 ? 'on' : '') + '" aria-label="Show ' + esc(w.name) + '"></button>'; }).join('');
  var cur = 0, timer;
  function show(i) {
    cur = (i + slides.length) % slides.length;
    A.$$('.slide', art).forEach(function (s, j) { s.classList.toggle('on', j === cur); s.tabIndex = j === cur ? 0 : -1; });
    A.$$('button', dots).forEach(function (d, j) { d.classList.toggle('on', j === cur); });
    var w = slides[cur];
    cap.innerHTML = A.esc(A.collOf(w).name) + ' · Ref. ' + esc(w.ref) + '<strong>' + esc(w.name) + (w.nickname ? ' “' + esc(w.nickname) + '”' : '') + ' — ' + A.price(w.price) + '</strong>';
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { show(cur + 1); }, 5200); }
  A.$$('button', dots).forEach(function (d, i) { d.addEventListener('click', function () { show(i); auto(); }); });
  show(0);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) auto();

  /* stats */
  A.$('#stat-total').textContent = C.all.length;
  A.$('#stat-coll').textContent = C.collections.length;

  /* new releases rail */
  var fresh = C.all.filter(function (w) { return w.tags && w.tags.indexOf('new') > -1; })
    .sort(function (a, b) { return b.year - a.year || (b.price || 1e9) - (a.price || 1e9); });
  A.$('#rail-new').innerHTML = fresh.map(A.card).join('');

  /* collection tiles */
  var tiles = [
    ['submariner', 'submariner-date-126610lv-black'],
    ['cosmograph-daytona', 'cosmograph-daytona-126508-bright-green'],
    ['gmt-master-ii', 'gmt-master-ii-126710blnr-black'],
    ['datejust', 'datejust-41-126334-bright-blue'],
    ['day-date', 'day-date-40-228238-champagne'],
    ['oyster-perpetual', 'oyster-perpetual-41-124300-turquoise-blue'],
    ['land-dweller', 'land-dweller-40-127336-ice-blue-honeycomb-motif'],
    ['explorer', 'explorer-40-224270-black']
  ];
  A.$('#coll-grid').innerHTML = tiles.map(function (t) {
    var c = C.collection(t[0]), w = by(t[1]) || C.all.filter(function (x) { return x.collection === t[0]; })[0];
    return '<a class="coll-tile reveal" href="' + A.shopUrl({ collection: c.slug }) + '">' +
      '<span class="eyebrow muted cat">' + esc(c.cat) + '</span>' +
      '<div class="art">' + A.placeholder(w, 'dial') + '</div>' +
      '<div class="name">' + esc(c.name) + '</div>' +
      '<div class="meta"><span>' + A.countIn(c.slug) + ' watches · since ' + c.since + '</span><span class="go">Shop</span></div></a>';
  }).join('');

  /* icons split */
  A.$('#icons-art').innerHTML = A.placeholder(by('submariner-date-126610ln-black'));

  /* most wanted */
  var best = C.all.filter(function (w) { return w.tags && w.tags.indexOf('bestseller') > -1; }).slice(0, 8);
  A.$('#grid-best').innerHTML = best.map(A.card).join('');

  /* vintage rail */
  var vint = C.all.filter(function (w) { return w.status === 'vintage'; })
    .sort(function (a, b) { return (b.price || 1e7) - (a.price || 1e7); });
  A.$('#rail-vintage').innerHTML = vint.map(A.card).join('');

  /* day-date split */
  A.$('#dd-art').innerHTML = A.placeholder(by('day-date-40-228238-green'));

  A.hydrate(document);
  A.reveal(document);
})();

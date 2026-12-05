(function () {
  'use strict';
  var A = window.App, C = window.Catalog, esc = A.esc, P = window.PHOTOS || {}, byFile = {}, order = [];
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };

  // one entry per photograph file, with every listing that uses it
  Object.keys(P).forEach(function (id) {
    P[id].forEach(function (ph) {
      if (ph.supplier) return;
      var k = ph.source || ph.src;
      if (!byFile[k]) { byFile[k] = { ph: ph, used: [] }; order.push(k); }
      if (C.byId[id]) byFile[k].used.push(C.byId[id]);
    });
  });
  // "Photo: author, licence, via Flickr (background removed)"; sourceName falls back to Wikimedia Commons
  function creditLine(ph) {
    var lic = ph.license ? (ph.licenseUrl ? '<a href="' + esc(ph.licenseUrl) + '" target="_blank" rel="noopener license">' + esc(ph.license) + '</a>' : esc(ph.license)) : '';
    var name = ph.sourceName || 'Wikimedia Commons';
    var via = ph.source ? '<a href="' + esc(ph.source) + '" target="_blank" rel="noopener">' + esc(name) + '</a>' : esc(name);
    return '<span class="cx-credit-by">' + esc(ph.credit || 'Unknown author') + '</span>' +
      '<span class="cx-credit-meta">' + (lic ? '<span><i>Licence</i>' + lic + '</span>' : '') + '<span><i>Source</i>' + via + '</span>' +
      (ph.modified ? '<span><i>Changes</i>' + esc(ph.modified) + '</span>' : '') + '</span>';
  }
  var licences = {};
  order.forEach(function (k) { if (byFile[k].ph.license) licences[byFile[k].ph.license] = 1; });

  A.$('#credit-tally').innerHTML = '<div><dt>Photographs</dt><dd>' + pad(order.length) + '</dd></div>' +
    '<div><dt>Licences</dt><dd>' + pad(Object.keys(licences).length) + '</dd></div>';
  A.$('#credit-count').textContent = order.length ? order.length + ' licensed photograph' + (order.length === 1 ? '' : 's') + ' in use' : '';
  A.$('#credit-count').hidden = !order.length;
  A.$('#credit-empty').hidden = order.length > 0;

  A.$('#credit-grid').innerHTML = order.map(function (k, i) {
    var it = byFile[k], ph = it.ph;
    return '<figure class="cx-credit reveal" style="--d:' + (i % 4) * 0.05 + 's">' +
      '<div class="cx-credit-media"><img src="' + esc(ph.thumb || ph.src) + '" alt="" loading="lazy" decoding="async"></div>' +
      '<figcaption><span class="cx-credit-n">No. ' + pad(i + 1) + '</span>' +
        '<h3>' + esc((ph.title || '').replace(/^File:/, '').replace(/\.(jpe?g|png|webp)$/i, '')) + '</h3>' +
        '<p class="cx-credit-line">' + creditLine(ph) + '</p>' +
        '<p class="cx-credit-used"><span>Used for</span> ' + it.used.slice(0, 4).map(function (w) { return '<a href="' + A.watchUrl(w) + '">' + esc(A.brandOf(w).name + ' ' + w.ref) + '</a>'; }).join(', ') + (it.used.length > 4 ? ' and ' + (it.used.length - 4) + ' more' : '') + '</p>' +
      '</figcaption></figure>';
  }).join('');

  // with no photographs yet: one illustration plate per house
  if (!order.length) {
    A.$('#credit-plates').innerHTML = C.brands.map(function (b, i) {
      var list = C.inBrand(b.slug), w = list.filter(function (x) { return x.status === 'current'; })[0] || list[0];
      return '<li class="reveal" style="--d:' + i * 0.05 + 's"><a href="' + A.watchUrl(w) + '"><span class="cx-plate-media">' + A.placeholder(w, 'dial') + '</span>' +
        '<span class="cx-plate-cap"><span>Pl. ' + pad(i + 1) + '</span>' + esc(b.name) + '</span><span class="cx-plate-ref">Ref. ' + esc(w.ref) + ' &middot; Illustration</span></a></li>';
    }).join('');
  }
  A.hydrate(document);
  A.reveal(document);
})();

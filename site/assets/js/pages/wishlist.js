(function () {
  'use strict';
  var A = window.App, C = window.Catalog, K = window.Content;
  var stopLive = null;
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };

  // a starting point when nothing is saved: four of the great icons
  var icons = ['126610LN', '15510ST', '310.30.42.50.01.001', 'CAW211P.FC6356'].map(function (r) { return C.find(r); }).filter(Boolean);

  function emptyArt(on) {
    var box = A.$('#wish-empty-art');
    if (!on) { if (stopLive) { stopLive(); stopLive = null; } return; }
    if (!box.firstChild) box.innerHTML = A.art(C.find('15510ST') || C.all[0], { view: 'dial', illustration: true });
    if (!stopLive && window.WatchRender && WatchRender.live) stopLive = WatchRender.live(box);
  }

  function draw() {
    var ids = A.wish(), n = ids.length, g = A.$('#wish-grid');
    var priced = ids.map(function (id) { return C.byId[id]; }).filter(function (w) { return w.price != null; });
    var sum = priced.reduce(function (s, w) { return s + w.price; }, 0);
    A.$('#wish-tally').innerHTML = '<div><dt>Saved</dt><dd>' + pad(n) + '</dd></div>' +
      '<div><dt>Combined value</dt><dd>' + (priced.length ? A.price(sum) + (priced.length < n ? '+' : '') : '&mdash;') + '</dd></div>';
    A.$('#wish-empty').hidden = n > 0;
    A.$('#wish-bar').hidden = n === 0;
    A.$('#wish-start').hidden = n > 0;
    A.$('#wish-all').hidden = ids.every(A.inBag);
    emptyArt(n === 0);
    g.innerHTML = ids.map(function (id) { return A.card(C.byId[id]); }).join('');
    if (!n && !A.$('#wish-suggest').firstChild) A.$('#wish-suggest').innerHTML = icons.map(function (w) { return A.card(w); }).join('');
    A.hydrate(document);
  }

  A.$('#wish-all').addEventListener('click', function () {
    A.wish().filter(function (id) { return !A.inBag(id); }).forEach(function (id) { A.addToBag(id); });
  });
  document.addEventListener('wish:change', draw);
  document.addEventListener('bag:change', function () { A.$('#wish-all').hidden = A.wish().every(A.inBag); });
  draw();
  A.reveal(document);
  if (K) K.scrollToHash();
})();

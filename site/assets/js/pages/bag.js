(function () {
  'use strict';
  var A = window.App, C = window.Catalog, SITE = window.SITE, K = window.Content, $ = A.$, esc = A.esc;
  var external = SITE.checkoutMode === 'external' && SITE.checkoutUrl;
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };
  var pieces = function (n) { return n + ' watch' + (n === 1 ? '' : 'es'); };
  var stopLive = null;

  // reassurance under the form, from the store settings
  $('#assure').innerHTML = [
    'Authenticated before dispatch',
    SITE.freeShippingNote,
    SITE.warrantyMonths + '-month warranty',
    SITE.returnDays + '-day returns on unworn watches'
  ].filter(Boolean).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  $('#bag-empty-text').textContent = 'Find your next watch among ' + C.all.length + ' references from ' + (['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][C.brands.length] || C.brands.length) + ' houses: current, discontinued and vintage.';

  function emptyArt(on) {
    var box = $('#bag-empty-art');
    if (!on) { if (stopLive) { stopLive(); stopLive = null; } return; }
    if (!box.firstChild) {
      var w = C.find('126610LN') || C.all[0];
      box.innerHTML = A.art(w, { view: 'dial', illustration: true });
    }
    if (!stopLive && window.WatchRender && WatchRender.live) stopLive = WatchRender.live(box);
  }

  function draw() {
    var ids = A.bag(), n = ids.length, t = A.bagTotals();
    var lines = $('#bag-lines');
    $('#bag-layout').classList.toggle('is-empty', n === 0);
    $('#bag-empty').hidden = n > 0;
    $('#checkout').hidden = n === 0;
    $('#bag-head').hidden = n === 0;
    $('#bag-next').hidden = n === 0 || !!external;
    emptyArt(n === 0);

    $('#bag-tally').innerHTML = '<div><dt>Pieces</dt><dd>' + pad(n) + '</dd></div>' +
      '<div><dt>Subtotal</dt><dd>' + (n ? A.fmt.format(t.sum) + (t.por ? '+' : '') : '&mdash;') + '</dd></div>';

    lines.innerHTML = ids.map(function (id, i) {
      var w = C.byId[id];
      return '<li class="cx-line">' +
        '<a class="cx-line-media" href="' + A.watchUrl(w) + '" tabindex="-1" aria-hidden="true">' + A.placeholder(w, 'dial') + '</a>' +
        '<div class="cx-line-body">' +
          '<span class="cx-line-kicker"><span>No. ' + pad(i + 1) + '</span>' + esc(A.brandOf(w).name) + ' &middot; ' + esc(A.collOf(w).name) + '</span>' +
          '<a class="cx-line-name" href="' + A.watchUrl(w) + '">' + esc(w.name) + (w.nickname ? ' <em>' + esc(w.nickname) + '</em>' : '') + '</a>' +
          '<span class="cx-line-spec">Ref. ' + esc(w.ref) + ' &middot; ' + esc(w.sizeLabel || w.size + ' mm') + ' &middot; ' + esc(w.material) + ' &middot; ' + esc(w.dial) + ' dial</span>' +
          '<span class="cx-line-cond">' + esc(w.condition) + '</span>' +
          '<button class="cx-line-rm" type="button" data-remove="' + esc(w.id) + '" aria-label="Remove ' + esc(A.label(w)) + ' from your bag">Remove</button>' +
        '</div>' +
        '<span class="cx-line-price' + (w.price == null ? ' por' : '') + '">' + A.price(w.price) + '</span>' +
      '</li>';
    }).join('');

    $('#sum-count').textContent = pieces(n);
    $('#sum').innerHTML = '<dl class="cx-totals">' +
      '<div><dt>Subtotal</dt><dd>' + A.fmt.format(t.sum) + '</dd></div>' +
      (t.por ? '<div><dt>Priced on request</dt><dd>' + t.por + '</dd></div>' : '') +
      '<div><dt>Insured shipping</dt><dd>Complimentary</dd></div>' +
      '<div><dt>Taxes &amp; duties</dt><dd>Confirmed with your order</dd></div>' +
      '<div class="grand"><dt>Total</dt><dd>' + A.fmt.format(t.sum) + (t.por ? '+' : '') + '</dd></div>' +
    '</dl>';
    A.hydrate(lines);
  }

  if (external) {
    $('#o-submit').textContent = 'Continue to secure checkout';
    $('#o-note').textContent = 'You will be redirected to our secure payment partner to complete your purchase.';
  }

  $('#order-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var ids = A.bag();
    if (!ids.length) return;
    if (external) { location.href = SITE.checkoutUrl; return; }
    var t = A.bagTotals();
    var items = ids.map(function (id, i) {
      var w = C.byId[id];
      return (i + 1) + '. ' + A.brandOf(w).name + ' ' + w.name + (w.nickname ? ' "' + w.nickname + '"' : '') + ', Ref. ' + w.ref + ', ' + w.dial + ', ' + (w.sizeLabel || w.size + ' mm') + ' ' + w.material + ' (' + w.condition + ') - ' + A.price(w.price);
    }).join('\n');
    var body = 'ORDER REQUEST\n\n' + items + '\n\nSubtotal: ' + A.fmt.format(t.sum) + (t.por ? ' + ' + t.por + ' priced on request' : '') +
      '\n\nName: ' + $('#o-first').value + ' ' + $('#o-last').value + '\nEmail: ' + $('#o-email').value + '\nPhone: ' + $('#o-phone').value +
      '\nShipping country: ' + $('#o-country').value + '\n\nNotes: ' + $('#o-notes').value;
    location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Order request: ' + ids.length + ' watch' + (ids.length === 1 ? '' : 'es')) + '&body=' + encodeURIComponent(body);
    A.toast('Your email app is opening with the order request ready to send.');
  });

  document.addEventListener('bag:change', draw);
  draw();
  if (K) A.reveal(document);
})();

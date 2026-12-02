(function () {
  'use strict';
  var A = window.App, C = window.Catalog, SITE = window.SITE, $ = A.$, esc = A.esc;

  function draw() {
    var ids = A.bag();
    var lines = $('#bag-lines');
    $('#bag-empty').hidden = ids.length > 0;
    $('#checkout').hidden = ids.length === 0;
    lines.innerHTML = ids.map(function (id) {
      var w = C.byId[id];
      return '<div class="line-item" style="grid-template-columns:150px 1fr;gap:26px;padding:26px 0">' +
        '<a class="thumb" href="' + A.watchUrl(w) + '">' + A.placeholder(w, 'dial') + '</a>' +
        '<div style="display:flex;flex-direction:column;justify-content:center">' +
          '<span class="eyebrow muted" style="font-size:10px"><strong style="color:var(--ink)">' + esc(A.brandOf(w).name) + '</strong> \u00b7 ' + esc(A.collOf(w).name) + '</span>' +
          '<div class="t" style="font-size:26px;margin-top:6px">' + esc(w.name) + (w.nickname ? ' <em style="color:var(--muted)">' + esc(w.nickname) + '</em>' : '') + '</div>' +
          '<div class="s">Ref. ' + esc(w.ref) + ' · ' + esc(w.sizeLabel || w.size + ' mm') + ' · ' + esc(w.material) + ' · ' + esc(w.dial) + '<br>' + esc(w.condition) + '</div>' +
          '<div class="row"><button class="rm" data-remove="' + esc(w.id) + '">Remove</button><span class="p" style="font-size:16px">' + A.price(w.price) + '</span></div>' +
        '</div></div>';
    }).join('');
    var t = A.bagTotals();
    $('#sum').innerHTML =
      '<div class="totals"><span>Subtotal (' + ids.length + ' watch' + (ids.length === 1 ? '' : 'es') + ')</span><span>' + A.fmt.format(t.sum) + '</span></div>' +
      (t.por ? '<div class="totals"><span>Priced on request</span><span>' + t.por + '</span></div>' : '') +
      '<div class="totals"><span>Insured shipping</span><span>Complimentary</span></div>' +
      '<div class="totals"><span>Taxes &amp; duties</span><span>Confirmed with your order</span></div>' +
      '<div class="totals grand"><span>Total</span><span>' + A.fmt.format(t.sum) + (t.por ? '+' : '') + '</span></div>';
    A.hydrate(lines);
  }

  if (SITE.checkoutMode === 'external' && SITE.checkoutUrl) {
    $('#o-submit').textContent = 'Continue to secure checkout';
    $('#o-note').textContent = 'You will be redirected to our secure payment partner to complete your purchase.';
  }

  $('#order-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var ids = A.bag();
    if (!ids.length) return;
    if (SITE.checkoutMode === 'external' && SITE.checkoutUrl) { location.href = SITE.checkoutUrl; return; }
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
})();

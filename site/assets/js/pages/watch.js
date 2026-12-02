(function () {
  'use strict';
  var A = window.App, C = window.Catalog, SITE = window.SITE, esc = A.esc, $ = A.$, $$ = A.$$;
  var id = new URLSearchParams(location.search).get('id');
  var w = C.byId[id];
  var root = $('#pdp-root');

  if (!w) {
    root.innerHTML = '<div class="wrap empty" style="padding:120px 20px"><h3>We couldn’t find that watch</h3><p class="lede" style="margin:0 auto 24px">It may have been sold or the link may be incomplete.</p><a class="btn" href="shop.html">Browse all watches</a></div>';
    return;
  }
  var c = A.collOf(w);
  document.title = A.fullName(w) + ' ' + w.ref + ', ' + w.dial + ' | ' + SITE.name;
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', w.name + ' reference ' + w.ref + ' with ' + w.dial.toLowerCase() + ' dial, ' + w.size + ' mm ' + w.material + '. ' + w.condition + '. ' + A.price(w.price) + '.');

  /* ---------------- copy ---------------- */
  function braceletPhrase(b) {
    if (/leather/i.test(b)) return b.charAt(0).toLowerCase() + b.slice(1) + ' strap';
    if (b.indexOf(', ') > -1) { var p = b.split(', '); return p[0] + ' bracelet in ' + p[1]; }
    return b + ' bracelet';
  }
  function bezelPhrase(b) {
    b = b.replace(/,\s*/g, ' ');
    return /^[A-Z][a-z]/.test(b) && !/^(Ring Command|Rolesium|Everose|Cerachrom)/.test(b) ? b.charAt(0).toLowerCase() + b.slice(1) : b;
  }
  function production() {
    if (w.status === 'current') return 'In production since ' + w.year;
    return 'Produced ' + w.year + '–' + (w.endYear || '');
  }
  var CONDITION = {
    'Unworn': 'Unworn, supplied as new with box and papers. Inspected and verified before dispatch.',
    'Pre-owned': 'Pre-owned in excellent condition. Inspected, timed and pressure-tested by an independent watchmaker before dispatch. Box and papers vary by example: ask the concierge for the details of the watch in stock.',
    'Vintage': 'Vintage. Condition, originality and service history are documented individually for each piece. High-resolution photographs and provenance details are available on request. Water resistance is not guaranteed on vintage watches.'
  };
  function describe() {
    var out = [];
    if (w.note) out.push(w.note);
    out.push('This ' + w.name + ' reference ' + w.ref + (w.nickname ? ', known to collectors as the “' + w.nickname + '”,' : '') + ' pairs a ' + w.dial.toLowerCase() + ' dial with a ' + bezelPhrase(w.bezel) + ' bezel, set on a ' + w.size + ' mm case in ' + w.material + ' and worn on the ' + braceletPhrase(w.bracelet) + '.');
    out.push('It is driven by the ' + w.movement.replace(/^Calibre/, 'calibre') + (w.power ? ', with a power reserve of approximately ' + w.power + ' hours' : '') + ', and is waterproof to ' + w.wr.toLocaleString('en-US') + ' metres' + (w.status === 'vintage' ? ' as originally specified' : '') + '.');
    out.push(c.blurb);
    return out.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  /* ---------------- layout ---------------- */
  var statusLabel = w.status === 'current' ? 'Current production' : (w.status === 'vintage' ? 'Vintage' : 'Discontinued');
  var canBuy = w.price != null;
  var specs = [
    ['Reference', w.ref], ['Collection', c.name], ['Model', w.name], ['Nickname', w.nickname], ['Case diameter', w.size + ' mm'],
    ['Case material', w.material], ['Bezel', w.bezel], ['Dial', w.dial], ['Bracelet / strap', w.bracelet], ['Movement', w.movement],
    ['Power reserve', w.power ? 'Approx. ' + w.power + ' hours' : (/quartz/i.test(w.movement) ? 'Quartz' : '—')], ['Water resistance', w.wr.toLocaleString('en-US') + ' m / ' + Math.round(w.wr * 3.28084).toLocaleString('en-US') + ' ft'],
    ['Production', production()], ['Availability', statusLabel], ['Condition', w.condition], ['Category', c.cat]
  ].filter(function (r) { return r[1]; });

  root.innerHTML =
    '<div class="wrap" style="padding-top:26px"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="shop.html">Watches</a><span aria-hidden="true">/</span><a href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(w.ref) + '</span></nav></div>' +
    '<div class="wrap pdp">' +
      '<div class="gallery">' +
        '<div class="thumbs" role="tablist" aria-label="Views">' +
          ['', 'dial', 'detail'].map(function (v, i) { return '<button role="tab" class="' + (i === 0 ? 'on' : '') + '" data-view="' + v + '" aria-selected="' + (i === 0) + '" aria-label="' + ['Full view', 'Dial', 'Detail'][i] + '">' + A.art(w, { view: v }) + '</button>'; }).join('') +
        '</div>' +
        '<div class="stage" id="stage" role="img" aria-label="' + esc(A.fullName(w)) + '"><div class="badges" style="position:absolute;top:16px;left:16px;display:flex;flex-direction:column;gap:6px;z-index:2">' + A.badges(w) + '</div><div class="render" id="stage-art">' + A.art(w) + '</div>' +
        '<span class="note">' + (w.image ? 'Photograph of the watch for sale' : 'Illustrative rendering · photographs of the actual watch on request') + '</span></div>' +
      '</div>' +
      '<div class="info">' +
        '<a class="eyebrow coll" href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a>' +
        '<h1>' + esc(w.name) + '</h1>' +
        (w.nickname ? '<div class="nick">“' + esc(w.nickname) + '”</div>' : '') +
        '<div class="refline"><span>Ref. <strong>' + esc(w.ref) + '</strong></span><span>' + w.size + ' mm</span><span>' + esc(w.material) + '</span><span>' + esc(w.dial) + ' dial</span><span>' + esc(production()) + '</span></div>' +
        '<div class="price"><span>' + (canBuy ? A.price(w.price) : 'Price on request') + '</span><small>' + esc(w.condition) + ' · ' + statusLabel + '<br>' + (canBuy ? 'Taxes calculated at checkout' : 'Sourced to order') + '</small></div>' +
        '<div class="actions">' +
          (canBuy ? '<button class="btn" id="add">' + (A.inBag(w.id) ? 'In your bag — view bag' : 'Add to bag') + '</button>' : '<button class="btn" data-enquire>Enquire to purchase</button>') +
          '<button class="wish' + (A.inWish(w.id) ? ' on' : '') + '" data-wish="' + esc(w.id) + '" aria-pressed="' + A.inWish(w.id) + '" aria-label="Save to wishlist">' + A.I.heart + '</button>' +
        '</div>' +
        '<div class="enquire"><button class="link-arrow" data-enquire style="font-size:11px">' + (canBuy ? 'Ask a question about this watch' : 'Request photographs and availability') + ' ' + A.I.arrow + '</button></div>' +
        '<div class="keyspecs"><div><span>Case</span><strong>' + w.size + ' mm</strong></div><div><span>Calibre</span><strong>' + esc(w.movement.replace(/^Calibre\s*/i, '').replace(/\s*\(.*\)$/, '')) + '</strong></div><div><span>Reserve</span><strong>' + (w.power ? w.power + ' h' : '—') + '</strong></div><div><span>Water</span><strong>' + w.wr.toLocaleString('en-US') + ' m</strong></div></div>' +
        '<div class="acc open"><button aria-expanded="true">Overview<i></i></button><div class="acc-body">' + describe() + '</div></div>' +
        '<div class="acc"><button aria-expanded="false">Specifications<i></i></button><div class="acc-body"><table class="spec-table">' + specs.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div></div>' +
        '<div class="acc"><button aria-expanded="false">Condition &amp; authenticity<i></i></button><div class="acc-body"><p>' + esc(CONDITION[w.condition] || '') + '</p><p>Every watch is checked against its reference and serial, and its movement is inspected before it ships. Our ' + SITE.warrantyMonths + '-month warranty covers the movement against mechanical defects.</p></div></div>' +
        '<div class="acc"><button aria-expanded="false">Delivery &amp; returns<i></i></button><div class="acc-body"><p>Complimentary fully insured shipping in discreet packaging, signature required. Orders are dispatched once payment has cleared and the watch has passed its final inspection.</p><p>Unworn watches may be returned within ' + SITE.returnDays + ' days of delivery in their original condition, with all tags and packaging intact.</p></div></div>' +
        '<div class="perks" style="margin-top:8px">' +
          '<div>' + A.I.shield + '<span><strong>Authenticity guaranteed</strong>Verified before dispatch</span></div>' +
          '<div>' + A.I.cert + '<span><strong>' + SITE.warrantyMonths + '-month warranty</strong>Movement coverage</span></div>' +
          '<div>' + A.I.truck + '<span><strong>Insured shipping</strong>Complimentary, tracked</span></div>' +
          '<div>' + A.I.chat + '<span><strong>Personal concierge</strong>' + esc(SITE.phone) + '</span></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  /* related */
  var same = C.all.filter(function (x) { return x.collection === w.collection && x.id !== w.id; })
    .sort(function (a, b) { return (a.status === w.status ? 0 : 1) - (b.status === w.status ? 0 : 1) || Math.abs((a.price || 0) - (w.price || 0)) - Math.abs((b.price || 0) - (w.price || 0)); })
    .slice(0, 8);
  var similar = C.all.filter(function (x) { return x.collection !== w.collection && x.metalKey === w.metalKey && x.status === w.status; })
    .sort(function (a, b) { return Math.abs((a.price || 2e5) - (w.price || 2e5)) - Math.abs((b.price || 2e5) - (w.price || 2e5)); })
    .slice(0, 8);
  var rel = '';
  if (same.length) rel += section('rel-same', 'More from the collection', 'The ' + c.name, same, A.shopUrl({ collection: c.slug }));
  if (similar.length) rel += section('rel-sim', 'You may also like', 'In ' + C.materialLabels[w.metalKey], similar, A.shopUrl({ metal: w.metalKey }));
  var recent = loadRecent().filter(function (x) { return x !== w.id && C.byId[x]; }).map(function (x) { return C.byId[x]; });
  if (recent.length) rel += section('rel-recent', 'Recently viewed', 'Pick up where you left off', recent.slice(0, 8), null);
  $('#related').innerHTML = rel;
  saveRecent(w.id);

  function section(idr, eyebrow, title, items, href) {
    return '<section class="section tight" style="border-top:1px solid var(--line)"><div class="wrap"><div class="section-head"><div><span class="eyebrow">' + esc(eyebrow) + '</span><h2 class="display h3" style="margin-top:10px">' + esc(title) + '</h2></div>' +
      '<div style="display:flex;gap:22px;align-items:center">' + (href ? '<a class="link-arrow" href="' + href + '">View all ' + A.I.arrow + '</a>' : '') +
      '<div class="rail-nav" data-rail="' + idr + '"><button data-dir="prev" aria-label="Previous">' + A.I.left + '</button><button data-dir="next" aria-label="Next">' + A.I.right + '</button></div></div></div>' +
      '<div class="rail" id="' + idr + '">' + items.map(A.card).join('') + '</div></div></section>';
  }
  function loadRecent() { try { return JSON.parse(localStorage.getItem('mrd.recent')) || []; } catch (e) { return []; } }
  function saveRecent(x) {
    try {
      var r = loadRecent().filter(function (y) { return y !== x; });
      r.unshift(x); localStorage.setItem('mrd.recent', JSON.stringify(r.slice(0, 12)));
    } catch (e) { /* ignore */ }
  }

  /* ---------------- interactions ---------------- */
  $$('.thumbs button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.thumbs button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $('#stage').classList.remove('zoom');
      $('#stage-art').innerHTML = A.art(w, { view: b.dataset.view });
    });
  });
  $('#stage').addEventListener('click', function (e) {
    var s = this, r = s.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
    $('#stage-art').style.transformOrigin = x + '% ' + y + '%';
    s.classList.toggle('zoom');
  });
  $$('.acc > button').forEach(function (b) {
    b.addEventListener('click', function () { var a = b.parentNode; a.classList.toggle('open'); b.setAttribute('aria-expanded', a.classList.contains('open')); });
  });
  var add = $('#add');
  if (add) add.addEventListener('click', function () {
    if (A.inBag(w.id)) { A.openDrawer('bag'); return; }
    A.addToBag(w.id); add.textContent = 'In your bag — view bag';
  });

  /* enquiry modal */
  var modal = $('#enquiry');
  $('#enq-watch').textContent = A.fullName(w) + ' · Ref. ' + w.ref + ' · ' + w.dial;
  $('#enq-msg').value = 'I’m interested in the ' + w.name + ' ' + w.ref + ' (' + w.dial + '). Please send availability' + (w.status !== 'current' ? ', photographs and condition details' : '') + '.';
  $$('[data-enquire]').forEach(function (b) {
    b.addEventListener('click', function () { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked'); setTimeout(function () { $('#enq-name').focus(); }, 40); });
  });
  $('#enq-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = 'Name: ' + $('#enq-name').value + '\nEmail: ' + $('#enq-email').value + '\nPhone: ' + $('#enq-phone').value + '\n\nWatch: ' + A.fullName(w) + ', Ref. ' + w.ref + ', ' + w.dial + '\nListed price: ' + A.price(w.price) + '\nLink: ' + location.href + '\n\n' + $('#enq-msg').value;
    location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Enquiry: ' + w.name + ' ' + w.ref) + '&body=' + encodeURIComponent(body);
    A.closeAll();
    A.toast('Your email app is opening with the enquiry ready to send.');
  });

  /* structured data for search engines */
  var ld = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: 'Rolex ' + w.name + ' ' + w.ref + ' ' + w.dial,
    sku: w.ref, mpn: w.ref, brand: { '@type': 'Brand', name: 'Rolex' },
    description: (w.note || '') + ' ' + c.blurb,
    itemCondition: w.condition === 'Unworn' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition'
  };
  if (w.price != null) ld.offers = { '@type': 'Offer', priceCurrency: SITE.currency, price: w.price, availability: 'https://schema.org/InStock', url: location.href };
  var s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s);

  A.hydrate(document);
  A.rails(document);
})();

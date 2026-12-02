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
  var c = A.collOf(w), b = A.brandOf(w);
  document.title = b.name + ' ' + A.fullName(w) + ' ' + w.ref + ', ' + w.dial + ' | ' + SITE.name;
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', b.name + ' ' + w.name + ' reference ' + w.ref + ' with ' + w.dial.toLowerCase() + ' dial, ' + (w.sizeLabel || w.size + ' mm') + ' ' + w.material + '. ' + w.condition + '. ' + A.price(w.price) + '.');

  /* ---------------- copy ---------------- */
  function braceletPhrase(br) {
    if (/strap/i.test(br)) return br.charAt(0).toLowerCase() + br.slice(1);
    if (/leather/i.test(br)) return br.charAt(0).toLowerCase() + br.slice(1) + ' strap';
    if (/bracelet/i.test(br)) return br.charAt(0).toLowerCase() + br.slice(1);
    if (br.indexOf(', ') > -1) { var p = br.split(', '); return p[0] + ' bracelet in ' + p[1]; }
    return br + ' bracelet';
  }
  function lowerFirst(t) { return /^(Ring Command|Rolesium|Everose|Cerachrom|Quartz TPT|Carbon TPT|Graph TPT|ESteel|RLX)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function bezelClause(bz) {
    if (/\bcase\b/i.test(bz)) return null;
    if (/^set with/i.test(bz)) return 'a bezel ' + lowerFirst(bz);
    var parts = bz.split(/,\s*/), head = lowerFirst(parts[0]), rest = parts.slice(1).join(', ');
    var phrase;
    if (rest && /screws|numerals|graduation|scale/i.test(rest)) phrase = head + (/bezel$/i.test(head) ? '' : ' bezel') + ' with ' + rest.charAt(0).toLowerCase() + rest.slice(1);
    else phrase = head + (rest ? ' ' + rest : '') + (/bezel$/i.test(rest || head) ? '' : ' bezel');
    return (/^([aeio]|8\b|11\b|18\b)/i.test(phrase) ? 'an ' : 'a ') + phrase;
  }
  function production() {
    if (w.status === 'current') return 'In production since ' + w.year;
    return w.endYear ? 'Produced ' + w.year + '–' + w.endYear : 'Introduced ' + w.year + ', no longer in production';
  }
  var CONDITION = {
    'Unworn': 'Unworn, supplied as new with box and papers. Inspected and verified before dispatch.',
    'Pre-owned': 'Pre-owned in excellent condition. Inspected, timed and pressure-tested by an independent watchmaker before dispatch. Box and papers vary by example: ask the concierge for the details of the watch in stock.',
    'Vintage': 'Vintage. Condition, originality and service history are documented individually for each piece. High-resolution photographs and provenance details are available on request. Water resistance is not guaranteed on vintage watches.'
  };
  function describe() {
    var out = [];
    if (w.note) out.push(w.note);
    out.push('This ' + b.name + ' ' + w.name + ', reference ' + w.ref + (w.nickname ? ', known to collectors as the “' + w.nickname + '”,' : '') + ' pairs a ' + w.dial.toLowerCase() + ' dial with ' + (bezelClause(w.bezel) ? bezelClause(w.bezel) + ', set on a ' : 'a ') + (w.sizeLabel || w.size + ' mm') + ' case in ' + w.material + ' and worn on the ' + braceletPhrase(w.bracelet) + '.');
    out.push('It is driven by the ' + w.movement.replace(/^Calibre/, 'calibre') + (w.power ? ', with a power reserve of approximately ' + w.power + ' hours' : '') + ', and is waterproof to ' + w.wr.toLocaleString('en-US') + ' metres' + (w.status === 'vintage' ? ' as originally specified' : '') + '.');
    out.push(c.blurb);
    return out.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  /* ---------------- gallery model ---------------- */
  var photos = A.photosOf(w);
  var views = photos.map(function (ph, i) { return { kind: 'photo', i: i, ph: ph, label: 'Photo ' + (i + 1) }; });
  if (photos.length) views.push({ kind: 'illus', view: '', label: 'Illustration' });
  else views = [{ kind: 'illus', view: '', label: 'Full view' }, { kind: 'illus', view: 'dial', label: 'Dial' }, { kind: 'illus', view: 'detail', label: 'Detail' }];
  function viewArt(v, thumb) {
    if (v.kind === 'photo') return '<div class="render is-photo">' + A.photoImg(w, v.ph, { full: !thumb, eager: !thumb }) + '</div>';
    return A.art(w, { view: v.view, illustration: true, title: !thumb });
  }
  function caption(v) {
    if (v.kind === 'photo') {
      var ph = v.ph, cr = A.credit(ph);
      if (ph.supplier) return cr;
      var shows = ph.shows && ph.shows !== w.ref ? 'Reference photo of the model (ref. ' + esc(ph.shows) + ' shown). ' : 'Reference photo of the model. ';
      return shows + 'Photographs of the exact watch on request. ' + cr + '.';
    }
    return 'Illustrative rendering of this configuration. Photographs of the exact watch on request.';
  }

  /* ---------------- layout ---------------- */
  var statusLabel = w.status === 'current' ? 'Current production' : (w.status === 'vintage' ? 'Vintage' : 'Discontinued');
  var canBuy = w.price != null;
  var specs = [
    ['Brand', b.name], ['Collection', c.name], ['Model', w.name], ['Reference', w.ref], ['Nickname', w.nickname], ['Case size', w.sizeLabel || w.size + ' mm'],
    ['Case material', w.material], ['Bezel', w.bezel], ['Dial', w.dial], ['Bracelet / strap', w.bracelet], ['Movement', w.movement],
    ['Power reserve', w.power ? 'Approx. ' + w.power + ' hours' : (/quartz/i.test(w.movement) ? 'Quartz' : '—')], ['Water resistance', w.wr.toLocaleString('en-US') + ' m / ' + Math.round(w.wr * 3.28084).toLocaleString('en-US') + ' ft'],
    ['Production', production()], ['Availability', statusLabel], ['Condition', w.condition], ['Style', C.styleLabels[w.style]]
  ].filter(function (r) { return r[1]; });

  root.innerHTML =
    '<div class="wrap" style="padding-top:26px"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="' + A.shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '</a><span aria-hidden="true">/</span><a href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(w.ref) + '</span></nav></div>' +
    '<div class="wrap pdp">' +
      '<div class="gallery-col">' +
        '<div class="gallery">' +
          '<div class="thumbs" role="tablist" aria-label="Images">' +
            views.map(function (v, i) { return '<button role="tab" class="' + (i === 0 ? 'on' : '') + '" data-v="' + i + '" aria-selected="' + (i === 0) + '" aria-label="' + esc(v.label) + '">' + viewArt(v, true) + '</button>'; }).join('') +
          '</div>' +
          '<div class="stage' + (views[0].kind === 'photo' ? ' has-photo' : '') + '" id="stage" role="img" aria-label="' + esc(A.label(w)) + '"><div class="badges" style="position:absolute;top:16px;left:16px;display:flex;flex-direction:column;gap:6px;z-index:2">' + A.badges(w) + '</div><div class="render-wrap" id="stage-art">' + viewArt(views[0]) + '</div></div>' +
        '</div>' +
        '<p class="photo-credit" id="photo-credit">' + caption(views[0]) + '</p>' +
      '</div>' +
      '<div class="info">' +
        '<a class="eyebrow coll" href="' + A.shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '</a> <span class="eyebrow muted">·</span> <a class="eyebrow muted coll" href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a>' +
        '<h1>' + esc(w.name) + '</h1>' +
        (w.nickname ? '<div class="nick">“' + esc(w.nickname) + '”</div>' : '') +
        '<div class="refline"><span>Ref. <strong>' + esc(w.ref) + '</strong></span><span>' + esc(w.sizeLabel || w.size + ' mm') + '</span><span>' + esc(w.material) + '</span><span>' + esc(w.dial) + ' dial</span><span>' + esc(production()) + '</span></div>' +
        '<div class="price"><span>' + (canBuy ? A.price(w.price) : 'Price on request') + '</span><small>' + esc(w.condition) + ' · ' + statusLabel + '<br>' + (canBuy ? 'Taxes confirmed with your order' : 'Sourced to order') + '</small></div>' +
        '<div class="actions">' +
          (canBuy ? '<button class="btn" id="add">' + (A.inBag(w.id) ? 'In your bag — view bag' : 'Add to bag') + '</button>' : '<button class="btn" data-enquire>Enquire to purchase</button>') +
          '<button class="wish' + (A.inWish(w.id) ? ' on' : '') + '" data-wish="' + esc(w.id) + '" aria-pressed="' + A.inWish(w.id) + '" aria-label="Save to wishlist">' + A.I.heart + '</button>' +
        '</div>' +
        '<div class="enquire"><button class="link-arrow" data-enquire style="font-size:11px">' + (canBuy ? 'Ask a question or request photographs' : 'Request photographs and availability') + ' ' + A.I.arrow + '</button></div>' +
        '<div class="keyspecs"><div><span>Case</span><strong>' + esc(w.sizeLabel ? w.size + ' mm' : w.size + ' mm') + '</strong></div><div><span>Movement</span><strong>' + esc(shortMove(w.movement)) + '</strong></div><div><span>Reserve</span><strong>' + (w.power ? w.power + ' h' : '—') + '</strong></div><div><span>Water</span><strong>' + w.wr.toLocaleString('en-US') + ' m</strong></div></div>' +
        '<div class="acc open"><button aria-expanded="true">Overview<i></i></button><div class="acc-body">' + describe() + '</div></div>' +
        '<div class="acc"><button aria-expanded="false">Specifications<i></i></button><div class="acc-body"><table class="spec-table">' + specs.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div></div>' +
        '<div class="acc"><button aria-expanded="false">Condition &amp; authenticity<i></i></button><div class="acc-body"><p>' + esc(CONDITION[w.condition] || '') + '</p><p>Every watch is checked against its reference and serial, and its movement is inspected before it ships. Our ' + SITE.warrantyMonths + '-month warranty covers the movement against mechanical defects.</p></div></div>' +
        '<div class="acc"><button aria-expanded="false">Delivery &amp; returns<i></i></button><div class="acc-body"><p>Complimentary fully insured shipping in discreet packaging, signature required. Orders are dispatched once payment has cleared and the watch has passed its final inspection.</p><p>Unworn watches may be returned within ' + SITE.returnDays + ' days of delivery in their original condition, with all tags and packaging intact.</p></div></div>' +
        '<div class="acc"><button aria-expanded="false">About ' + esc(b.name) + '<i></i></button><div class="acc-body"><p>' + esc(b.blurb) + '</p><p><a class="link-arrow" style="font-size:11px" href="' + A.shopUrl({ brand: b.slug }) + '">All ' + esc(b.name) + ' watches ' + A.I.arrow + '</a></p></div></div>' +
        '<div class="perks" style="margin-top:8px">' +
          '<div>' + A.I.shield + '<span><strong>Authenticity guaranteed</strong>Verified before dispatch</span></div>' +
          '<div>' + A.I.cert + '<span><strong>' + SITE.warrantyMonths + '-month warranty</strong>Movement coverage</span></div>' +
          '<div>' + A.I.truck + '<span><strong>Insured shipping</strong>Complimentary, tracked</span></div>' +
          '<div>' + A.I.chat + '<span><strong>Personal concierge</strong>' + esc(SITE.phone) + '</span></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function shortMove(m) {
    var x = m.replace(/^Calibre\s*/i, '').replace(/\s*\(.*\)$/, '');
    return x.length > 16 ? (/automatic/i.test(m) ? 'Automatic' : (/manual|hand/i.test(m) ? 'Manual' : x.slice(0, 14) + '…')) : x;
  }

  /* ---------------- related ---------------- */
  var same = C.all.filter(function (x) { return x.collection === w.collection && x.id !== w.id; })
    .sort(function (a2, b2) { return (a2.status === w.status ? 0 : 1) - (b2.status === w.status ? 0 : 1) || Math.abs((a2.price || 0) - (w.price || 0)) - Math.abs((b2.price || 0) - (w.price || 0)); })
    .slice(0, 8);
  var house = C.all.filter(function (x) { return x.brand === w.brand && x.collection !== w.collection; })
    .sort(function (a2, b2) { return Math.abs((a2.price || 2e5) - (w.price || 2e5)) - Math.abs((b2.price || 2e5) - (w.price || 2e5)); })
    .slice(0, 8);
  var similar = C.all.filter(function (x) { return x.brand !== w.brand && x.style === w.style && x.status === w.status; })
    .sort(function (a2, b2) { return Math.abs((a2.price || 2e5) - (w.price || 2e5)) - Math.abs((b2.price || 2e5) - (w.price || 2e5)); })
    .slice(0, 8);
  var rel = '';
  if (same.length) rel += section('rel-same', 'More from the collection', b.name + ' ' + c.name, same, A.shopUrl({ collection: c.slug }));
  if (house.length) rel += section('rel-house', 'More from ' + b.name, 'Other ' + b.name + ' collections', house, A.shopUrl({ brand: b.slug }));
  if (similar.length) rel += section('rel-sim', 'You may also like', C.styleLabels[w.style] + ' from other houses', similar, A.shopUrl({ style: w.style }));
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
  $$('.thumbs button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var v = views[+btn.dataset.v];
      $$('.thumbs button').forEach(function (x) { x.classList.toggle('on', x === btn); x.setAttribute('aria-selected', x === btn); });
      var st = $('#stage');
      st.classList.remove('zoom');
      st.classList.toggle('has-photo', v.kind === 'photo');
      $('#stage-art').innerHTML = viewArt(v);
      $('#photo-credit').innerHTML = caption(v);
    });
  });
  $('#stage').addEventListener('click', function (e) {
    var s = this, r = s.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
    $('#stage-art').style.transformOrigin = x + '% ' + y + '%';
    s.classList.toggle('zoom');
  });
  $$('.acc > button').forEach(function (btn) {
    btn.addEventListener('click', function () { var a = btn.parentNode; a.classList.toggle('open'); btn.setAttribute('aria-expanded', a.classList.contains('open')); });
  });
  var add = $('#add');
  if (add) add.addEventListener('click', function () {
    if (A.inBag(w.id)) { A.openDrawer('bag'); return; }
    A.addToBag(w.id); add.textContent = 'In your bag — view bag';
  });

  /* enquiry modal */
  var modal = $('#enquiry');
  $('#enq-watch').textContent = b.name + ' ' + A.fullName(w) + ' · Ref. ' + w.ref + ' · ' + w.dial;
  $('#enq-msg').value = 'I’m interested in the ' + b.name + ' ' + w.name + ' ' + w.ref + ' (' + w.dial + '). Please send availability and photographs of the watch' + (w.status !== 'current' ? ', with condition details' : '') + '.';
  $$('[data-enquire]').forEach(function (btn) {
    btn.addEventListener('click', function () { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked'); setTimeout(function () { $('#enq-name').focus(); }, 40); });
  });
  $('#enq-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = 'Name: ' + $('#enq-name').value + '\nEmail: ' + $('#enq-email').value + '\nPhone: ' + $('#enq-phone').value + '\n\nWatch: ' + b.name + ' ' + A.fullName(w) + ', Ref. ' + w.ref + ', ' + w.dial + '\nListed price: ' + A.price(w.price) + '\nLink: ' + location.href + '\n\n' + $('#enq-msg').value;
    location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Enquiry: ' + b.name + ' ' + w.name + ' ' + w.ref) + '&body=' + encodeURIComponent(body);
    A.closeAll();
    A.toast('Your email app is opening with the enquiry ready to send.');
  });

  /* structured data for search engines */
  var ld = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: b.name + ' ' + w.name + ' ' + w.ref + ' ' + w.dial,
    sku: w.ref, mpn: w.ref, brand: { '@type': 'Brand', name: b.name },
    description: (w.note ? w.note + ' ' : '') + c.blurb,
    itemCondition: w.condition === 'Unworn' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition'
  };
  if (photos.length) ld.image = new URL(photos[0].src, location.href).href;
  if (w.price != null) ld.offers = { '@type': 'Offer', priceCurrency: SITE.currency, price: w.price, availability: 'https://schema.org/InStock', url: location.href };
  var s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s);

  A.hydrate(document);
  A.rails(document);
})();

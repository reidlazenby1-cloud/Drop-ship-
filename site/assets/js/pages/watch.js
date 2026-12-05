(function () {
  'use strict';
  var A = window.App, C = window.Catalog, SITE = window.SITE, esc = A.esc, $ = A.$, $$ = A.$$;
  var id = new URLSearchParams(location.search).get('id');
  var w = C.byId[id];
  var root = $('#pdp-root');

  if (!w) {
    root.innerHTML = '<div class="wrap px-missing"><span class="label brass">Not in the catalogue</span><h1>We couldn’t find <em>that watch.</em></h1><p>It may have been sold, or the link may be incomplete.</p><a class="btn" href="shop.html">Browse all watches ' + A.I.arrow + '</a></div>';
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
      var ph = v.ph, cr = A.credit(Object.assign({}, ph, { shows: null }));   // the sentence before already names the reference shown
      if (ph.supplier) return cr;
      var shows = ph.shows && ph.shows !== w.ref ? 'Reference photo of the model (ref. ' + esc(ph.shows) + ' shown). ' : 'Reference photo of the model. ';
      return shows + 'Photographs of the exact watch on request. ' + cr + '.';
    }
    return 'Illustrative rendering of this configuration. Photographs of the exact watch on request.';
  }

  /* ---------------- layout ---------------- */
  var statusLabel = w.status === 'current' ? 'Current production' : (w.status === 'vintage' ? 'Vintage' : 'Discontinued');
  var canBuy = w.price != null;
  var sizeText = w.sizeLabel || w.size + ' mm';
  var specs = [
    ['Brand', b.name], ['Collection', c.name], ['Model', w.name], ['Reference', w.ref], ['Nickname', w.nickname], ['Case size', sizeText],
    ['Case material', w.material], ['Bezel', w.bezel], ['Dial', w.dial], ['Bracelet / strap', w.bracelet], ['Movement', w.movement],
    ['Power reserve', w.power ? 'Approx. ' + w.power + ' hours' : (/quartz/i.test(w.movement) ? 'Quartz' : '—')], ['Water resistance', w.wr.toLocaleString('en-US') + ' m / ' + Math.round(w.wr * 3.28084).toLocaleString('en-US') + ' ft'],
    ['Production', production()], ['Availability', statusLabel], ['Condition', w.condition], ['Style', C.styleLabels[w.style]]
  ].filter(function (r) { return r[1]; });

  function shortMove(m) {
    var x = m.replace(/^Calibre\s*/i, '').replace(/\s*\(.*\)$/, '');
    return x.length > 16 ? (/automatic/i.test(m) ? 'Automatic' : (/manual|hand/i.test(m) ? 'Manual' : x.slice(0, 14) + '…')) : x;
  }
  function two(n) { return n < 10 ? '0' + n : String(n); }
  function years() { return w.status === 'current' ? 'Since ' + w.year : (w.endYear ? w.year + '–' + w.endYear : 'From ' + w.year); }

  var sheet = [
    ['Case', w.sizeLabel ? w.sizeLabel.replace(/\s*mm$/, '') : w.size, 'mm'],
    ['Material', w.material],
    ['Movement', shortMove(w.movement)],
    ['Power reserve', w.power || '—', w.power ? 'h' : ''],
    ['Water resistance', w.wr.toLocaleString('en-US'), 'm'],
    ['Production', years()]
  ];

  var accs = [
    ['Overview', describe()],
    ['Specifications', '<table class="px-spec">' + specs.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>'],
    ['Condition &amp; authenticity', '<p>' + esc(CONDITION[w.condition] || '') + '</p><p>Every watch is checked against its reference and serial, and its movement is inspected before it ships. Our ' + SITE.warrantyMonths + '-month warranty covers the movement against mechanical defects.</p>'],
    ['Delivery &amp; returns', '<p>Complimentary fully insured shipping in discreet packaging, signature required. Orders are dispatched once payment has cleared and the watch has passed its final inspection.</p><p>Unworn watches may be returned within ' + SITE.returnDays + ' days of delivery in their original condition, with all tags and packaging intact.</p>'],
    ['About ' + esc(b.name), '<p>' + esc(b.blurb) + '</p><p><a class="link-arrow" href="' + A.shopUrl({ brand: b.slug }) + '">All ' + esc(b.name) + ' watches ' + A.I.arrow + '</a></p>']
  ];

  root.innerHTML =
    '<div class="px">' +
      '<div class="px-gcol"><div class="px-gallery" id="gallery">' +
        '<div class="px-stage' + (views[0].kind === 'photo' ? ' has-photo' : '') + '" id="stage">' +
          '<span class="px-axis h" aria-hidden="true"></span><span class="px-axis v" aria-hidden="true"></span>' +
          '<span class="px-reg tl" aria-hidden="true"></span><span class="px-reg tr" aria-hidden="true"></span><span class="px-reg bl" aria-hidden="true"></span><span class="px-reg br" aria-hidden="true"></span>' +
          '<div class="px-tag tl"><span id="fig">' + figLabel(0) + '</span><div class="badges">' + A.badges(w) + '</div></div>' +
          '<div class="px-tag tr">Ref. <b>' + esc(w.ref) + '</b><br>' + esc(sizeText) + '</div>' +
          '<div class="px-tag bl px-live" id="live-tag"' + (views[0].kind === 'photo' ? ' hidden' : '') + '><i aria-hidden="true"></i><span>Shown at your local time <b id="live-time"></b></span></div>' +
          '<div class="px-art" id="stage-art">' + viewArt(views[0]) + '</div>' +
          '<button type="button" class="px-zoom" id="zoom" aria-pressed="false"><i aria-hidden="true"></i>Zoom</button>' +
        '</div>' +
        '<div class="px-strip">' +
          (views.length > 1 ? '<div class="px-thumbs" role="tablist" aria-label="Images">' +
            views.map(function (v, i) { return '<button type="button" role="tab" data-v="' + i + '" aria-selected="' + (i === 0) + '" aria-controls="stage" aria-label="' + esc(v.label) + '"><span class="px-th">' + viewArt(v, true) + '</span>' + two(i + 1) + ' ' + esc(v.label.replace(/ view$/, '')) + '</button>'; }).join('') +
          '</div>' : '<span></span>') +
          '<p class="px-credit" id="photo-credit">' + caption(views[0]) + '</p>' +
        '</div>' +
      '</div></div>' +

      '<div class="px-info">' +
        '<nav class="px-crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="shop.html">Watches</a><span aria-hidden="true">/</span><a href="' + A.shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '</a><span aria-hidden="true">/</span><a href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(w.ref) + '</span></nav>' +
        '<div class="px-house"><a href="' + A.shopUrl({ brand: b.slug }) + '">' + esc(b.name) + '</a><span class="dot" aria-hidden="true"></span><a href="' + A.shopUrl({ collection: c.slug }) + '">' + esc(c.name) + '</a></div>' +
        '<h1 class="px-title">' + esc(w.name) + '</h1>' +
        (w.nickname ? '<p class="px-nick">“' + esc(w.nickname) + '”</p>' : '') +
        '<ul class="px-refline"><li>Ref. <b>' + esc(w.ref) + '</b></li><li>' + esc(sizeText) + '</li><li>' + esc(w.material) + '</li><li>' + esc(w.dial) + ' dial</li></ul>' +

        '<div class="px-buy">' +
          '<div class="px-price"><span class="amt' + (canBuy ? '' : ' por') + '">' + esc(A.price(w.price)) + '</span><span class="meta"><b>' + esc(w.condition) + '</b>' + (w.condition !== statusLabel ? ' · ' + esc(statusLabel) : '') + '<br>' + (canBuy ? 'Taxes confirmed with your order' : 'Sourced to order') + '</span></div>' +
          '<div class="px-actions" id="actions">' +
            (canBuy ? '<button type="button" class="btn block" id="add">' + (A.inBag(w.id) ? 'In your bag · view bag' : 'Add to bag') + ' ' + A.I.arrow + '</button>' : '<button type="button" class="btn block" data-enquire>Enquire to purchase ' + A.I.arrow + '</button>') +
            '<button type="button" class="px-wish' + (A.inWish(w.id) ? ' on' : '') + '" data-wish="' + esc(w.id) + '" aria-pressed="' + A.inWish(w.id) + '" aria-label="Save to wishlist">' + A.I.heart + '</button>' +
          '</div>' +
          '<div class="px-ask"><button type="button" class="link-arrow" data-enquire>' + (canBuy ? 'Ask a question or request photographs' : 'Request photographs and availability') + ' ' + A.I.arrow + '</button><span>Concierge · ' + esc(SITE.hours || '') + '</span></div>' +
        '</div>' +

        '<section class="px-sheet" aria-labelledby="sheet-h"><div class="px-sheet-h"><h2 id="sheet-h">Technical sheet</h2><span>Ref. ' + esc(w.ref) + '</span></div><dl>' +
          sheet.map(function (r, i) { return '<div><dt><i>' + two(i + 1) + '</i>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + (r[2] ? '<small>' + r[2] + '</small>' : '') + '</dd></div>'; }).join('') +
        '</dl></section>' +

        '<div class="px-accs">' +
          accs.map(function (a, i) {
            var open = i === 0;
            return '<div class="px-acc' + (open ? ' open' : '') + '"><h2><button type="button" aria-expanded="' + open + '" aria-controls="acc-' + i + '" id="acc-b' + i + '"><span class="n">' + two(i + 1) + '</span><span class="t">' + a[0] + '</span><i aria-hidden="true"></i></button></h2>' +
              '<div class="px-acc-body" id="acc-' + i + '" role="region" aria-labelledby="acc-b' + i + '">' + a[1] + '</div></div>';
          }).join('') +
        '</div>' +

        '<div class="px-perks">' +
          '<div>' + A.I.shield + '<span><strong>Authenticity guaranteed</strong><span>Verified before dispatch</span></span></div>' +
          '<div>' + A.I.cert + '<span><strong>' + SITE.warrantyMonths + '-month warranty</strong><span>Movement coverage</span></span></div>' +
          '<div>' + A.I.truck + '<span><strong>Insured shipping</strong><span>Complimentary, tracked</span></span></div>' +
          '<div>' + A.I.chat + '<span><strong>Personal concierge</strong><span>' + esc(SITE.phone) + '</span></span></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function figLabel(i) { return 'Fig. ' + two(i + 1) + ' / ' + two(views.length) + ' <b>' + esc(views[i].label) + '</b>'; }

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
  var rel = '', n = 0;
  if (same.length) rel += section('rel-same', 'More from the <em>' + esc(c.name) + '</em>', b.name + ' · ' + c.name, same, A.shopUrl({ collection: c.slug }));
  if (house.length) rel += section('rel-house', 'Elsewhere at <em>' + esc(b.name) + '</em>', 'Other ' + b.name + ' collections', house, A.shopUrl({ brand: b.slug }));
  if (similar.length) rel += section('rel-sim', 'From <em>other houses</em>', C.styleLabels[w.style], similar, A.shopUrl({ style: w.style }));
  var recent = loadRecent().filter(function (x) { return x !== w.id && C.byId[x]; }).map(function (x) { return C.byId[x]; });
  if (recent.length) rel += section('rel-recent', 'Recently <em>viewed</em>', 'Pick up where you left off', recent.slice(0, 8), null);
  $('#related').innerHTML = rel ? '<div class="px-related">' + rel + '</div>' : '';
  saveRecent(w.id);

  function section(idr, title, sub, items, href) {
    n++;
    return '<section aria-labelledby="' + idr + '-h"><div class="wrap">' +
      '<div class="sec-head"><span class="idx">(' + two(n) + ')</span><div><span class="label">' + esc(sub) + '</span><h2 class="display t-2" id="' + idr + '-h">' + title + '</h2></div>' +
      '<div class="aside">' + (href ? '<a class="link-arrow" href="' + href + '">View all ' + A.I.arrow + '</a>' : '') +
      (items.length > 4 ? '<div class="rail-nav" data-rail="' + idr + '"><button type="button" data-dir="prev" aria-label="Previous">' + A.I.left + '</button><button type="button" data-dir="next" aria-label="Next">' + A.I.right + '</button></div>' : '') + '</div></div>' +
      '<div class="rail" id="' + idr + '">' + items.map(function (x) { return A.card(x); }).join('') + '</div></div></section>';
  }
  function loadRecent() { try { return JSON.parse(localStorage.getItem('mrd.recent')) || []; } catch (e) { return []; } }
  function saveRecent(x) {
    try {
      var r = loadRecent().filter(function (y) { return y !== x; });
      r.unshift(x); localStorage.setItem('mrd.recent', JSON.stringify(r.slice(0, 12)));
    } catch (e) { /* ignore */ }
  }

  /* ---------------- sticky bag bar (small screens) ---------------- */
  var bar = document.createElement('div');
  bar.className = 'px-bar'; bar.id = 'px-bar'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<div class="px-bar-t"><strong>' + esc(w.name) + (w.nickname ? ' <em>' + esc(w.nickname) + '</em>' : '') + '</strong><span>' + esc(A.price(w.price)) + ' · Ref. ' + esc(w.ref) + '</span></div>' +
    (canBuy ? '<button type="button" class="btn sm" id="bar-add" tabindex="-1">' + (A.inBag(w.id) ? 'View bag' : 'Add to bag') + '</button>' : '<button type="button" class="btn sm" data-enquire tabindex="-1">Enquire</button>');
  document.body.appendChild(bar);

  /* ---------------- interactions ---------------- */
  var stage = $('#stage'), art = $('#stage-art'), zoomBtn = $('#zoom');
  function setZoom(on, e) {
    if (on && e) {
      var r = stage.getBoundingClientRect();
      art.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
    } else if (on) art.style.transformOrigin = '50% 50%';
    stage.classList.toggle('zoom', on);
    zoomBtn.setAttribute('aria-pressed', on);
  }
  var cur = 0;
  function show(i) {
    if (i === cur) return;
    cur = i;
    var v = views[i];
    $$('.px-thumbs button').forEach(function (x) { x.setAttribute('aria-selected', +x.dataset.v === i); });
    setZoom(false);
    art.classList.add('swap');
    setTimeout(function () {
      stage.classList.toggle('has-photo', v.kind === 'photo');
      art.innerHTML = viewArt(v);
      $('#photo-credit').innerHTML = caption(v);
      $('#fig').innerHTML = figLabel(i);
      $('#live-tag').hidden = v.kind === 'photo';
      art.classList.remove('swap');
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
  }
  $$('.px-thumbs button').forEach(function (btn) {
    btn.addEventListener('click', function () { show(+btn.dataset.v); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = $$('.px-thumbs button'), k = (+btn.dataset.v + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[k].focus(); show(k);
    });
  });
  stage.addEventListener('click', function (e) { setZoom(!stage.classList.contains('zoom'), e); });
  zoomBtn.addEventListener('click', function (e) { e.stopPropagation(); setZoom(!stage.classList.contains('zoom')); });

  // the drawing's hands show the visitor's local time
  (A.live || window.WatchRender.live)($('#gallery'));
  var liveEl = $('#live-time');
  function tick() { liveEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  tick(); setInterval(tick, 1000);

  $$('.px-acc > h2 > button').forEach(function (btn) {
    btn.addEventListener('click', function () { var a = btn.parentNode.parentNode; a.classList.toggle('open'); btn.setAttribute('aria-expanded', a.classList.contains('open')); });
  });

  function addAction() {
    if (A.inBag(w.id)) { A.openDrawer('bag'); return; }
    A.addToBag(w.id); syncBag();
  }
  function syncBag() {
    var a = $('#add'), ba = $('#bar-add');
    if (a) a.innerHTML = (A.inBag(w.id) ? 'In your bag · view bag' : 'Add to bag') + ' ' + A.I.arrow;
    if (ba) ba.textContent = A.inBag(w.id) ? 'View bag' : 'Add to bag';
  }
  var add = $('#add');
  if (add) add.addEventListener('click', addAction);
  var barAdd = $('#bar-add');
  if (barAdd) barAdd.addEventListener('click', addAction);
  document.addEventListener('bag:change', syncBag);

  // show the bar once the main buttons have scrolled away
  var actions = $('#actions');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var e = es[0], on = !e.isIntersecting && e.boundingClientRect.top < 0;
      bar.classList.toggle('on', on);
      bar.setAttribute('aria-hidden', !on);
      $$('button', bar).forEach(function (x) { x.tabIndex = on ? 0 : -1; });
    }).observe(actions);
  }

  // sticky offset: the height of the sticky site header
  function measure() {
    var h = document.querySelector('.site-header'), top = 0;
    if (h) { var cs = getComputedStyle(h); if (cs.position === 'sticky' || cs.position === 'fixed') top = Math.round(h.getBoundingClientRect().height); }
    document.documentElement.style.setProperty('--cat-top', top + 'px');
    // where the header ends at the top of the page (below the announcement bar)
    if (h) document.documentElement.style.setProperty('--cat-start', Math.round(h.getBoundingClientRect().bottom + window.pageYOffset) + 'px');
  }
  measure();
  window.addEventListener('resize', measure);

  /* enquiry modal */
  var modal = $('#enquiry');
  $('#enq-watch').textContent = b.name + ' ' + A.fullName(w) + ' · Ref. ' + w.ref + ' · ' + w.dial;
  $('#enq-msg').value = 'I’m interested in the ' + b.name + ' ' + w.name + ' ' + w.ref + ' (' + w.dial + '). Please send availability and photographs of the watch' + (w.status !== 'current' ? ', with condition details' : '') + '.';
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-enquire]')) return;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked');
    setTimeout(function () { $('#enq-name').focus(); }, 40);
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

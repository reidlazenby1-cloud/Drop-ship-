/*
 * Home page: live-time hero, houses index, icons showcase, clocks.
 */
(function () {
  'use strict';
  var A = window.App, C = window.Catalog, WR = window.WatchRender, SITE = window.SITE || {}, esc = A.esc;
  var $ = A.$, $$ = A.$$;
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HAS_IO = 'IntersectionObserver' in window;
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>';

  function find(ref, dial) { return C.find(ref, dial); }
  function firstOf(brand) { return C.all.filter(function (w) { return w.brand === brand; })[0]; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function art(w) { return A.art(w, { title: true }); }
  function card(w, dark) { return A.card(w, dark ? { dark: true } : undefined); }
  function tagged(t) { return C.all.filter(function (w) { return w.tags && w.tags.indexOf(t) > -1; }); }

  /* Animate hands only while the container is on screen. */
  function liveWhileVisible(el) {
    var stop = null;
    function on() { if (!stop) stop = WR.live(el); }
    function off() { if (stop) { stop(); stop = null; } }
    if (!HAS_IO) { on(); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? on() : off(); }); }).observe(el);
  }

  /* Hairline minute ring, drawn like a technical bezel. viewBox 600. */
  function ringSVG() {
    var c = 300, out = '<circle cx="300" cy="300" r="296" class="r-line"/><circle cx="300" cy="300" r="236" class="r-line r-faint"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, s = Math.sin(a), k = -Math.cos(a), major = i % 5 === 0;
      var r1 = 296, r2 = major ? 278 : 287;
      out += '<line x1="' + (c + s * r1).toFixed(1) + '" y1="' + (c + k * r1).toFixed(1) + '" x2="' + (c + s * r2).toFixed(1) + '" y2="' + (c + k * r2).toFixed(1) + '" class="' + (major ? 'r-major' : 'r-minor') + '"/>';
      if (major) out += '<text x="' + (c + s * 258).toFixed(1) + '" y="' + (c + k * 258).toFixed(1) + '" class="r-num">' + pad2(i) + '</text>';
    }
    return out;
  }
  $$('.h-ring').forEach(function (r) { r.innerHTML = ringSVG(); });

  /* ================= hero ================= */
  var slides = [
    find('126500LN', 'White'), find('16202ST'), find('RM 011'),
    find('310.30.42.50.01.001'), find('PAM01312'), find('CAW211P.FC6356')
  ].filter(Boolean);
  var hero = $('.h-hero'), slideBox = $('#hero-slides'), dots = $('#hero-dots'), cap = $('#hero-caption');
  var DUR = 7000;

  slideBox.innerHTML = slides.map(function (w, i) {
    return '<a class="h-slide' + (i === 0 ? ' on' : '') + '" href="' + A.watchUrl(w) + '"' + (i ? ' tabindex="-1" aria-hidden="true"' : '') + '>' + art(w) + '</a>';
  }).join('');
  dots.innerHTML = slides.map(function (w, i) {
    return '<button type="button" class="h-prog' + (i === 0 ? ' on' : '') + '" aria-label="Show ' + esc(A.brandOf(w).name + ' ' + w.name) + '"' + (i === 0 ? ' aria-current="true"' : '') + '><span class="h-prog-bar"><i></i></span><span class="h-prog-name">' + esc(A.brandOf(w).short || A.brandOf(w).name) + '</span></button>';
  }).join('');
  $('#hero-of').textContent = pad2(slides.length);
  $('#hero-total').textContent = C.all.length;

  var cur = 0;
  function caption(w) {
    return '<div class="h-cap">' +
      '<a class="h-cap-name display" href="' + A.watchUrl(w) + '">' + esc(A.fullName(w)) + '</a>' +
      '<p class="label"><span class="h-cap-house">' + esc(A.brandOf(w).name) + '</span> · Ref. ' + esc(w.ref) + ' · ' + esc(A.price(w.price)) + '</p>' +
    '</div>';
  }
  function show(i) {
    var prev = cur;
    cur = (i + slides.length) % slides.length;
    $$('.h-slide', slideBox).forEach(function (s, j) {
      var on = j === cur;
      s.classList.toggle('out', j === prev && !on);
      s.classList.toggle('on', on);
      s.tabIndex = on ? 0 : -1;
      if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
    });
    $$('.h-prog', dots).forEach(function (d, j) {
      d.classList.toggle('on', j === cur);
      d.classList.toggle('done', j < cur);
      if (j === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      // restart the progress animation on the active bar
      var bar = d.querySelector('i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    });
    $('#hero-n').textContent = pad2(cur + 1);
    cap.innerHTML = caption(slides[cur]);
  }
  hero.style.setProperty('--slide-dur', DUR + 'ms');
  $$('.h-prog', dots).forEach(function (d, i) {
    d.addEventListener('click', function () { show(i); });
    // the active bar's animation drives the carousel, so pausing it pauses the carousel
    d.querySelector('i').addEventListener('animationend', function () { if (i === cur && !REDUCE) show(cur + 1); });
  });
  show(0);
  if (REDUCE) hero.classList.add('is-static');

  var holds = {};
  function hold(k, v) {
    holds[k] = v;
    hero.classList.toggle('is-paused', Object.keys(holds).some(function (x) { return holds[x]; }));
  }
  var stage = $('#hero-stage');
  stage.addEventListener('mouseenter', function () { hold('hover', true); });
  stage.addEventListener('mouseleave', function () { hold('hover', false); });
  hero.addEventListener('focusin', function () { hold('focus', true); });
  hero.addEventListener('focusout', function () { hold('focus', false); });
  document.addEventListener('visibilitychange', function () { hold('hidden', document.hidden); });
  if (HAS_IO) new IntersectionObserver(function (es) { hold('offscreen', !es[0].isIntersecting); }).observe(hero);
  liveWhileVisible(slideBox);

  /* live digital readout */
  var tEl = $('#hero-time'), tzEl = $('#hero-tz');
  function tzLabel() {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(new Date());
      for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') return p[i].value;
    } catch (e) { /* older browsers */ }
    return '';
  }
  tzEl.textContent = tzLabel();
  function tick() {
    var d = new Date();
    tEl.textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    tEl.setAttribute('datetime', d.toISOString());
    setTimeout(tick, 1000 - d.getMilliseconds() + 5);
  }
  tick();

  /* ================= marquee ================= */
  var mark = '<span class="h-mq-mark" aria-hidden="true"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5"/><path d="M10 0v20"/></svg></span>';
  var names = C.brands.map(function (b) { return '<span class="h-mq-name display">' + esc(b.name) + '</span>' + mark; }).join('');
  $('#marquee-track').innerHTML = '<div class="h-mq-set">' + names + '</div><div class="h-mq-set" aria-hidden="true">' + names + '</div>';

  /* ================= (01) houses ================= */
  var signature = {
    'rolex': find('126610LN'), 'audemars-piguet': find('15510ST', 'Blue'), 'richard-mille': find('RM 67-01'),
    'omega': find('210.30.42.20.03.001'), 'panerai': find('PAM01313'), 'tag-heuer': find('CBS2210.FC6534')
  };
  var houseList = $('#house-list'), preview = $('#house-preview'), houseWrap = $('#house-wrap');
  houseList.innerHTML = C.brands.map(function (b, i) {
    var w = signature[b.slug] || firstOf(b.slug);
    return '<li class="reveal"><a class="h-house" href="' + A.shopUrl({ brand: b.slug }) + '" data-i="' + i + '">' +
      '<span class="h-house-idx label">' + pad2(i + 1) + '</span>' +
      '<span class="h-house-name display">' + esc(b.name) + '</span>' +
      '<span class="h-house-meta label">' + esc(b.origin) + ' · Since ' + b.since + '</span>' +
      '<span class="h-house-count label">' + A.countBrand(b.slug) + ' refs</span>' +
      '<span class="h-house-thumb">' + A.placeholder(w, 'dial') + '</span>' +
      '<span class="h-house-arrow">' + ARROW + '</span>' +
    '</a></li>';
  }).join('');
  preview.innerHTML = C.brands.map(function (b) {
    var w = signature[b.slug] || firstOf(b.slug);
    return '<div class="h-pv"><div class="h-pv-art">' + A.art(w) + '</div><span class="label h-pv-cap">' + esc(w.name) + '</span><span class="label h-pv-ref">Ref. ' + esc(w.ref) + '</span></div>';
  }).join('');

  (function houses() {
    var fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 960px)');
    var pvs = $$('.h-pv', preview), x = 0, y = 0, tx = 0, ty = 0, raf = 0, active = -1, stopLive = null;
    function place() {
      x += (tx - x) * (REDUCE ? 1 : 0.14); y += (ty - y) * (REDUCE ? 1 : 0.14);
      preview.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(place) : 0;
    }
    function go() { if (!raf) raf = requestAnimationFrame(place); }
    function activate(i, snap) {
      if (!fine.matches) return;
      if (i !== active) {
        pvs.forEach(function (p, j) { p.classList.toggle('on', j === i); });
        active = i;
      }
      houseWrap.classList.add('is-active');
      if (!stopLive) stopLive = WR.live(preview);
      if (snap) { x = tx; y = ty; place(); }
    }
    function deactivate() {
      houseWrap.classList.remove('is-active');
      $$('.h-house.is-on', houseList).forEach(function (a) { a.classList.remove('is-on'); });
      if (stopLive) { stopLive(); stopLive = null; }
    }
    function target(cx, cy) {
      var r = houseWrap.getBoundingClientRect();
      tx = cx - r.left - preview.offsetWidth / 2;
      ty = cy - r.top - preview.offsetHeight / 2;
    }
    $$('.h-house', houseList).forEach(function (a) {
      var i = +a.dataset.i;
      a.addEventListener('mouseenter', function (e) {
        var was = houseWrap.classList.contains('is-active');
        target(e.clientX, e.clientY); a.classList.add('is-on'); activate(i, !was); go();
      });
      a.addEventListener('mouseleave', function () { a.classList.remove('is-on'); });
      a.addEventListener('focus', function () {
        var r = a.getBoundingClientRect();
        target(r.left + r.width * 0.62, r.top + r.height / 2); a.classList.add('is-on'); activate(i, true);
      });
      a.addEventListener('blur', function () { a.classList.remove('is-on'); deactivate(); });
    });
    houseList.addEventListener('mousemove', function (e) { if (!fine.matches) return; target(e.clientX, e.clientY); go(); });
    houseList.addEventListener('mouseleave', deactivate);
  })();

  /* ================= (02) new arrivals ================= */
  var fresh = tagged('new').sort(function (a, b) { return b.year - a.year || (b.price || 1e9) - (a.price || 1e9); });
  $('#rail-new').innerHTML = fresh.map(function (w) { return card(w); }).join('');

  /* ================= (03) the icons ================= */
  var icons = [
    { coll: 'submariner', w: find('126610LN'), title: 'Submariner', since: 1953,
      story: 'Introduced in 1953, the Submariner was among the first wristwatches waterproof to 100 metres. Its rotating bezel let a diver read elapsed time underwater at a glance. Seventy years on, the silhouette has barely moved: a ceramic bezel and a 300-metre rating are today’s answers to the same brief.' },
    { coll: 'royal-oak', w: find('16202ST'), title: 'Royal Oak', since: 1972,
      story: 'Gérald Genta’s design was unveiled in Basel in 1972: a steel sports watch priced above many gold ones, with an octagonal bezel held by eight hexagonal screws and a bracelet integrated into the case. The industry called it a gamble. It became the template for the luxury sports watch.' },
    { coll: 'speedmaster', w: find('310.30.42.50.01.001'), title: 'Speedmaster', since: 1957,
      story: 'Launched in 1957 as a racing chronograph with its tachymeter moved onto the bezel. NASA qualified it for spaceflight in 1965 after a series of punishing tests, and in July 1969 Buzz Aldrin wore one on the surface of the Moon. The Moonwatch is still wound by hand.' },
    { coll: 'cosmograph-daytona', w: find('126500LN', 'White'), title: 'Cosmograph Daytona', since: 1963,
      story: 'Named after the Florida beach where land speed records were once set, the Daytona arrived in 1963 with its tachymetric scale on the bezel rather than the dial. It became self-winding in 1988, and remains one of the most sought-after chronographs ever made.' },
    { coll: 'luminor', w: find('PAM01312'), title: 'Luminor', since: 1950,
      story: 'Panerai made instruments for the frogmen of the Italian Navy. The Luminor takes its name from the luminous substance the house patented in 1949, and its crown-protecting bridge, a lever that presses the crown tight against the case, became the signature of the house.' },
    { coll: 'monaco', w: find('CAW211P.FC6356'), title: 'Monaco', since: 1969,
      story: 'Introduced in 1969 as the first water-resistant chronograph in a square case, and one of the first automatic chronographs, powered by the Calibre 11 with its crown on the left. Steve McQueen wore it in the 1971 film Le Mans, and the blue dial has been his ever since.' },
    { coll: 'rm-chronograph', w: find('RM 011'), title: 'RM 011', since: 2007,
      story: 'Richard Mille founded his house in 2001 to bring racing-car materials and engineering to the wrist. The RM 011 Felipe Massa flyback chronograph followed in 2007 and became its best-known expression: a skeletonised movement on view through a curved tonneau case.' }
  ].filter(function (c) { return c.w; });

  var renders = $('#icons-renders'), chapters = $('#icons-chapters');
  renders.innerHTML = icons.map(function (c, i) {
    return '<div class="h-ir' + (i === 0 ? ' on' : '') + '">' + A.art(c.w) + '</div>';
  }).join('');
  chapters.innerHTML = icons.map(function (c, i) {
    var w = c.w, coll = C.collection(c.coll) || { name: c.title };
    var specs = [
      ['Reference', w.ref],
      ['Case', (w.sizeLabel || w.size + ' mm') + ', ' + w.material],
      ['Movement', w.movement],
      ['Water resistance', w.wr ? w.wr + ' m' : null],
      ['Price', A.price(w.price)]
    ].filter(function (s) { return s[1]; });
    return '<li class="h-chapter" data-i="' + i + '">' +
      '<div class="h-chapter-art">' + A.placeholder(w) + '</div>' +
      '<div class="h-chapter-in">' +
        '<p class="label brass">No. ' + pad2(i + 1) + ' · ' + esc(A.brandOf(w).name) + ' · Since ' + c.since + '</p>' +
        '<h3 class="display t-1">' + esc(c.title) + '</h3>' +
        '<p class="h-chapter-story">' + esc(c.story) + '</p>' +
        '<dl class="h-specs">' + specs.map(function (s) { return '<div><dt class="label">' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
        '<div class="h-chapter-links"><a class="link-arrow" href="' + A.shopUrl({ collection: c.coll }) + '">Explore the ' + esc(coll.name) + ' collection</a>' +
        '<a class="h-chapter-watch label" href="' + A.watchUrl(w) + '">View Ref. ' + esc(w.ref) + '</a></div>' +
      '</div>' +
    '</li>';
  }).join('');
  $('#icons-of').textContent = pad2(icons.length);

  (function iconsScroll() {
    var irs = $$('.h-ir', renders), cur = -1, nEl = $('#icons-n'), nameEl = $('#icons-name'), refEl = $('#icons-ref'), sinceEl = $('#icons-since');
    function set(i) {
      if (i === cur) return;
      irs.forEach(function (r, j) {
        r.classList.toggle('on', j === i);
        r.classList.toggle('past', j < i);
      });
      $$('.h-chapter', chapters).forEach(function (c, j) { c.classList.toggle('on', j === i); });
      nEl.textContent = pad2(i + 1);
      nameEl.textContent = A.brandOf(icons[i].w).name + ' · ' + icons[i].title;
      refEl.textContent = 'Ref. ' + icons[i].w.ref;
      sinceEl.textContent = 'Since ' + icons[i].since;
      cur = i;
    }
    set(0);
    if (HAS_IO) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) set(+e.target.dataset.i); });
      }, { rootMargin: '-48% 0px -48% 0px' });
      $$('.h-chapter', chapters).forEach(function (c) { io.observe(c); });
    }
    liveWhileVisible(renders);
  })();

  /* ================= numbers ================= */
  var stats = [
    [C.all.length, 'References in the catalogue'],
    [C.brands.length, 'Houses, from Geneva to Florence'],
    [C.collections.length, 'Collections, current and historic'],
    [SITE.warrantyMonths || 24, 'Months of warranty on every watch']
  ];
  var statsEl = $('#stats');
  statsEl.innerHTML = stats.map(function (s, i) {
    return '<div class="h-stat reveal"><span class="label brass">' + pad2(i + 1) + '</span>' +
      '<p class="h-stat-n display" data-to="' + s[0] + '">' + s[0] + '</p>' +
      '<p class="label h-stat-cap">' + esc(s[1]) + '</p></div>';
  }).join('');
  (function countUp() {
    var nums = $$('.h-stat-n', statsEl);
    if (REDUCE || !HAS_IO) return;
    nums.forEach(function (n) { n.textContent = '0'; });
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      var t0 = performance.now(), D = 1600;
      (function step(t) {
        var p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 4);
        nums.forEach(function (n) { n.textContent = Math.round(+n.dataset.to * e); });
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(statsEl);
  })();

  /* ================= (04) most wanted ================= */
  var order = ['rolex', 'audemars-piguet', 'omega', 'richard-mille', 'panerai', 'tag-heuer'];
  var byBrand = {}, picked = [];
  tagged('bestseller').forEach(function (w) { (byBrand[w.brand] = byBrand[w.brand] || []).push(w); });
  for (var round = 0; picked.length < 8 && round < 6; round++) {
    order.forEach(function (b) { if (picked.length < 8 && byBrand[b] && byBrand[b][round]) picked.push(byBrand[b][round]); });
  }
  $('#grid-best').innerHTML = picked.map(function (w) { return card(w); }).join('');

  /* ================= (05) vintage ================= */
  var vint = C.all.filter(function (w) { return w.status === 'vintage'; })
    .sort(function (a, b) { return (b.price || 1e7) - (a.price || 1e7); });
  $('#rail-vintage').innerHTML = vint.map(function (w) { return card(w, true); }).join('');

  /* ================= (06) concierge clocks ================= */
  var cities = [
    ['New York', 'America/New_York'], ['London', 'Europe/London'], ['Geneva', 'Europe/Zurich'],
    ['Dubai', 'Asia/Dubai'], ['Hong Kong', 'Asia/Hong_Kong'], ['Tokyo', 'Asia/Tokyo']
  ];
  function clockSVG() {
    var o = '<circle cx="100" cy="100" r="96" class="c-face"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, s = Math.sin(a), k = -Math.cos(a), h = i % 5 === 0;
      var r1 = 88, r2 = h ? (i % 15 === 0 ? 74 : 79) : 85;
      o += '<line x1="' + (100 + s * r1).toFixed(2) + '" y1="' + (100 + k * r1).toFixed(2) + '" x2="' + (100 + s * r2).toFixed(2) + '" y2="' + (100 + k * r2).toFixed(2) + '" class="' + (h ? 'c-h' : 'c-m') + '"/>';
    }
    o += '<g data-k="h"><line x1="100" y1="108" x2="100" y2="52" class="c-hh"/></g>' +
      '<g data-k="m"><line x1="100" y1="110" x2="100" y2="26" class="c-mh"/></g>' +
      '<g data-k="s"><line x1="100" y1="118" x2="100" y2="18" class="c-sh"/><circle cx="100" cy="100" r="3" class="c-pin"/></g>';
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' + o + '</svg>';
  }
  var clockBox = $('#clocks');
  clockBox.innerHTML = cities.map(function (c, i) {
    return '<figure class="h-clock reveal" data-tz="' + c[1] + '">' +
      '<div class="h-clock-dial">' + clockSVG() + '</div>' +
      '<figcaption><span class="label brass">' + pad2(i + 1) + '</span><span class="h-clock-city display">' + esc(c[0]) + '</span>' +
      '<span class="label h-clock-read"><time class="h-clock-t">--:--</time> <span class="h-clock-z"></span></span></figcaption>' +
    '</figure>';
  }).join('');

  (function clocks() {
    var items = $$('.h-clock', clockBox).map(function (el) {
      return { el: el, tz: el.dataset.tz, h: $('[data-k="h"]', el), m: $('[data-k="m"]', el), s: $('[data-k="s"]', el), t: $('.h-clock-t', el), z: $('.h-clock-z', el), off: 0, day: '' };
    });
    var fmt = {};
    function offsets() {
      var now = Date.now(), base = Math.floor(now / 1000) * 1000;
      items.forEach(function (it) {
        try {
          var f = fmt[it.tz] || (fmt[it.tz] = new Intl.DateTimeFormat('en-US', { timeZone: it.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' }));
          var p = {}; f.formatToParts(new Date(base)).forEach(function (x) { p[x.type] = x.value; });
          var local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
          it.off = Math.round((local - base) / 60000);
          it.day = p.weekday;
        } catch (e) { it.off = 0; }
        var o = it.off, sign = o < 0 ? '−' : '+', ao = Math.abs(o);
        it.z.textContent = it.day + ' · GMT' + (o === 0 ? '' : sign + Math.floor(ao / 60) + (ao % 60 ? ':' + pad2(ao % 60) : ''));
      });
    }
    offsets();
    setInterval(offsets, 30000);
    var lastSec = -1, running = false;
    function frame() {
      if (!running) return;
      var now = Date.now(), sec = Math.floor(now / 1000);
      items.forEach(function (it) {
        var d = new Date(now + it.off * 60000);
        var s = d.getUTCSeconds() + (REDUCE ? 0 : d.getUTCMilliseconds() / 1000), m = d.getUTCMinutes() + s / 60, h = (d.getUTCHours() % 12) + m / 60;
        it.h.setAttribute('transform', 'rotate(' + (h * 30).toFixed(2) + ' 100 100)');
        it.m.setAttribute('transform', 'rotate(' + (m * 6).toFixed(2) + ' 100 100)');
        it.s.setAttribute('transform', 'rotate(' + (s * 6).toFixed(2) + ' 100 100)');
        if (sec !== lastSec) {
          var H = d.getUTCHours();
          it.t.textContent = pad2(H) + ':' + pad2(d.getUTCMinutes());
          it.el.classList.toggle('is-night', H < 7 || H >= 19);
        }
      });
      lastSec = sec;
      if (REDUCE) setTimeout(frame, 1000); else requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; frame(); } }
    if (!HAS_IO) { start(); return; }
    start(); // paint once so the faces are right before they scroll in
    running = false;
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) start(); else running = false; }).observe(clockBox);
  })();

  var hours = $('#conc-hours');
  if (hours) hours.textContent = [SITE.hours, SITE.email].filter(Boolean).join(' · ');

  /* ================= wire up ================= */
  A.hydrate(document);
  A.reveal(document);
  A.rails(document);
})();

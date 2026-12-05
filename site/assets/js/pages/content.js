/*
 * Shared helpers for the content and account pages (about, collections,
 * contact, credits, bag, wishlist): live clocks, catalogue facts, site
 * settings, the FAQ accordion and a scroll-spy. Load after app.js.
 */
(function (global) {
  'use strict';
  var SITE = global.SITE || {};
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- time ---------------- */
  var fmts = {};
  function parts(d, tz) {
    if (!tz) return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    try {
      var f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }));
      var o = {};
      f.formatToParts(d).forEach(function (p) { o[p.type] = +p.value; });
      return { h: o.hour % 24, m: o.minute, s: o.second };
    } catch (e) { return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() }; }
  }
  // minutes east of Greenwich for a time zone (or the visitor's own zone)
  function offsetMin(tz, d) {
    d = d || new Date();
    if (!tz) return -d.getTimezoneOffset();
    var p = parts(d, tz), u = d.getUTCHours() * 60 + d.getUTCMinutes(), l = p.h * 60 + p.m, diff = l - u;
    if (diff > 840) diff -= 1440;
    if (diff < -720) diff += 1440;
    return diff;
  }
  function utcLabel(mins) {
    if (!mins) return 'UTC±0';
    var a = Math.abs(mins), h = Math.floor(a / 60), m = a % 60;
    return 'UTC' + (mins < 0 ? '−' : '+') + h + (m ? ':' + pad(m) : '');
  }
  function zoneName() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }

  // [data-cx-clock] shows a time: data-cx-clock="" for local time or an IANA zone; data-fmt="hm" drops seconds.
  // [data-face] is an analog SVG with [data-h] [data-m] [data-s] hands rotating about 50,50.
  function tick() {
    var d = new Date();
    $$('[data-cx-clock]').forEach(function (el) {
      var p = parts(d, el.dataset.cxClock || null);
      el.textContent = pad(p.h) + ':' + pad(p.m) + (el.dataset.fmt === 'hm' ? '' : ':' + pad(p.s));
    });
    $$('[data-utc]').forEach(function (el) { el.textContent = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); });
    $$('[data-face]').forEach(function (svg) {
      var p = parts(d, svg.dataset.face || null), set = function (sel, deg) {
        var g = svg.querySelector(sel); if (g) g.setAttribute('transform', 'rotate(' + deg.toFixed(1) + ' 50 50)');
      };
      set('[data-h]', ((p.h % 12) + p.m / 60) * 30);
      set('[data-m]', (p.m + p.s / 60) * 6);
      set('[data-s]', p.s * 6);
      var night = p.h < 7 || p.h >= 19;
      var card = svg.closest('[data-city]');
      if (card) card.classList.toggle('is-night', night);
    });
  }
  var started = false;
  function startClocks() {
    if (started) { tick(); return; }
    started = true;
    tick();
    setTimeout(function () { tick(); setInterval(tick, 1000); }, 1000 - new Date().getMilliseconds());
  }
  function face(tz) {
    var ticks = '';
    for (var i = 0; i < 12; i++) ticks += '<line x1="50" y1="' + (i % 3 ? 7 : 5) + '" x2="50" y2="' + (i % 3 ? 10 : 13) + '" transform="rotate(' + i * 30 + ' 50 50)"/>';
    return '<svg class="cx-face" viewBox="0 0 100 100" aria-hidden="true" data-face="' + (tz || '') + '">' +
      '<circle class="rim" cx="50" cy="50" r="48.5"/><g class="ticks">' + ticks + '</g>' +
      '<g data-h><line class="hh" x1="50" y1="54" x2="50" y2="27"/></g>' +
      '<g data-m><line class="mh" x1="50" y1="56" x2="50" y2="14"/></g>' +
      '<g data-s><line class="sh" x1="50" y1="60" x2="50" y2="10"/></g>' +
      '<circle class="pin" cx="50" cy="50" r="2.2"/></svg>';
  }

  /* ---------------- catalogue facts & site settings ---------------- */
  function count(n) { return n < 10 ? '0' + n : String(n); }
  function facts(el, list) {
    var C = global.Catalog;
    list = list || [['Houses', C.brands.length], ['Collections', C.collections.length], ['References', C.all.length]];
    el.innerHTML = list.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + (typeof f[1] === 'number' ? count(f[1]) : f[1]) + '</dd></div>'; }).join('');
  }
  function fillSite(root) {
    $$('[data-site]', root).forEach(function (el) {
      var v = SITE[el.dataset.site];
      if (v != null && v !== '') el.textContent = v;
    });
  }

  /* ---------------- accordion ---------------- */
  // items: [[question, answer], ...]; the first opens by default.
  function accordion(el, items, prefix) {
    var esc = global.App.esc;
    prefix = prefix || 'acc';
    el.innerHTML = items.map(function (f, i) {
      var id = prefix + '-' + (i + 1), open = i === 0;
      return '<div class="cx-acc-item' + (open ? ' open' : '') + '">' +
        '<h3 class="cx-acc-q"><button type="button" id="' + id + '-q" aria-expanded="' + open + '" aria-controls="' + id + '">' +
          '<span class="n">' + count(i + 1) + '</span><span class="q">' + esc(f[0]) + '</span><span class="ic" aria-hidden="true"></span></button></h3>' +
        '<div class="cx-acc-a" id="' + id + '" role="region" aria-labelledby="' + id + '-q"' + (open ? '' : ' hidden') + '><p>' + esc(f[1]) + '</p></div></div>';
    }).join('');
    $$('.cx-acc-q button', el).forEach(function (b) {
      b.addEventListener('click', function () {
        var item = b.closest('.cx-acc-item'), panel = document.getElementById(b.getAttribute('aria-controls'));
        var open = !item.classList.contains('open');
        item.classList.toggle('open', open);
        b.setAttribute('aria-expanded', open);
        panel.hidden = !open;
      });
    });
  }

  /* ---------------- scroll spy ---------------- */
  // marks the link in nav whose section is in view with .is-active
  function spy(nav, sections, onChange) {
    if (!('IntersectionObserver' in global)) return;
    var current = null;
    var ob = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        current = e.target.id;
        $$('a', nav).forEach(function (a) {
          var on = a.getAttribute('href') === '#' + current;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        if (onChange) onChange(current);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { ob.observe(s); });
  }

  function scrollToHash() {
    if (!location.hash) return;
    var t = null;
    try { t = document.querySelector(location.hash); } catch (e) { return; }
    if (!t) return;
    // jump instantly (html has scroll-behavior: smooth), then once more after fonts and drawings settle
    var go = function () { t.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    setTimeout(go, 60);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(go, 120); });
  }

  global.Content = {
    pad: pad, parts: parts, offsetMin: offsetMin, utcLabel: utcLabel, zoneName: zoneName, face: face,
    startClocks: startClocks, tick: tick, count: count, facts: facts, fillSite: fillSite,
    accordion: accordion, spy: spy, scrollToHash: scrollToHash, reduce: reduce
  };
})(window);

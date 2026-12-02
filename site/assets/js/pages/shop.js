(function () {
  'use strict';
  var A = window.App, C = window.Catalog, esc = A.esc, $ = A.$, $$ = A.$$;
  var PAGE = 24;

  /* ---------------- state from URL ---------------- */
  var params = new URLSearchParams(location.search);
  function list(k) { var v = params.get(k); return v ? v.split(',').filter(Boolean) : []; }
  var state = {
    brand: list('brand'),
    collection: list('collection'),
    status: list('status'),
    style: list('style'),
    metal: list('metal'),
    dial: list('dial'),
    size: list('size'),
    tag: params.get('tag') || '',
    q: params.get('q') || '',
    min: params.get('min') ? +params.get('min') : null,
    max: params.get('max') ? +params.get('max') : null,
    sort: params.get('sort') || 'featured'
  };
  var shown = PAGE;

  var GROUPS = [
    { key: 'brand', label: 'Brand', options: C.brands.map(function (b) { return [b.slug, b.name]; }), get: function (w) { return w.brand; } },
    { key: 'collection', label: 'Collection', grouped: true, options: C.collections.map(function (c) { return [c.slug, c.name, c.brand]; }), get: function (w) { return w.collection; } },
    { key: 'status', label: 'Availability', options: [['current', 'Current production'], ['discontinued', 'Discontinued'], ['vintage', 'Vintage']], get: function (w) { return w.status; } },
    { key: 'style', label: 'Style', options: Object.keys(C.styleLabels).map(function (k) { return [k, C.styleLabels[k]]; }), get: function (w) { return w.style; } },
    { key: 'metal', label: 'Material', options: Object.keys(C.materialLabels).map(function (k) { return [k, C.materialLabels[k]]; }), get: function (w) { return w.family; } },
    { key: 'dial', label: 'Dial colour', type: 'swatch', options: Object.keys(C.dialLabels).map(function (k) { return [k, C.dialLabels[k]]; }), get: function (w) { return w.dialKey; } },
    { key: 'size', label: 'Case size', type: 'chip', options: C.sizeBuckets.map(function (b) { return [b[0], b[1]]; }), get: function (w) { return w.sizeKey; } }
  ];
  var CLOSED = { style: 1, dial: 1 };

  /* ---------------- filtering ---------------- */
  var qCache = {};
  function qHit(w) {
    if (!state.q) return true;
    if (!qCache[state.q]) { qCache[state.q] = {}; A.search(state.q).forEach(function (x) { qCache[state.q][x.id] = 1; }); }
    return !!qCache[state.q][w.id];
  }
  function pass(w, except) {
    for (var i = 0; i < GROUPS.length; i++) {
      var g = GROUPS[i];
      if (g.key === except) continue;
      var sel = state[g.key];
      if (sel.length && sel.indexOf(g.get(w)) === -1) return false;
    }
    if (state.tag && !(w.tags && w.tags.indexOf(state.tag) > -1)) return false;
    if (state.min != null && (w.price == null || w.price < state.min)) return false;
    if (state.max != null && (w.price == null || w.price > state.max)) return false;
    return qHit(w);
  }

  var order = {};
  C.all.forEach(function (w, i) { order[w.id] = i; });
  var BRAND_MIX = {};
  C.brands.forEach(function (b, i) { BRAND_MIX[b.slug] = i; });
  function score(w) {
    var t = w.tags || [], s = 0;
    if (t.indexOf('featured') > -1) s += 4;
    if (t.indexOf('bestseller') > -1) s += 3;
    if (t.indexOf('new') > -1) s += 2;
    if (A.photosOf(w).length) s += 1;
    return s;
  }
  // featured: best first, interleaving brands so no single house floods the top of the page
  function featuredSort(list) {
    var seen = {};
    return list.slice().sort(function (a, b) { return score(b) - score(a) || order[a.id] - order[b.id]; })
      .map(function (w) { var n = seen[w.brand] = (seen[w.brand] || 0) + 1; return { w: w, k: n * 10 + BRAND_MIX[w.brand] - score(w) * 3 }; })
      .sort(function (a, b) { return a.k - b.k; })
      .map(function (x) { return x.w; });
  }
  var SORTS = {
    'price-asc': function (a, b) { return (a.price == null ? 1e12 : a.price) - (b.price == null ? 1e12 : b.price); },
    'price-desc': function (a, b) { return (b.price == null ? -1 : b.price) - (a.price == null ? -1 : a.price); },
    newest: function (a, b) { return b.year - a.year || order[a.id] - order[b.id]; },
    oldest: function (a, b) { return a.year - b.year || order[a.id] - order[b.id]; },
    ref: function (a, b) { return a.ref.localeCompare(b.ref, 'en', { numeric: true }); }
  };

  /* ---------------- filter UI ---------------- */
  function optionHTML(g, o) {
    var id = 'f-' + g.key + '-' + String(o[0]).replace(/\W/g, '');
    var checked = state[g.key].indexOf(o[0]) > -1 ? ' checked' : '';
    if (g.type === 'swatch') return '<label class="swatch" data-opt="' + esc(o[0]) + '"><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '><i style="background:' + C.dialSwatch[o[0]] + '"></i>' + esc(o[1].split(' / ')[0]) + '</label>';
    if (g.type === 'chip') return '<label class="chip" data-opt="' + esc(o[0]) + '"><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '>' + esc(o[1]) + '</label>';
    return '<label class="check" data-opt="' + esc(o[0]) + '"' + (o[2] ? ' data-brand="' + esc(o[2]) + '"' : '') + '><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '>' + esc(o[1]) + '<span class="n"></span></label>';
  }
  function buildFilters() {
    var html = '<div class="f-head"><h3>Filter</h3><button class="close-x" data-fclose aria-label="Close filters">' + A.I.close + '</button></div>';
    GROUPS.forEach(function (g) {
      var closed = CLOSED[g.key] && !state[g.key].length;
      html += '<div class="fgroup' + (closed ? ' closed' : '') + '" data-group="' + g.key + '"><button type="button" aria-expanded="' + !closed + '">' + g.label + A.I.chev + '</button><div class="fbody">';
      if (g.type === 'swatch') html += '<div class="swatches">';
      if (g.type === 'chip') html += '<div class="sizes">';
      if (g.grouped) {
        C.brands.forEach(function (b) {
          html += '<div class="fsub" data-brand-block="' + b.slug + '"><span class="fsub-h">' + esc(b.name) + '</span>';
          g.options.filter(function (o) { return o[2] === b.slug; }).forEach(function (o) { html += optionHTML(g, o); });
          html += '</div>';
        });
      } else {
        g.options.forEach(function (o) { html += optionHTML(g, o); });
      }
      if (g.type) html += '</div>';
      html += '</div></div>';
    });
    html += '<div class="fgroup" data-group="price"><button type="button" aria-expanded="true">Price' + A.I.chev + '</button><div class="fbody"><div class="range-row">' +
      '<label class="sr-only" for="pmin">Minimum price</label><input id="pmin" type="number" inputmode="numeric" min="0" step="500" placeholder="Min $" value="' + (state.min != null ? state.min : '') + '">' +
      '<span aria-hidden="true">&ndash;</span><label class="sr-only" for="pmax">Maximum price</label><input id="pmax" type="number" inputmode="numeric" min="0" step="500" placeholder="Max $" value="' + (state.max != null ? state.max : '') + '"></div>' +
      '<p class="form-note" style="margin-top:10px">Watches priced on request are hidden when a price range is set.</p></div></div>';
    html += '<div class="mobile-only" style="padding-top:20px"><button class="btn block" data-fclose id="f-apply">Show results</button></div>';
    $('#filters').innerHTML = html;
  }

  function updateCounts() {
    GROUPS.forEach(function (g) {
      var counts = {};
      C.all.forEach(function (w) { if (pass(w, g.key)) { var v = g.get(w); counts[v] = (counts[v] || 0) + 1; } });
      $$('[data-group="' + g.key + '"] [data-opt]').forEach(function (el) {
        var n = counts[el.dataset.opt] || 0;
        var nEl = el.querySelector('.n');
        if (nEl) nEl.textContent = n;
        var checked = el.querySelector('input').checked;
        el.style.opacity = n || checked ? '' : '.4';
      });
    });
    // only show the collections of the selected brands
    $$('[data-brand-block]').forEach(function (blk) {
      blk.hidden = state.brand.length > 0 && state.brand.indexOf(blk.dataset.brandBlock) === -1 && !$$('input:checked', blk).length;
    });
  }

  /* ---------------- results ---------------- */
  var results = [];
  function apply(resetPage) {
    if (resetPage) shown = PAGE;
    results = C.all.filter(function (w) { return pass(w); });
    results = state.sort === 'featured' || !SORTS[state.sort] ? featuredSort(results) : results.sort(SORTS[state.sort]);
    var grid = $('#grid');
    if (!results.length) {
      grid.innerHTML = '';
      $('#empty').hidden = false;
    } else {
      $('#empty').hidden = true;
      grid.innerHTML = results.slice(0, shown).map(A.card).join('');
      A.hydrate(grid);
    }
    $('#count').innerHTML = '<strong>' + results.length + '</strong> watch' + (results.length === 1 ? '' : 'es');
    var lm = $('#load-more');
    if (results.length > shown) {
      lm.hidden = false;
      $('#lm-text').textContent = 'Showing ' + Math.min(shown, results.length) + ' of ' + results.length;
      $('#lm-bar').style.width = (Math.min(shown, results.length) / results.length * 100) + '%';
    } else lm.hidden = true;
    $('#f-apply').textContent = 'Show ' + results.length + ' result' + (results.length === 1 ? '' : 's');
    updateCounts();
    chips();
    heading();
    sync();
  }

  function chips() {
    var out = [];
    GROUPS.forEach(function (g) {
      state[g.key].forEach(function (v) {
        var o = g.options.filter(function (x) { return x[0] === v; })[0];
        out.push('<button data-chip="' + g.key + '" data-v="' + esc(v) + '">' + esc(o ? o[1] : v) + '</button>');
      });
    });
    if (state.tag) out.push('<button data-chip="tag">' + (state.tag === 'new' ? 'New releases' : esc(state.tag)) + '</button>');
    if (state.q) out.push('<button data-chip="q">“' + esc(state.q) + '”</button>');
    if (state.min != null || state.max != null) out.push('<button data-chip="price">' + (state.min != null ? A.price(state.min) : '$0') + ' – ' + (state.max != null ? A.price(state.max) : 'any') + '</button>');
    if (out.length > 1) out.push('<button class="clear" data-chip="all">Clear all</button>');
    $('#active').innerHTML = out.join('');
  }

  function heading() {
    var title = 'All watches', eyebrow = 'Six houses · one catalogue', lede = 'Every reference we offer from Rolex, Audemars Piguet, Richard Mille, Omega, Panerai and TAG Heuer, from current production to collectable vintage. Filter by brand, collection, material, dial or size.';
    var crumbs = [];
    if (state.collection.length === 1 && !state.q) {
      var c = C.collection(state.collection[0]), b = C.brand(c.brand);
      title = c.name; eyebrow = b.name + ' · since ' + c.since; lede = c.blurb;
      crumbs = [[b.name, A.shopUrl({ brand: b.slug })], [c.name]];
    } else if (state.brand.length === 1 && !state.q) {
      var br = C.brand(state.brand[0]);
      title = br.name; eyebrow = 'Since ' + br.since + ' · ' + br.origin; lede = br.blurb;
      crumbs = [[br.name]];
    } else if (state.status.length === 1 && state.status[0] === 'vintage') {
      title = 'Vintage'; eyebrow = 'Collectables'; lede = 'Gilt dials, patinated lume and the references that built the legends, from the Paul Newman Daytona to the first Royal Oak. Each vintage watch is documented individually; ask our concierge for detailed photographs and provenance.';
    } else if (state.status.length === 1 && state.status[0] === 'discontinued') {
      title = 'Discontinued'; eyebrow = 'Recently retired'; lede = 'References no longer in production, from the Hulk and the Jumbo 15202ST to the Milgauss and the Le Mans Daytona.';
    } else if (state.status.length === 1 && state.status[0] === 'current') {
      title = 'Current catalogue'; eyebrow = 'In production'; lede = 'The current ranges of all six houses, unworn and ready to ship.';
    } else if (state.tag === 'new') {
      title = 'New releases'; eyebrow = 'Novelties 2025 – 2026'; lede = 'The Rolex Land-Dweller and 2026 novelties, alongside the latest from Omega, Panerai and the other houses.';
    } else if (state.style.length === 1) {
      title = C.styleLabels[state.style[0]]; eyebrow = 'Shop by style';
    } else if (state.metal.length === 1) {
      title = C.materialLabels[state.metal[0]]; eyebrow = 'Shop by material';
    }
    if (state.q) { title = 'Results for “' + state.q + '”'; eyebrow = 'Search'; crumbs = []; }
    $('#ph-title').textContent = title;
    $('#ph-eyebrow').textContent = eyebrow;
    $('#ph-lede').textContent = lede;
    var cr = '<a href="index.html">Home</a><span aria-hidden="true">/</span><a href="shop.html">Watches</a>';
    if (crumbs.length) crumbs.forEach(function (c2, i) { cr += '<span aria-hidden="true">/</span>' + (c2[1] && i < crumbs.length - 1 ? '<a href="' + c2[1] + '">' + esc(c2[0]) + '</a>' : '<span>' + esc(c2[0]) + '</span>'); });
    else if (title !== 'All watches') cr += '<span aria-hidden="true">/</span><span>' + esc(title) + '</span>';
    $('#crumbs').innerHTML = cr;
    document.title = title + ' | ' + window.SITE.name;
  }

  function sync() {
    var p = new URLSearchParams();
    GROUPS.forEach(function (g) { if (state[g.key].length) p.set(g.key, state[g.key].join(',')); });
    if (state.tag) p.set('tag', state.tag);
    if (state.q) p.set('q', state.q);
    if (state.min != null) p.set('min', state.min);
    if (state.max != null) p.set('max', state.max);
    if (state.sort !== 'featured') p.set('sort', state.sort);
    var s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('#filters').addEventListener('change', function (e) {
      var g = e.target.closest('[data-group]');
      if (!g) return;
      var key = g.dataset.group;
      if (key === 'price') {
        var mn = $('#pmin').value, mx = $('#pmax').value;
        state.min = mn === '' ? null : +mn; state.max = mx === '' ? null : +mx;
      } else {
        state[key] = $$('input:checked', g).map(function (i) { return i.value; });
        if (key === 'brand' && state.brand.length) {
          // drop collections that no longer belong to a selected brand
          state.collection = state.collection.filter(function (c) { return state.brand.indexOf(C.collection(c).brand) > -1; });
          $$('[data-group="collection"] input').forEach(function (i) { i.checked = state.collection.indexOf(i.value) > -1; });
        }
      }
      apply(true);
    });
    $('#filters').addEventListener('click', function (e) {
      var b = e.target.closest('.fgroup > button');
      if (b) { var g = b.parentNode; g.classList.toggle('closed'); b.setAttribute('aria-expanded', !g.classList.contains('closed')); }
      if (e.target.closest('[data-fclose]')) { $('#filters').classList.remove('open'); document.body.classList.remove('locked'); }
    });
    $('#active').addEventListener('click', function (e) {
      var b = e.target.closest('[data-chip]');
      if (!b) return;
      var k = b.dataset.chip;
      if (k === 'all') { GROUPS.forEach(function (g) { state[g.key] = []; }); state.tag = ''; state.q = ''; state.min = state.max = null; $('#qs').value = ''; }
      else if (k === 'tag') state.tag = '';
      else if (k === 'q') { state.q = ''; $('#qs').value = ''; }
      else if (k === 'price') { state.min = state.max = null; }
      else { var v = b.dataset.v; state[k] = state[k].filter(function (x) { return x !== v; }); }
      buildFilters(); apply(true);
    });
    $('#sort').value = state.sort;
    $('#sort').addEventListener('change', function () { state.sort = this.value; apply(true); });
    var qs = $('#qs'), t;
    qs.value = state.q;
    qs.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = qs.value.trim(); apply(true); }, 160); });
    $('#lm-btn').addEventListener('click', function () {
      var before = shown;
      shown += PAGE; apply(false);
      var next = $$('#grid .card')[before];
      if (next) next.querySelector('a').focus({ preventScroll: true });
    });
    $('#ftoggle').addEventListener('click', function () { $('#filters').classList.add('open'); document.body.classList.add('locked'); });
  }

  buildFilters();
  bind();
  apply(true);
})();

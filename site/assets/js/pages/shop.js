(function () {
  'use strict';
  var A = window.App, C = window.Catalog, esc = A.esc, $ = A.$, $$ = A.$$;
  var PAGE = 24;

  /* ---------------- state from URL ---------------- */
  var params = new URLSearchParams(location.search);
  function list(k) { var v = params.get(k); return v ? v.split(',').filter(Boolean) : []; }
  var state = {
    collection: list('collection'),
    status: list('status'),
    metal: list('metal'),
    dial: list('dial'),
    size: list('size').map(Number),
    cat: list('cat'),
    tag: params.get('tag') || '',
    q: params.get('q') || '',
    min: params.get('min') ? +params.get('min') : null,
    max: params.get('max') ? +params.get('max') : null,
    sort: params.get('sort') || 'featured'
  };
  var shown = PAGE;

  var GROUPS = [
    { key: 'collection', label: 'Collection', options: C.collections.map(function (c) { return [c.slug, c.name]; }), get: function (w) { return w.collection; } },
    { key: 'status', label: 'Availability', options: [['current', 'Current production'], ['discontinued', 'Discontinued'], ['vintage', 'Vintage']], get: function (w) { return w.status; } },
    { key: 'cat', label: 'Category', options: [['Professional', 'Professional'], ['Classic', 'Classic']], get: function (w) { return (C.collection(w.collection) || {}).cat; }, closed: true },
    { key: 'metal', label: 'Material', options: Object.keys(C.materialLabels).map(function (k) { return [k, C.materialLabels[k]]; }), get: function (w) { return w.metalKey; } },
    { key: 'dial', label: 'Dial colour', type: 'swatch', options: Object.keys(C.dialLabels).map(function (k) { return [k, C.dialLabels[k]]; }), get: function (w) { return w.dialKey; } },
    { key: 'size', label: 'Case size', type: 'chip', options: uniqueSizes().map(function (s) { return [s, s + ' mm']; }), get: function (w) { return w.size; } }
  ];
  function uniqueSizes() {
    var s = {};
    C.all.forEach(function (w) { s[w.size] = 1; });
    return Object.keys(s).map(Number).sort(function (a, b) { return a - b; });
  }

  /* ---------------- filtering ---------------- */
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
    if (state.q) {
      var hit = A.search(state.q);
      if (hit.indexOf(w) === -1) return false;
    }
    return true;
  }
  var searchCache = {};
  var origSearch = A.search;
  A.search = function (q) { return searchCache[q] || (searchCache[q] = origSearch(q)); };

  var order = {};
  C.all.forEach(function (w, i) { order[w.id] = i; });
  function score(w) {
    var t = w.tags || [], s = 0;
    if (t.indexOf('featured') > -1) s += 4;
    if (t.indexOf('bestseller') > -1) s += 3;
    if (t.indexOf('new') > -1) s += 2;
    return s;
  }
  var SORTS = {
    featured: function (a, b) { return score(b) - score(a) || order[a.id] - order[b.id]; },
    'price-asc': function (a, b) { return (a.price == null ? 1e12 : a.price) - (b.price == null ? 1e12 : b.price); },
    'price-desc': function (a, b) { return (b.price == null ? 1e12 : b.price) - (a.price == null ? 1e12 : a.price); },
    newest: function (a, b) { return b.year - a.year || order[a.id] - order[b.id]; },
    oldest: function (a, b) { return a.year - b.year || order[a.id] - order[b.id]; },
    ref: function (a, b) { return a.ref.localeCompare(b.ref, 'en', { numeric: true }); }
  };

  /* ---------------- filter UI ---------------- */
  function buildFilters() {
    var html = '<div class="f-head"><h3>Filter</h3><button class="close-x" data-fclose aria-label="Close filters">' + A.I.close + '</button></div>';
    GROUPS.forEach(function (g) {
      html += '<div class="fgroup' + (g.closed && !state[g.key].length ? ' closed' : '') + '" data-group="' + g.key + '"><button type="button" aria-expanded="' + !(g.closed && !state[g.key].length) + '">' + g.label + A.I.chev + '</button><div class="fbody">';
      if (g.type === 'swatch') html += '<div class="swatches">';
      if (g.type === 'chip') html += '<div class="sizes">';
      g.options.forEach(function (o) {
        var id = 'f-' + g.key + '-' + String(o[0]).replace(/\W/g, '');
        var checked = state[g.key].indexOf(o[0]) > -1 ? ' checked' : '';
        if (g.type === 'swatch') {
          html += '<label class="swatch" data-opt="' + esc(o[0]) + '"><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '><i style="background:' + C.dialSwatch[o[0]] + '"></i>' + esc(o[1].split(' / ')[0]) + '</label>';
        } else if (g.type === 'chip') {
          html += '<label class="chip" data-opt="' + esc(o[0]) + '"><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '>' + esc(o[1]) + '</label>';
        } else {
          html += '<label class="check" data-opt="' + esc(o[0]) + '"><input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '>' + esc(o[1]) + '<span class="n"></span></label>';
        }
      });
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
        var raw = el.dataset.opt, v = g.key === 'size' ? +raw : raw;
        var n = counts[v] || 0;
        var nEl = el.querySelector('.n');
        if (nEl) nEl.textContent = n;
        var checked = el.querySelector('input').checked;
        el.style.opacity = n || checked ? '' : '.4';
      });
    });
  }

  /* ---------------- results ---------------- */
  var results = [];
  function apply(resetPage) {
    if (resetPage) shown = PAGE;
    results = C.all.filter(function (w) { return pass(w); }).sort(SORTS[state.sort] || SORTS.featured);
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
    var title = 'All watches', eyebrow = 'The complete catalogue', lede = 'Every reference we offer, from current production to the collectable vintage icons. Filter by collection, material, dial or size.';
    if (state.collection.length === 1 && !state.q) {
      var c = C.collection(state.collection[0]);
      title = c.name; eyebrow = c.cat + ' · since ' + c.since; lede = c.blurb;
    } else if (state.status.length === 1 && state.status[0] === 'vintage') {
      title = 'Vintage'; eyebrow = 'Collectables'; lede = 'Gilt dials, patinated lume and the references that built the legend. Each vintage watch is documented individually; ask our concierge for detailed photographs and provenance.';
    } else if (state.status.length === 1 && state.status[0] === 'discontinued') {
      title = 'Discontinued'; eyebrow = 'Recently retired'; lede = 'References no longer in production, from the Hulk and the Batman on Oyster to the Milgauss and the Le Mans Daytona.';
    } else if (state.status.length === 1 && state.status[0] === 'current') {
      title = 'Current catalogue'; eyebrow = 'In production'; lede = 'The current range, unworn and ready to ship.';
    } else if (state.tag === 'new') {
      title = 'New releases'; eyebrow = 'Novelties 2025 – 2026'; lede = 'The Land-Dweller, the 2026 Yacht-Master II, the 100 Years Oyster Perpetual and the latest dials and materials.';
    } else if (state.metal.length === 1) {
      title = C.materialLabels[state.metal[0]]; eyebrow = 'Shop by material';
    } else if (state.cat.length === 1) {
      title = state.cat[0] + ' watches'; eyebrow = 'Shop by category';
    }
    if (state.q) { title = 'Results for “' + state.q + '”'; eyebrow = 'Search'; }
    $('#ph-title').textContent = title;
    $('#ph-eyebrow').textContent = eyebrow;
    $('#ph-lede').textContent = lede;
    $('#ph-crumb').textContent = title;
    document.title = title + ' | ' + window.SITE.name;
  }

  function sync() {
    var p = new URLSearchParams();
    ['collection', 'status', 'cat', 'metal', 'dial', 'size'].forEach(function (k) { if (state[k].length) p.set(k, state[k].join(',')); });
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
        state[key] = $$('input:checked', g).map(function (i) { return key === 'size' ? +i.value : i.value; });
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
      else { var v = k === 'size' ? +b.dataset.v : b.dataset.v; state[k] = state[k].filter(function (x) { return x !== v; }); }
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

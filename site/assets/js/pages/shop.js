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
    var input = '<input type="checkbox" id="' + id + '" value="' + esc(o[0]) + '"' + checked + '>';
    if (g.type === 'swatch') return '<label class="cx-check" data-opt="' + esc(o[0]) + '">' + input + '<i style="background:' + C.dialSwatch[o[0]] + '"></i>' + esc(o[1].split(' / ')[0]) + '<span class="n"></span></label>';
    if (g.type === 'chip') return '<label class="cx-size" data-opt="' + esc(o[0]) + '">' + input + esc(o[1]) + '</label>';
    return '<label class="cx-check" data-opt="' + esc(o[0]) + '"' + (o[2] ? ' data-brand="' + esc(o[2]) + '"' : '') + '>' + input + esc(o[1]) + '<span class="n"></span></label>';
  }
  function buildFilters() {
    var html = '<div class="cx-fhead"><h2 id="f-title">Refine</h2><button type="button" class="cx-reset" id="f-reset" hidden>Reset all</button><button type="button" class="cx-fclose" data-fclose aria-label="Close filters">' + A.I.close + '</button></div><div class="cx-fscroll">';
    GROUPS.forEach(function (g) {
      var closed = CLOSED[g.key] && !state[g.key].length;
      var bid = 'fg-' + g.key;
      html += '<div class="cx-group' + (closed ? ' closed' : '') + '" data-group="' + g.key + '"><button type="button" aria-expanded="' + !closed + '" aria-controls="' + bid + '">' + g.label + '<span class="cx-sel"></span><i aria-hidden="true"></i></button><div class="cx-gbody" id="' + bid + '">';
      if (g.type === 'swatch') html += '<div class="cx-swatches">';
      if (g.type === 'chip') html += '<div class="cx-sizes">';
      if (g.grouped) {
        C.brands.forEach(function (b) {
          html += '<div class="cx-sub" data-brand-block="' + b.slug + '"><span class="cx-sub-h">' + esc(b.name) + '</span>';
          g.options.filter(function (o) { return o[2] === b.slug; }).forEach(function (o) { html += optionHTML(g, o); });
          html += '</div>';
        });
      } else {
        g.options.forEach(function (o) { html += optionHTML(g, o); });
      }
      if (g.type) html += '</div>';
      html += '</div></div>';
    });
    html += '<div class="cx-group" data-group="price"><button type="button" aria-expanded="true" aria-controls="fg-price">Price<span class="cx-sel"></span><i aria-hidden="true"></i></button><div class="cx-gbody" id="fg-price"><div class="cx-range">' +
      '<label class="sr-only" for="pmin">Minimum price</label><input id="pmin" type="number" inputmode="numeric" min="0" step="500" placeholder="Min $" value="' + (state.min != null ? state.min : '') + '">' +
      '<span aria-hidden="true">to</span><label class="sr-only" for="pmax">Maximum price</label><input id="pmax" type="number" inputmode="numeric" min="0" step="500" placeholder="Max $" value="' + (state.max != null ? state.max : '') + '"></div>' +
      '<p class="cx-note">Watches priced on request are hidden when a price range is set.</p></div></div>';
    html += '</div><div class="cx-ffoot"><button type="button" data-fclose id="f-apply">Show results</button></div>';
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
        el.classList.toggle('is-empty', !n && !checked);
      });
      var sel = $('[data-group="' + g.key + '"] .cx-sel');
      if (sel) sel.textContent = state[g.key].length ? '(' + state[g.key].length + ')' : '';
    });
    var ps = $('[data-group="price"] .cx-sel');
    if (ps) ps.textContent = state.min != null || state.max != null ? '(1)' : '';
    // only show the collections of the selected brands
    $$('[data-brand-block]').forEach(function (blk) {
      blk.hidden = state.brand.length > 0 && state.brand.indexOf(blk.dataset.brandBlock) === -1 && !$$('input:checked', blk).length;
    });
    var n = activeCount();
    $('#fcount').textContent = n ? n : '';
    $('#f-reset').hidden = !n;
  }
  function activeCount() {
    var n = 0;
    GROUPS.forEach(function (g) { n += state[g.key].length; });
    if (state.tag) n++;
    if (state.q) n++;
    if (state.min != null || state.max != null) n++;
    return n;
  }

  /* ---------------- house + collection index ---------------- */
  function indexRows() {
    var oneBrand = state.brand.length === 1 ? state.brand[0] : (state.collection.length === 1 && !state.brand.length ? C.collection(state.collection[0]).brand : null);
    var noneSel = !state.brand.length && !state.collection.length;
    var h = '<a class="cx-pill" href="shop.html" data-house=""' + (noneSel ? ' aria-current="true"' : '') + '>All houses <small>' + C.all.length + '</small></a>';
    C.brands.forEach(function (b) {
      h += '<a class="cx-pill" href="' + A.shopUrl({ brand: b.slug }) + '" data-house="' + b.slug + '"' + (oneBrand === b.slug ? ' aria-current="true"' : '') + '>' + esc(b.name) + ' <small>' + BRAND_N[b.slug] + '</small></a>';
    });
    $('#houses').innerHTML = h;
    var row = $('#colls-row');
    if (!oneBrand) { row.hidden = true; return; }
    var br = C.brand(oneBrand);
    var allOn = !state.collection.length;
    var c = '<a class="cx-pill" href="' + A.shopUrl({ brand: br.slug }) + '" data-house="' + br.slug + '"' + (allOn ? ' aria-current="true"' : '') + '>All ' + esc(br.name) + '</a>';
    C.collectionsOf(br.slug).forEach(function (co) {
      var on = state.collection.length === 1 && state.collection[0] === co.slug;
      c += '<a class="cx-pill" href="' + A.shopUrl({ collection: co.slug }) + '" data-coll="' + co.slug + '"' + (on ? ' aria-current="true"' : '') + '>' + esc(co.name) + ' <small>' + COLL_N[co.slug] + '</small></a>';
    });
    $('#colls-k').textContent = br.name;
    $('#colls').innerHTML = c;
    row.hidden = false;
    var cur = $('#colls [aria-current="true"]');
    if (cur && cur.offsetLeft > $('#colls').clientWidth - 60) $('#colls').scrollLeft = cur.offsetLeft - 40;
  }
  var BRAND_N = {}, COLL_N = {};
  C.all.forEach(function (w) { BRAND_N[w.brand] = (BRAND_N[w.brand] || 0) + 1; COLL_N[w.collection] = (COLL_N[w.collection] || 0) + 1; });

  /* ---------------- view: grid or catalogue list ---------------- */
  var VIEW_KEY = 'mrd.shopView';
  var view = (function () { try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'; } catch (e) { return 'grid'; } })();
  function pad(n) { return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n); }
  function statusCell(w) {
    var word = w.status === 'current' ? 'Current' : w.status === 'vintage' ? 'Vintage' : 'Discontinued';
    var yrs = w.status === 'current' ? 'Since ' + w.year : (w.endYear ? w.year + '–' + w.endYear : 'From ' + w.year);
    return '<span class="cx-status ' + w.status + '"><b>' + word + '</b><span>' + yrs + '</span></span>';
  }
  function row(w, i) {
    var b = A.brandOf(w), c = A.collOf(w);
    return '<a class="cx-row" href="' + A.watchUrl(w) + '" aria-label="' + esc(A.label(w) + ', reference ' + w.ref + ', ' + w.dial + ' dial, ' + A.price(w.price)) + '">' +
      '<span class="cx-lot" aria-hidden="true">No. <b>' + pad(i + 1) + '</b></span>' +
      '<span class="cx-thumb" aria-hidden="true">' + A.placeholder(w, 'dial') + '</span>' +
      '<span class="cx-name"><span class="cx-house">' + esc(b.name) + ' · ' + esc(c.name) + '</span><span class="cx-model">' + esc(w.name) + (w.nickname ? ' <em>' + esc(w.nickname) + '</em>' : '') + '</span></span>' +
      '<span class="cx-ref"><b>' + esc(w.ref) + '</b><span>' + esc(w.sizeLabel || w.size + ' mm') + '</span></span>' +
      '<span class="cx-desc"><span>' + esc(w.dial) + ' dial</span><span>' + esc(w.material) + '</span></span>' +
      statusCell(w) +
      '<span class="cx-price' + (w.price == null ? ' por' : '') + '">' + esc(A.price(w.price)) + '</span>' +
      '<span class="cx-arrow" aria-hidden="true">' + A.I.arrow + '</span>' +
    '</a>';
  }
  var LHEAD = '<div class="cx-lhead" aria-hidden="true"><span>Lot</span><span></span><span>Watch</span><span>Reference</span><span>Dial &amp; case</span><span class="h-status">Status</span><span>Price</span><span></span></div>';
  function setView(v) {
    view = v;
    try { localStorage.setItem(VIEW_KEY, v); } catch (e) { /* storage unavailable */ }
    $$('.cx-views button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v); });
    var g = $('#grid');
    g.className = v === 'list' ? 'cx-list' : 'cx-grid';
  }

  /* ---------------- results ---------------- */
  var results = [];
  function apply(resetPage) {
    if (resetPage) shown = PAGE;
    results = C.all.filter(function (w) { return pass(w); });
    results = state.sort === 'featured' || !SORTS[state.sort] ? featuredSort(results) : results.sort(SORTS[state.sort]);
    render();
    $('#f-apply').textContent = 'Show ' + results.length + ' watch' + (results.length === 1 ? '' : 'es');
    updateCounts();
    indexRows();
    chips();
    heading();
    sync();
  }

  function render() {
    var grid = $('#grid');
    var vis = results.slice(0, shown);
    if (!results.length) {
      grid.innerHTML = '';
      $('#empty').hidden = false;
    } else {
      $('#empty').hidden = true;
      grid.innerHTML = view === 'list' ? LHEAD + vis.map(row).join('') : vis.map(function (w) { return A.card(w); }).join('');
      A.hydrate(grid);
    }
    var n = Math.min(shown, results.length);
    $('#count').innerHTML = results.length ? 'Showing <strong>' + (n === results.length ? 'all ' + n : '1–' + n) + '</strong> of ' + results.length : 'No watches';
    $('#ph-count').textContent = '(' + results.length + ')';
    var lm = $('#load-more');
    if (results.length > shown) {
      lm.hidden = false;
      $('#lm-text').textContent = n + ' of ' + results.length + ' watches';
      $('#lm-bar').style.transform = 'scaleX(' + (n / results.length).toFixed(4) + ')';
    } else lm.hidden = true;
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
    if (state.q) { title = 'Results for “' + state.q + '”'; eyebrow = 'Search the catalogue'; lede = ''; crumbs = []; }
    $('.cx-title').classList.toggle('is-q', !!state.q);
    $('#ph-title').innerHTML = state.q ? 'Results for “<em>' + esc(state.q) + '</em>”' : esc(title);
    $('#ph-eyebrow').textContent = eyebrow;
    $('#ph-lede').textContent = lede;
    var cr = '<a href="index.html">Home</a><span aria-hidden="true">/</span><a href="shop.html">Watches</a>';
    if (crumbs.length) crumbs.forEach(function (c2, i) { cr += '<span aria-hidden="true">/</span>' + (c2[1] && i < crumbs.length - 1 ? '<a href="' + c2[1] + '">' + esc(c2[0]) + '</a>' : '<span>' + esc(c2[0]) + '</span>'); });
    else if (title !== 'All watches') cr += '<span aria-hidden="true">/</span><span>' + esc(title) + '</span>';
    $('#crumbs').innerHTML = cr.replace('<a href="shop.html">Watches</a>', title === 'All watches' && !crumbs.length ? '<span>Watches</span>' : '<a href="shop.html">Watches</a>');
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
  function clearAll() {
    GROUPS.forEach(function (g) { state[g.key] = []; });
    state.tag = ''; state.q = ''; state.min = state.max = null; $('#qs').value = '';
  }
  var lastFocus = null;
  // The drawer is moved to <body> while open so that it stacks above the sticky header
  // (an animated <main> forms its own stacking context), then returned to the sidebar.
  var home = document.createComment('filters'), backT;
  function openFilters() {
    var f = $('#filters'), sc = $('#fscrim');
    lastFocus = document.activeElement;
    clearTimeout(backT);
    if (f.parentNode !== document.body) { f.parentNode.insertBefore(home, f); document.body.appendChild(sc); document.body.appendChild(f); void f.offsetWidth; }
    f.classList.add('open'); $('#fscrim').classList.add('on'); document.body.classList.add('locked');
    $('#ftoggle').setAttribute('aria-expanded', 'true');
    f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'f-title');
    setTimeout(function () { var x = $('#filters [data-fclose]'); if (x) x.focus(); }, 60);
  }
  function closeFilters() {
    var f = $('#filters');
    if (!f.classList.contains('open')) return;
    f.classList.remove('open'); $('#fscrim').classList.remove('on'); document.body.classList.remove('locked');
    $('#ftoggle').setAttribute('aria-expanded', 'false');
    f.removeAttribute('role'); f.removeAttribute('aria-modal');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    backT = setTimeout(putBack, window.innerWidth > 980 ? 0 : 650);
  }
  function putBack() {
    var f = $('#filters');
    if (home.parentNode && !f.classList.contains('open')) { home.parentNode.insertBefore($('#fscrim'), home); home.parentNode.insertBefore(f, home); home.parentNode.removeChild(home); }
  }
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
      var b = e.target.closest('.cx-group > button');
      if (b) { var g = b.parentNode; g.classList.toggle('closed'); b.setAttribute('aria-expanded', !g.classList.contains('closed')); }
      if (e.target.closest('#f-reset')) {
        clearAll(); buildFilters(); apply(true);
        var h = $('#f-title'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
      }
      if (e.target.closest('[data-fclose]')) closeFilters();
    });
    $('#fscrim').addEventListener('click', closeFilters);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFilters(); });
    $('#active').addEventListener('click', function (e) {
      var b = e.target.closest('[data-chip]');
      if (!b) return;
      var k = b.dataset.chip;
      if (k === 'all') clearAll();
      else if (k === 'tag') state.tag = '';
      else if (k === 'q') { state.q = ''; $('#qs').value = ''; }
      else if (k === 'price') { state.min = state.max = null; }
      else { var v = b.dataset.v; state[k] = state[k].filter(function (x) { return x !== v; }); }
      buildFilters(); apply(true);
    });
    $('#empty-clear').addEventListener('click', function () { clearAll(); buildFilters(); apply(true); });
    // house / collection quick switch (real links, enhanced in place)
    $('.cx-index').addEventListener('click', function (e) {
      var a = e.target.closest('a.cx-pill');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      if (a.dataset.coll != null) { state.collection = [a.dataset.coll]; state.brand = []; }
      else { state.brand = a.dataset.house ? [a.dataset.house] : []; state.collection = []; }
      buildFilters(); apply(true);
    });
    $('#sort').value = state.sort;
    $('#sort').addEventListener('change', function () { state.sort = this.value; apply(true); });
    var qs = $('#qs'), t;
    qs.value = state.q;
    qs.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = qs.value.trim(); apply(true); }, 160); });
    $('#lm-btn').addEventListener('click', function () {
      var before = shown;
      shown += PAGE; render();
      var items = view === 'list' ? $$('#grid .cx-row') : $$('#grid .card');
      var next = items[before];
      if (next) (next.matches('a') ? next : next.querySelector('a')).focus({ preventScroll: true });
    });
    $('#ftoggle').addEventListener('click', openFilters);
    $$('.cx-views button').forEach(function (b) {
      b.addEventListener('click', function () { if (view !== b.dataset.view) { setView(b.dataset.view); render(); } });
    });
    window.addEventListener('resize', measure);
  }

  // sticky offset for the filter column: the height of the sticky site header
  function measure() {
    var h = document.querySelector('.site-header'), top = 0;
    if (h) { var cs = getComputedStyle(h); if (cs.position === 'sticky' || cs.position === 'fixed') top = Math.round(h.getBoundingClientRect().height); }
    document.documentElement.style.setProperty('--cat-top', top + 'px');
    if (window.innerWidth > 980) closeFilters();
  }

  buildFilters();
  setView(view);
  bind();
  measure();
  apply(true);
})();

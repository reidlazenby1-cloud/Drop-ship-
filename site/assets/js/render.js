/*
 * Watch renderer
 * ------------------------------------------------------------------
 * Draws a front-on product illustration of a watch as an SVG string,
 * from a plain description ("look") stored with each catalog entry.
 * No logos, crowns or brand text are drawn: the illustrations are
 * generic depictions of case metal, bezel, dial, hands and bracelet.
 *
 * To use a real photograph instead, give the catalog entry an
 * `image` field: the site will show the photo and skip this renderer.
 */
(function (global) {
  'use strict';

  var W = 400, H = 480, CX = 200, CY = 240;
  var UID = 0;

  // [highlight, mid, shadow, light-mid, edge]
  var METALS = {
    steel:    ['#f6f7f8', '#c5c9ce', '#899097', '#e0e3e6', '#5f656c'],
    white:    ['#fbfbfb', '#d3d5d8', '#959aa0', '#e8e9eb', '#6d7177'],
    platinum: ['#f3f5f8', '#c0c6ce', '#838b96', '#dde2e8', '#5f6671'],
    yellow:   ['#fff2c7', '#e2bd66', '#a67926', '#f3d58b', '#6f4f14'],
    everose:  ['#ffe4d6', '#dd9f87', '#a2614a', '#f1c1aa', '#6e3d2d'],
    titanium: ['#c6c8cb', '#9a9ca0', '#686b70', '#b2b4b7', '#4a4c50'],
    rubber:   ['#404044', '#1f1f22', '#0c0c0d', '#2c2c2f', '#000000'],
    black:    ['#55575b', '#2a2b2e', '#111214', '#3b3c3f', '#000000']
  };

  /* ---------------- small helpers ---------------- */
  function f(n) { return Math.round(n * 100) / 100; }
  function pt(r, deg, cx, cy) {
    var a = (deg - 90) * Math.PI / 180;
    return [f((cx == null ? CX : cx) + r * Math.cos(a)), f((cy == null ? CY : cy) + r * Math.sin(a))];
  }
  function annulus(r1, r2, cx, cy) {
    cx = cx == null ? CX : cx; cy = cy == null ? CY : cy;
    return 'M' + f(cx - r1) + ',' + f(cy) + 'a' + f(r1) + ',' + f(r1) + ' 0 1,0 ' + f(2 * r1) + ',0a' + f(r1) + ',' + f(r1) + ' 0 1,0 ' + f(-2 * r1) + ',0Z' +
           'M' + f(cx - r2) + ',' + f(cy) + 'a' + f(r2) + ',' + f(r2) + ' 0 1,1 ' + f(2 * r2) + ',0a' + f(r2) + ',' + f(r2) + ' 0 1,1 ' + f(-2 * r2) + ',0Z';
  }
  function sector(r1, r2, a1, a2, cx, cy) {
    var p1 = pt(r1, a1, cx, cy), p2 = pt(r1, a2, cx, cy), p3 = pt(r2, a2, cx, cy), p4 = pt(r2, a1, cx, cy);
    var large = ((a2 - a1) % 360 + 360) % 360 > 180 ? 1 : 0;
    return 'M' + p1 + 'A' + f(r1) + ',' + f(r1) + ' 0 ' + large + ' 1 ' + p2 + 'L' + p3 + 'A' + f(r2) + ',' + f(r2) + ' 0 ' + large + ' 0 ' + p4 + 'Z';
  }
  function poly(points) {
    return points.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ');
  }
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r) {
    return '#' + r.map(function (v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? '0' : '') + v.toString(16);
    }).join('');
  }
  function mix(a, b, t) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function lum(c) {
    var r = hex2rgb(c).map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2];
  }
  function palette(c) {
    return [mix(c, '#ffffff', 0.28), c, mix(c, '#000000', 0.38), mix(c, '#ffffff', 0.12), mix(c, '#000000', 0.6)];
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var s = seed || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* ---------------- gradient registry (per SVG) ---------------- */
  var GRADS = {
    polish: function (k, m) {
      return '<linearGradient id="' + k + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + m[0] + '"/><stop offset=".3" stop-color="' + m[1] + '"/>' +
        '<stop offset=".52" stop-color="' + m[3] + '"/><stop offset=".8" stop-color="' + m[2] + '"/>' +
        '<stop offset="1" stop-color="' + m[1] + '"/></linearGradient>';
    },
    brush: function (k, m) {
      return '<linearGradient id="' + k + '" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="' + m[2] + '"/><stop offset=".2" stop-color="' + m[1] + '"/>' +
        '<stop offset=".5" stop-color="' + m[0] + '"/><stop offset=".8" stop-color="' + m[1] + '"/>' +
        '<stop offset="1" stop-color="' + m[2] + '"/></linearGradient>';
    },
    vert: function (k, m) {
      return '<linearGradient id="' + k + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + m[0] + '"/><stop offset=".45" stop-color="' + m[1] + '"/>' +
        '<stop offset="1" stop-color="' + m[2] + '"/></linearGradient>';
    },
    bezel: function (k, m) {
      return '<linearGradient id="' + k + '" x1=".1" y1="0" x2=".9" y2="1">' +
        '<stop offset="0" stop-color="' + m[0] + '"/><stop offset=".38" stop-color="' + m[1] + '"/>' +
        '<stop offset=".55" stop-color="' + m[2] + '"/><stop offset=".7" stop-color="' + m[3] + '"/>' +
        '<stop offset="1" stop-color="' + m[0] + '"/></linearGradient>';
    },
    radial: function (k, m) {
      return '<radialGradient id="' + k + '" cx=".36" cy=".3" r=".85">' +
        '<stop offset="0" stop-color="' + m[0] + '"/><stop offset=".5" stop-color="' + m[1] + '"/>' +
        '<stop offset="1" stop-color="' + m[2] + '"/></radialGradient>';
    }
  };

  function Ctx(seedStr) {
    this.id = 'w' + (++UID) + Math.floor(Math.random() * 1e4).toString(36);
    this.defs = [];
    this.seen = {};
    this.rand = rng(hash(seedStr || this.id));
  }
  Ctx.prototype.u = function (s) { return this.id + '-' + s; };
  Ctx.prototype.add = function (s) { this.defs.push(s); };
  Ctx.prototype.grad = function (metal, kind) {
    var m = METALS[metal] || (metal && metal.charAt(0) === '#' ? palette(metal) : METALS.steel);
    var key = this.u(kind + '-' + String(metal).replace('#', 'c'));
    if (!this.seen[key]) { this.seen[key] = 1; this.defs.push(GRADS[kind](key, m)); }
    return 'url(#' + key + ')';
  };
  Ctx.prototype.flat = function (metal, i) {
    var m = METALS[metal] || (metal && metal.charAt(0) === '#' ? palette(metal) : METALS.steel);
    return m[i == null ? 1 : i];
  };

  /* ---------------- spec normalisation ---------------- */
  function metalTone(m) {
    if (m === 'yellow') return 'yellow';
    if (m === 'everose') return 'everose';
    return 'white';
  }

  function normalize(look) {
    var s = JSON.parse(JSON.stringify(look || {}));
    s.size = s.size || 40;
    s.metal = s.metal || 'steel';
    s.bezelMetal = s.bezelMetal || s.metal;
    s.crownMetal = s.crownMetal || s.bezelMetal;
    s.bezel = s.bezel || { type: 'smooth' };
    if (typeof s.bezel === 'string') s.bezel = { type: s.bezel };
    s.dial = s.dial || { color: '#e9e9e6' };
    if (typeof s.dial === 'string') s.dial = { color: s.dial };
    s.dial.color = s.dial.color || '#e9e9e6';
    s.dial.finish = s.dial.finish || 'sunray';
    var light = lum(s.dial.color) > 0.3;
    s.dial.light = light;
    s.print = s.print || (light ? '#1b1b1d' : '#eeeeea');
    s.markers = s.markers || { type: 'index' };
    if (typeof s.markers === 'string') s.markers = { type: s.markers };
    s.markers.metal = s.markers.metal || metalTone(s.bezelMetal === 'steel' || s.bezelMetal === 'white' || s.bezelMetal === 'platinum' ? s.metal : s.bezelMetal);
    if (s.markers.lume == null) s.markers.lume = /sub|explorer|airking|index-lume/.test(s.markers.type);
    s.lume = s.lume || (s.vintage ? '#e7cf98' : '#f3f4ee');
    s.hands = s.hands || { type: 'baton' };
    if (typeof s.hands === 'string') s.hands = { type: s.hands };
    s.hands.metal = s.hands.metal || s.markers.metal;
    s.bracelet = s.bracelet || { type: 'oyster' };
    if (typeof s.bracelet === 'string') s.bracelet = { type: s.bracelet };
    s.bracelet.metal = s.bracelet.metal || s.metal;
    s.bracelet.center = s.bracelet.center || s.bracelet.metal;
    if (s.guards == null) s.guards = /diver|gmt|tachy|yacht|exp2|deepsea/.test(s.bezel.type) || s.sport;
    return s;
  }

  /* ---------------- bracelet ---------------- */
  function braceletWidth(s, R) {
    if (s.bracelet.type === 'integrated') return R * 0.6;
    if (s.bracelet.type === 'leather' || s.bracelet.type === 'alligator') return R * 0.47;
    return R * 0.52;
  }

  function linkRows(ctx, s, R, side, cols, rowH, opts) {
    opts = opts || {};
    var L = R * 1.1;
    var y0 = CY + side * L;
    var yEnd = side < 0 ? -10 : H + 10;
    var wL = braceletWidth(s, R), wE = wL * 0.86;
    var span = Math.abs(yEnd - y0);
    var out = '';
    var gap = opts.gap == null ? Math.max(1.4, R * 0.018) : opts.gap;
    function half(y) { return wL + (wE - wL) * Math.min(1, Math.abs(y - y0) / span); }
    // dark base
    var hb0 = half(y0), hb1 = half(yEnd);
    out += '<polygon points="' + poly([[CX - hb0, y0], [CX + hb0, y0], [CX + hb1, yEnd], [CX - hb1, yEnd]]) + '" fill="' + (opts.base || ctx.flat(s.bracelet.metal, 4)) + '"/>';
    for (var c = 0; c < cols.length; c++) {
      var col = cols[c];
      var h = rowH * (col.h || 1);
      var offset = (col.off || 0) * rowH;
      var metal = col.metal || s.bracelet.metal;
      var fill = ctx.grad(metal, col.kind || 'brush');
      for (var yy = -offset; yy < span + rowH; yy += h) {
        var ya = y0 + side * Math.max(0, yy), yb = y0 + side * Math.max(0, yy + h);
        if (Math.abs(yb - ya) < 1) continue;
        var ha = half(ya), hb = half(yb);
        var xa0 = CX - ha + 2 * ha * col.a, xa1 = CX - ha + 2 * ha * col.b;
        var xb0 = CX - hb + 2 * hb * col.a, xb1 = CX - hb + 2 * hb * col.b;
        var g = gap / 2;
        var yA = ya + side * g, yB = yb - side * g;
        var rx = col.round ? Math.min((xa1 - xa0) / 2, h * 0.45) : Math.min(R * 0.02, 2.5);
        if (col.round) {
          var cxm = (xa0 + xb0 + xa1 + xb1) / 4, wHalf = (xa1 - xa0) / 2 - g;
          var top = Math.min(yA, yB), hh = Math.abs(yB - yA);
          out += '<rect x="' + f(cxm - wHalf) + '" y="' + f(top) + '" width="' + f(wHalf * 2) + '" height="' + f(hh) + '" rx="' + f(rx) + '" fill="' + fill + '"/>';
        } else {
          out += '<path d="M' + f(xa0 + g) + ',' + f(yA) + 'L' + f(xa1 - g) + ',' + f(yA) + 'L' + f(xb1 - g) + ',' + f(yB) + 'L' + f(xb0 + g) + ',' + f(yB) + 'Z" fill="' + fill + '" stroke-linejoin="round"/>';
        }
      }
    }
    return out;
  }

  function strap(ctx, s, R, side) {
    var L = R * 1.1;
    var y0 = CY + side * L, yEnd = side < 0 ? -10 : H + 10;
    var wL = braceletWidth(s, R), wE = wL * 0.84;
    var color = s.bracelet.color || (s.bracelet.type === 'oysterflex' ? '#1c1c1e' : '#3b2418');
    var gid = ctx.grad(color, 'brush');
    var p = [[CX - wL, y0], [CX + wL, y0], [CX + wE, yEnd], [CX - wE, yEnd]];
    var out = '<polygon points="' + poly(p) + '" fill="' + gid + '"/>';
    if (s.bracelet.type === 'oysterflex') {
      // two raised longitudinal cushions
      var i1 = 0.34, i2 = 0.66;
      [i1, i2].forEach(function (t) {
        var xa = CX - wL + 2 * wL * t, xb = CX - wE + 2 * wE * t;
        out += '<line x1="' + f(xa) + '" y1="' + f(y0) + '" x2="' + f(xb) + '" y2="' + f(yEnd) + '" stroke="#000" stroke-opacity=".55" stroke-width="' + f(R * 0.018) + '"/>';
        out += '<line x1="' + f(xa + R * 0.02) + '" y1="' + f(y0) + '" x2="' + f(xb + R * 0.02) + '" y2="' + f(yEnd) + '" stroke="#fff" stroke-opacity=".08" stroke-width="' + f(R * 0.012) + '"/>';
      });
      // metal end piece
      var em = y0 + side * R * 0.16;
      out += '<polygon points="' + poly([[CX - wL, y0], [CX + wL, y0], [CX + wL * 0.99, em], [CX - wL * 0.99, em]]) + '" fill="' + ctx.grad(s.bracelet.metal, 'brush') + '"/>';
    } else {
      // leather / alligator
      if (s.bracelet.type === 'alligator') {
        var rnd = ctx.rand;
        for (var y = 0; y < Math.abs(yEnd - y0); y += R * 0.17) {
          var yy0 = y0 + side * y, yy1 = y0 + side * (y + R * 0.17);
          var hw = wL + (wE - wL) * (y / Math.abs(yEnd - y0));
          var n = 4, x = CX - hw;
          for (var i = 0; i < n; i++) {
            var cw = (2 * hw / n) * (0.8 + rnd() * 0.4);
            if (i === n - 1) cw = CX + hw - x;
            out += '<rect x="' + f(x + 1) + '" y="' + f(Math.min(yy0, yy1) + 1) + '" width="' + f(Math.max(1, cw - 2)) + '" height="' + f(R * 0.17 - 2) + '" rx="' + f(R * 0.04) + '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1"/>';
            x += cw;
          }
        }
      }
      var inset = R * 0.06;
      out += '<line x1="' + f(CX - wL + inset) + '" y1="' + f(y0) + '" x2="' + f(CX - wE + inset) + '" y2="' + f(yEnd) + '" stroke="' + (s.bracelet.stitch || mix(color, '#ffffff', 0.55)) + '" stroke-opacity=".7" stroke-width="1.1" stroke-dasharray="3 2.4"/>';
      out += '<line x1="' + f(CX + wL - inset) + '" y1="' + f(y0) + '" x2="' + f(CX + wE - inset) + '" y2="' + f(yEnd) + '" stroke="' + (s.bracelet.stitch || mix(color, '#ffffff', 0.55)) + '" stroke-opacity=".7" stroke-width="1.1" stroke-dasharray="3 2.4"/>';
    }
    return out;
  }

  function bracelet(ctx, s, R) {
    var t = s.bracelet.type, m = s.bracelet.metal, c = s.bracelet.center;
    var rowH = R * 0.3;
    var parts = '';
    [-1, 1].forEach(function (side) {
      if (t === 'leather' || t === 'alligator' || t === 'oysterflex') { parts += strap(ctx, s, R, side); return; }
      var cols;
      if (t === 'jubilee') {
        cols = [
          { a: 0, b: 0.28, metal: m, h: 1 },
          { a: 0.28, b: 0.43, metal: c, h: 0.5, kind: 'polish', round: true },
          { a: 0.43, b: 0.57, metal: c, h: 0.5, off: 0.25, kind: 'polish', round: true },
          { a: 0.57, b: 0.72, metal: c, h: 0.5, kind: 'polish', round: true },
          { a: 0.72, b: 1, metal: m, h: 1 }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.85);
      } else if (t === 'integrated') {
        cols = [
          { a: 0, b: 0.2, metal: m, h: 1 },
          { a: 0.2, b: 0.4, metal: c, h: 0.5, kind: 'polish' },
          { a: 0.4, b: 0.6, metal: m, h: 0.5, off: 0.25 },
          { a: 0.6, b: 0.8, metal: c, h: 0.5, kind: 'polish' },
          { a: 0.8, b: 1, metal: m, h: 1 }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.62, { gap: R * 0.012 });
      } else if (t === 'president') {
        cols = [
          { a: 0, b: 0.34, metal: m, round: true, kind: 'polish' },
          { a: 0.34, b: 0.66, metal: c, round: true, kind: 'polish' },
          { a: 0.66, b: 1, metal: m, round: true, kind: 'polish' }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.55);
      } else if (t === 'pearlmaster') {
        cols = [
          { a: 0, b: 0.2, metal: m, round: true, kind: 'polish' },
          { a: 0.2, b: 0.4, metal: c, round: true, kind: 'polish', off: 0.5 },
          { a: 0.4, b: 0.6, metal: m, round: true, kind: 'polish' },
          { a: 0.6, b: 0.8, metal: c, round: true, kind: 'polish', off: 0.5 },
          { a: 0.8, b: 1, metal: m, round: true, kind: 'polish' }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.5);
      } else if (t === 'rivet') {
        cols = [{ a: 0, b: 0.3, metal: m }, { a: 0.3, b: 0.7, metal: c }, { a: 0.7, b: 1, metal: m }];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.45);
      } else { // oyster
        cols = [
          { a: 0, b: 0.31, metal: m },
          { a: 0.31, b: 0.69, metal: c, kind: s.bracelet.polishedCenter ? 'polish' : 'brush' },
          { a: 0.69, b: 1, metal: m }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH);
      }
    });
    var mid = ctx.u('fade');
    ctx.add('<linearGradient id="' + mid + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' +
      '<stop offset="0" stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
      '<mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="url(#' + mid + 'g)"/></mask>');
    // soft shading so the bracelet reads as curving away from the viewer
    var sh = ctx.u('bsh');
    ctx.add('<linearGradient id="' + sh + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' +
      '<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>' +
      '<stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>');
    var wL = braceletWidth(s, R);
    return '<g mask="url(#' + mid + ')">' + parts +
      '<rect x="' + f(CX - wL - 2) + '" y="0" width="' + f(2 * wL + 4) + '" height="' + H + '" fill="url(#' + sh + ')"/></g>';
  }

  /* ---------------- case, lugs, crown ---------------- */
  function lugs(ctx, s, R) {
    if (s.bracelet.type === 'integrated') {
      // integrated "lugless" case: a short sculpted bridge into the bracelet
      var w = R * 0.62, out = '';
      [-1, 1].forEach(function (side) {
        var y1 = CY + side * R * 0.7, y2 = CY + side * R * 1.12;
        out += '<path d="M' + f(CX - w * 1.08) + ',' + f(y1) + 'L' + f(CX - w) + ',' + f(y2) + 'L' + f(CX + w) + ',' + f(y2) + 'L' + f(CX + w * 1.08) + ',' + f(y1) + 'Z" fill="' + ctx.grad(s.metal, 'vert') + '"/>';
      });
      return out;
    }
    var lw = R * 0.67, lt = R * 0.6, L = R * 1.12, r = R * 0.05;
    var wL = braceletWidth(s, R);
    var res = '';
    [-1, 1].forEach(function (side) {
      var yC = CY + side * R * 0.55, yT = CY + side * L;
      var d = 'M' + f(CX - lw) + ',' + f(yC) +
        'Q' + f(CX - lt * 1.02) + ',' + f(CY + side * R * 0.9) + ' ' + f(CX - lt) + ',' + f(yT - side * r) +
        'Q' + f(CX - lt) + ',' + f(yT) + ' ' + f(CX - lt + r) + ',' + f(yT) +
        'L' + f(CX + lt - r) + ',' + f(yT) +
        'Q' + f(CX + lt) + ',' + f(yT) + ' ' + f(CX + lt) + ',' + f(yT - side * r) +
        'Q' + f(CX + lt * 1.02) + ',' + f(CY + side * R * 0.9) + ' ' + f(CX + lw) + ',' + f(yC) + 'Z';
      res += '<path d="' + d + '" fill="' + ctx.grad(s.metal, 'polish') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".5" stroke-width="1"/>';
      // polished bevel highlight along lug edges
      res += '<path d="M' + f(CX - lt + 2) + ',' + f(yT - side * r) + 'Q' + f(CX - lt * 1.0) + ',' + f(CY + side * R * 0.9) + ' ' + f(CX - lw + 3) + ',' + f(yC) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none"/>';
      // end link between the lugs
      var yE = CY + side * R * 0.8;
      var lineCol = ctx.flat(s.bracelet.metal, 4);
      if (s.bracelet.type === 'leather' || s.bracelet.type === 'alligator') {
        var col = s.bracelet.color || '#3b2418';
        res += '<rect x="' + f(CX - wL) + '" y="' + f(Math.min(yE, yT)) + '" width="' + f(2 * wL) + '" height="' + f(Math.abs(yT - yE)) + '" fill="' + ctx.grad(col, 'brush') + '"/>';
      } else {
        var bm = s.bracelet.type === 'oysterflex' ? s.bracelet.metal : s.bracelet.metal;
        res += '<rect x="' + f(CX - wL) + '" y="' + f(Math.min(yE, yT)) + '" width="' + f(2 * wL) + '" height="' + f(Math.abs(yT - yE)) + '" fill="' + ctx.grad(bm, 'brush') + '"/>';
        res += '<line x1="' + f(CX - wL) + '" y1="' + f(yT) + '" x2="' + f(CX + wL) + '" y2="' + f(yT) + '" stroke="' + lineCol + '" stroke-width="1.4"/>';
      }
      res += '<line x1="' + f(CX - wL) + '" y1="' + f(Math.min(yE, yT)) + '" x2="' + f(CX - wL) + '" y2="' + f(Math.max(yE, yT)) + '" stroke="' + lineCol + '" stroke-opacity=".6"/>';
      res += '<line x1="' + f(CX + wL) + '" y1="' + f(Math.min(yE, yT)) + '" x2="' + f(CX + wL) + '" y2="' + f(Math.max(yE, yT)) + '" stroke="' + lineCol + '" stroke-opacity=".6"/>';
    });
    return res;
  }

  function crown(ctx, s, R) {
    var out = '';
    var cm = s.crownMetal;
    if (s.guards) {
      out += '<path d="M' + f(CX + R * 0.86) + ',' + f(CY - R * 0.3) + 'Q' + f(CX + R * 1.1) + ',' + f(CY - R * 0.26) + ' ' + f(CX + R * 1.1) + ',' + f(CY) +
        'Q' + f(CX + R * 1.1) + ',' + f(CY + R * 0.26) + ' ' + f(CX + R * 0.86) + ',' + f(CY + R * 0.3) + 'Z" fill="' + ctx.grad(s.metal, 'vert') + '"/>';
    }
    var x0 = CX + R * (s.guards ? 1.0 : 0.97), w = R * 0.15, h = R * (s.thin ? 0.24 : 0.3);
    out += '<rect x="' + f(x0 - R * 0.04) + '" y="' + f(CY - h * 0.32) + '" width="' + f(R * 0.06) + '" height="' + f(h * 0.64) + '" fill="' + ctx.flat(s.metal, 2) + '"/>';
    out += '<rect x="' + f(x0) + '" y="' + f(CY - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(R * 0.03) + '" fill="' + ctx.grad(cm, 'vert') + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".5"/>';
    for (var i = 1; i < 8; i++) {
      var y = CY - h / 2 + (h * i) / 8;
      out += '<line x1="' + f(x0 + w * 0.12) + '" y1="' + f(y) + '" x2="' + f(x0 + w * 0.92) + '" y2="' + f(y) + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".35" stroke-width=".9"/>';
    }
    if (s.chrono) {
      // chronograph pushers at 2 and 4 o'clock
      [62, 118].forEach(function (a) {
        var p = pt(R * 1.03, a);
        var pw = R * 0.12, ph = R * 0.14;
        var g = '<g transform="rotate(' + (a - 90) + ' ' + p[0] + ' ' + p[1] + ')">';
        g += '<rect x="' + f(p[0] - pw * 0.4) + '" y="' + f(p[1] - ph / 2) + '" width="' + f(pw) + '" height="' + f(ph) + '" rx="' + f(R * 0.02) + '" fill="' + ctx.grad(s.crownMetal, 'vert') + '" stroke="' + ctx.flat(s.crownMetal, 4) + '" stroke-opacity=".45"/>';
        g += '<rect x="' + f(p[0] + pw * 0.5) + '" y="' + f(p[1] - ph * 0.36) + '" width="' + f(pw * 0.32) + '" height="' + f(ph * 0.72) + '" rx="' + f(R * 0.015) + '" fill="' + ctx.grad(s.crownMetal, 'vert') + '"/>';
        out = g + '</g>' + out;
      });
    }
    if (s.leftCrown) return '<g transform="translate(' + W + ',0) scale(-1,1)">' + out + '</g>';
    return out;
  }

  /* ---------------- bezels ---------------- */
  function bezelGeometry(s, R) {
    var t = s.bezel.type;
    if (/diver|gmt|tachy|yacht|exp2|deepsea|yacht2/.test(t)) return [R * 0.995, R * 0.77];
    if (t === 'fluted' || t === 'ringcommand') return [R * 0.975, R * 0.79];
    if (t === 'gem' || t === 'baguette') return [R * 0.99, R * 0.78];
    if (t === 'thin') return [R * 0.975, R * 0.9];
    if (t === 'domed') return [R * 0.975, R * 0.82];
    return [R * 0.975, R * 0.85];
  }

  function textAround(ctx, items, r, size, fill, opts) {
    opts = opts || {};
    var out = '';
    items.forEach(function (it) {
      var a = it.a, flip = opts.upright && a > 90 && a < 270;
      var p = pt(r, a);
      var rot = flip ? a + 180 : a;
      out += '<text x="' + p[0] + '" y="' + p[1] + '" transform="rotate(' + f(rot) + ' ' + p[0] + ' ' + p[1] + ')" text-anchor="middle" dominant-baseline="central" font-size="' + f(size) + '" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="' + (opts.weight || 600) + '" letter-spacing="' + (opts.ls || 0) + '" fill="' + fill + '"' + (opts.stroke ? ' stroke="' + opts.stroke + '" stroke-width=".4"' : '') + '>' + esc(it.t) + '</text>';
    });
    return out;
  }

  function coinEdge(ctx, s, Rb, R) {
    var r = Rb - R * 0.028, c = 2 * Math.PI * r, n = 120;
    return '<path d="' + annulus(Rb, Rb - R * 0.055) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(r) + '" fill="none" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity=".55" stroke-width="' + f(R * 0.055) + '" stroke-dasharray="' + f(c / n * 0.35) + ' ' + f(c / n * 0.65) + '"/>';
  }

  function insertFill(ctx, color, glossy) {
    var id = ctx.u('ins' + color.replace('#', ''));
    if (!ctx.seen[id]) {
      ctx.seen[id] = 1;
      ctx.add('<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + mix(color, '#ffffff', glossy ? 0.22 : 0.1) + '"/><stop offset=".45" stop-color="' + color + '"/><stop offset="1" stop-color="' + mix(color, '#000000', 0.35) + '"/></linearGradient>');
    }
    return 'url(#' + id + ')';
  }

  function bezel(ctx, s, R, Rb, Ri) {
    var b = s.bezel, t = b.type, out = '';
    var textMetal = b.textMetal || (s.bezelMetal === 'yellow' || s.bezelMetal === 'everose' ? s.bezelMetal : 'platinum');
    var textFill = b.text || ctx.grad(textMetal, 'polish');
    var rIn = Ri;

    if (t === 'smooth' || t === 'domed' || t === 'thin' || t === 'none') {
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f((Rb + Ri) / 2) + '" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="' + f((Rb - Ri) * 0.25) + '"/>';
      return out;
    }

    if (t === 'fluted' || t === 'ringcommand') {
      var rm = (Rb + Ri) / 2, w = Rb - Ri, c = 2 * Math.PI * rm, n = Math.round(s.size * 1.5);
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(rm) + '" fill="none" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity=".38" stroke-width="' + f(w) + '" stroke-dasharray="' + f(c / n * 0.45) + ' ' + f(c / n * 0.55) + '"/>';
      out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(rm) + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="' + f(w) + '" stroke-dasharray="' + f(c / n * 0.14) + ' ' + f(c / n * 0.86) + '" stroke-dashoffset="' + f(-c / n * 0.5) + '"/>';
      var sh = ctx.u('flsh');
      ctx.add('<radialGradient id="' + sh + '" gradientUnits="userSpaceOnUse" cx="' + CX + '" cy="' + CY + '" r="' + f(Rb) + '"><stop offset="' + f(Ri / Rb) + '" stop-color="#000" stop-opacity=".25"/><stop offset="' + f((Ri / Rb + 1) / 2) + '" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>');
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="url(#' + sh + ')"/>';
      return out;
    }

    if (t === 'gem' || t === 'baguette') {
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      var rmg = (Rb + Ri) / 2, gw = (Rb - Ri);
      var gid = ctx.u('gem');
      ctx.add('<radialGradient id="' + gid + '" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e3eaf2"/><stop offset="1" stop-color="#8e9cab"/></radialGradient>');
      var colors = b.stones;
      if (t === 'baguette') {
        var nb = 36;
        for (var j = 0; j < nb; j++) {
          var aB = j * 360 / nb, pB = pt(rmg, aB);
          var fillB = colors ? colors[j % colors.length] : 'url(#' + gid + ')';
          out += '<rect x="' + f(pB[0] - gw * 0.36) + '" y="' + f(pB[1] - gw * 0.13) + '" width="' + f(gw * 0.72) + '" height="' + f(gw * 0.26) + '" transform="rotate(' + f(aB + 90) + ' ' + pB[0] + ' ' + pB[1] + ')" fill="' + fillB + '" stroke="#fff" stroke-opacity=".5" stroke-width=".4"/>';
        }
      } else {
        var ng = Math.round(2 * Math.PI * rmg / (gw * 0.82));
        for (var i = 0; i < ng; i++) {
          var p = pt(rmg, i * 360 / ng);
          var fillG = colors ? colors[Math.floor(i / ng * colors.length) % colors.length] : 'url(#' + gid + ')';
          out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + f(gw * 0.36) + '" fill="' + fillG + '" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/>';
          if (i % 5 === 0) out += '<circle cx="' + f(p[0] - gw * 0.1) + '" cy="' + f(p[1] - gw * 0.1) + '" r="' + f(gw * 0.07) + '" fill="#fff" opacity=".9"/>';
        }
      }
      return out;
    }

    // rotating / scaled bezels with a coin-edge and an insert
    var insOuter = Rb - R * 0.055;
    out += coinEdge(ctx, s, Rb, R);
    var c1 = b.color || '#121214';
    var metalInsert = METALS[c1] ? c1 : null;

    if (t === 'gmt') {
      var top = b.color || '#1b2a5c', bottom = b.color2 || top;
      out += '<path d="' + sector(insOuter, rIn, -90, 90) + '" fill="' + insertFill(ctx, top, true) + '"/>';
      out += '<path d="' + sector(insOuter, rIn, 90, 270) + '" fill="' + insertFill(ctx, bottom, true) + '"/>';
      var rt = (insOuter + rIn) / 2;
      var nums = [];
      for (var hh = 2; hh < 24; hh += 2) nums.push({ a: hh * 15, t: String(hh) });
      out += textAround(ctx, nums, rt, R * 0.085, textFill);
      for (var o = 1; o < 24; o += 2) {
        var q1 = pt(rt - R * 0.022, o * 15), q2 = pt(rt + R * 0.022, o * 15);
        out += '<line x1="' + q1[0] + '" y1="' + q1[1] + '" x2="' + q2[0] + '" y2="' + q2[1] + '" stroke="' + textFill + '" stroke-width="' + f(R * 0.022) + '" stroke-linecap="round"/>';
      }
      out += triangle(ctx, s, R, rt, textFill);
    } else if (t === 'exp2') {
      out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      var rt2 = (insOuter + rIn) / 2, n2 = [];
      for (var e = 2; e < 24; e += 2) n2.push({ a: e * 15, t: String(e) });
      out += textAround(ctx, n2, rt2, R * 0.08, '#16171a', { weight: 700 });
      for (var e2 = 1; e2 < 24; e2 += 2) {
        var a1 = pt(rt2 - R * 0.025, e2 * 15), a2 = pt(rt2 + R * 0.025, e2 * 15);
        out += '<line x1="' + a1[0] + '" y1="' + a1[1] + '" x2="' + a2[0] + '" y2="' + a2[1] + '" stroke="#16171a" stroke-width="' + f(R * 0.014) + '"/>';
      }
      out += triangle(ctx, s, R, rt2, '#16171a', true);
    } else if (t === 'tachy') {
      var rtT = (insOuter + rIn) / 2;
      if (metalInsert) out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + ctx.grad(metalInsert, 'bezel') + '"/>';
      else out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + insertFill(ctx, c1, true) + '"/>';
      var tf = metalInsert ? '#17181a' : textFill;
      var vals = [400, 300, 200, 150, 120, 100, 90, 80, 70, 60];
      var tn = vals.map(function (v) { return { a: (3600 / v) / 60 * 360 % 360, t: String(v) }; });
      out += textAround(ctx, tn, rtT, R * 0.068, tf, { upright: true });
      var arcId = ctx.u('tarc');
      var s1 = pt(rtT, 6), s2 = pt(rtT, 46);
      ctx.add('<path id="' + arcId + '" d="M' + s1 + 'A' + f(rtT) + ',' + f(rtT) + ' 0 0 1 ' + s2 + '"/>');
      out += '<text font-size="' + f(R * 0.05) + '" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="600" letter-spacing="1" fill="' + tf + '" dominant-baseline="central"><textPath href="#' + arcId + '" startOffset="50%" text-anchor="middle">TACHYMETRE</textPath></text>';
      for (var tk = 0; tk < 60; tk++) {
        if (tk % 5) continue;
        var k1 = pt(rIn + R * 0.005, tk * 6), k2 = pt(rIn + R * 0.03, tk * 6);
        out += '<line x1="' + k1[0] + '" y1="' + k1[1] + '" x2="' + k2[0] + '" y2="' + k2[1] + '" stroke="' + tf + '" stroke-width="1"/>';
      }
    } else {
      // diver / yacht / deepsea / yacht2 : 60-minute scale
      if (t === 'yacht' && metalInsert) out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + ctx.flat(metalInsert, 2) + '"/>';
      else out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + insertFill(ctx, c1, t !== 'yacht') + '"/>';
      var rtD = (insOuter + rIn) / 2;
      var tfD = t === 'yacht' ? (b.text || ctx.grad(metalInsert ? metalInsert : textMetal, 'polish')) : textFill;
      var nd = [];
      if (t === 'yacht2') {
        for (var y2 = 5; y2 < 60; y2 += 5) if (y2 % 15) nd.push({ a: y2 * 6, t: (y2 < 10 ? '0' : '') + y2 });
      } else {
        for (var m = 10; m < 60; m += 10) nd.push({ a: m * 6, t: String(m) });
      }
      out += textAround(ctx, nd, rtD, R * (t === 'yacht2' ? 0.07 : 0.09), tfD, { weight: t === 'yacht' ? 700 : 600, stroke: t === 'yacht' ? 'rgba(0,0,0,.25)' : null });
      for (var mm = 1; mm < 60; mm++) {
        if (t !== 'yacht2' && mm % 10 === 0) continue;
        if (t === 'yacht2' && mm % 5 === 0 && mm % 15) continue;
        var big = mm % 5 === 0;
        if (!big && mm > 15) continue;
        var l1 = pt(rtD - R * (big ? 0.04 : 0.02), mm * 6), l2 = pt(rtD + R * (big ? 0.04 : 0.02), mm * 6);
        out += '<line x1="' + l1[0] + '" y1="' + l1[1] + '" x2="' + l2[0] + '" y2="' + l2[1] + '" stroke="' + tfD + '" stroke-width="' + f(big ? R * 0.028 : R * 0.012) + '"/>';
      }
      out += triangle(ctx, s, R, rtD, tfD);
    }
    // thin inner edge
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(rIn) + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>';
    return out;
  }

  function triangle(ctx, s, R, r, fill, noPip) {
    var w = R * 0.065, hgt = R * 0.075;
    var p = [[CX - w, CY - r - hgt * 0.5], [CX + w, CY - r - hgt * 0.5], [CX, CY - r + hgt * 0.62]];
    var out = '<polygon points="' + poly(p) + '" fill="' + fill + '"/>';
    if (!noPip && !s.bezel.noPip) out += '<circle cx="' + CX + '" cy="' + f(CY - r - hgt * 0.06) + '" r="' + f(R * 0.022) + '" fill="' + s.lume + '" stroke="' + ctx.flat('white', 2) + '" stroke-width=".6"/>';
    return out;
  }

  /* ---------------- dial ---------------- */
  function dialBase(ctx, s, D) {
    var c = s.dial.color, fin = s.dial.finish, out = '';
    var clip = ctx.u('dclip');
    ctx.add('<clipPath id="' + clip + '"><circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '"/></clipPath>');
    var rg = ctx.u('drg');
    var edge = s.dial.color2 || mix(c, '#000000', fin === 'ombre' ? 0.78 : (s.dial.light ? 0.16 : 0.42));
    var centre = mix(c, '#ffffff', fin === 'matte' ? 0.04 : (fin === 'ombre' ? 0.12 : 0.1));
    ctx.add('<radialGradient id="' + rg + '" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + centre + '"/><stop offset="' + (fin === 'ombre' ? '.35' : '.6') + '" stop-color="' + c + '"/><stop offset="1" stop-color="' + edge + '"/></radialGradient>');
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + rg + ')"/>';
    var g = '<g clip-path="url(#' + clip + ')">';
    var tex = '';
    var rnd = ctx.rand;

    if (fin === 'sunray' || fin === 'ombre' || fin === 'fluted') {
      var a = ctx.u('sr1'), b = ctx.u('sr2');
      ctx.add('<linearGradient id="' + a + '" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="' + (s.dial.light ? 0.35 : 0.16) + '"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient>');
      ctx.add('<linearGradient id="' + b + '" x1="1" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity="' + (s.dial.light ? 0.08 : 0.22) + '"/><stop offset=".75" stop-color="#000" stop-opacity="0"/></linearGradient>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + a + ')"/>';
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + b + ')"/>';
      if (fin === 'fluted') {
        var cc = 2 * Math.PI * (D / 2), nn = 48;
        tex += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D / 2) + '" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="' + f(D) + '" stroke-dasharray="' + f(cc / nn / 2) + ' ' + f(cc / nn / 2) + '"/>';
      }
    } else if (fin === 'lacquer' || fin === 'enamel') {
      var spec = ctx.u('spec');
      ctx.add('<radialGradient id="' + spec + '" cx=".35" cy=".28" r=".45"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');
      tex += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + spec + ')"/>';
    } else if (fin === 'mop') {
      var mf = ctx.u('mop');
      ctx.add('<filter id="' + mf + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".018 .045" numOctaves="3" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="matrix" values="1.1 0 0 0 .25  0 1 0 0 .3  0 0 1.2 0 .3  0 0 0 0 .55"/></filter>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" filter="url(#' + mf + ')" opacity=".55" style="mix-blend-mode:soft-light"/>';
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" filter="url(#' + mf + ')" opacity=".22"/>';
    } else if (fin === 'meteorite') {
      var mt = ctx.u('met');
      ctx.add('<filter id="' + mt + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".005 .09" numOctaves="2" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 .5 0 .7 0 .4"/></feComponentTransfer></filter>');
      tex += '<g opacity=".55"><rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" filter="url(#' + mt + ')" transform="rotate(32 ' + CX + ' ' + CY + ')"/>';
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" filter="url(#' + mt + ')" transform="rotate(-38 ' + CX + ' ' + CY + ')" opacity=".7"/></g>';
    } else if (fin === 'stone' || fin === 'tiger') {
      var pal = s.dial.stone || (fin === 'tiger' ? ['#1d1309', '#6b4317', '#c9932f', '#2a1c0d', '#e0b04a'] : [mix(c, '#000000', 0.5), c, mix(c, '#ffffff', 0.35), c]);
      var rgbs = pal.map(hex2rgb);
      function tv(i) { return rgbs.map(function (x) { return f(x[i] / 255); }).join(' '); }
      var sf = ctx.u('stone');
      var freq = fin === 'tiger' ? '.004 .05' : (s.dial.freq || '.02 .03');
      ctx.add('<filter id="' + sf + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="4" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="matrix" values=".33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 0 1"/><feComponentTransfer><feFuncR type="table" tableValues="' + tv(0) + '"/><feFuncG type="table" tableValues="' + tv(1) + '"/><feFuncB type="table" tableValues="' + tv(2) + '"/></feComponentTransfer></filter>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" filter="url(#' + sf + ')"' + (fin === 'tiger' ? ' transform="rotate(-20 ' + CX + ' ' + CY + ')"' : '') + '/>';
      var spec2 = ctx.u('spec2');
      ctx.add('<radialGradient id="' + spec2 + '" cx=".35" cy=".28" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');
      tex += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + spec2 + ')"/>';
    } else if (fin === 'aventurine') {
      for (var k = 0; k < 140; k++) {
        var rr = Math.sqrt(rnd()) * D, aa = rnd() * 360, pp = pt(rr, aa);
        tex += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="' + f(0.4 + rnd() * 0.9) + '" fill="' + (s.dial.sparkle || '#f6f2e0') + '" opacity="' + f(0.35 + rnd() * 0.6) + '"/>';
      }
    } else if (fin === 'honeycomb') {
      var hp = ctx.u('hex'), hs = D * 0.075;
      var hx = hs * Math.sqrt(3);
      ctx.add('<pattern id="' + hp + '" width="' + f(hx) + '" height="' + f(hs * 3) + '" patternUnits="userSpaceOnUse"><path d="M' + f(hx / 2) + ',0 L' + f(hx) + ',' + f(hs / 2) + ' L' + f(hx) + ',' + f(hs * 1.5) + ' L' + f(hx / 2) + ',' + f(hs * 2) + ' L0,' + f(hs * 1.5) + ' L0,' + f(hs / 2) + 'Z M' + f(hx / 2) + ',' + f(hs * 2) + ' L' + f(hx / 2) + ',' + f(hs * 3) + '" fill="none" stroke="' + (s.dial.light ? '#000' : '#fff') + '" stroke-opacity=".13" stroke-width="1"/></pattern>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + hp + ')"/>';
      var spec3 = ctx.u('spec3');
      ctx.add('<radialGradient id="' + spec3 + '" cx=".35" cy=".28" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');
      tex += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + spec3 + ')"/>';
    } else if (fin === 'grain') {
      var gp = ctx.u('grain'), gs = D * 0.05;
      ctx.add('<pattern id="' + gp + '" width="' + f(gs) + '" height="' + f(gs) + '" patternUnits="userSpaceOnUse"><ellipse cx="' + f(gs / 4) + '" cy="' + f(gs / 4) + '" rx="' + f(gs * 0.18) + '" ry="' + f(gs * 0.09) + '" fill="#000" fill-opacity=".14"/><ellipse cx="' + f(gs * 0.75) + '" cy="' + f(gs * 0.75) + '" rx="' + f(gs * 0.18) + '" ry="' + f(gs * 0.09) + '" fill="#000" fill-opacity=".14"/><ellipse cx="' + f(gs * 0.25) + '" cy="' + f(gs * 0.2) + '" rx="' + f(gs * 0.12) + '" ry="' + f(gs * 0.05) + '" fill="#fff" fill-opacity=".3"/></pattern>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + gp + ')"/>';
    } else if (fin === 'pave') {
      var pv = ctx.u('pave'), ps = D * 0.075;
      ctx.add('<radialGradient id="' + pv + 'g" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e5ebf2"/><stop offset="1" stop-color="#9aa6b3"/></radialGradient>');
      ctx.add('<pattern id="' + pv + '" width="' + f(ps) + '" height="' + f(ps * 0.87) + '" patternUnits="userSpaceOnUse"><circle cx="' + f(ps / 4) + '" cy="' + f(ps * 0.22) + '" r="' + f(ps * 0.23) + '" fill="url(#' + pv + 'g)"/><circle cx="' + f(ps * 0.75) + '" cy="' + f(ps * 0.65) + '" r="' + f(ps * 0.23) + '" fill="url(#' + pv + 'g)"/></pattern>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + pv + ')"/>';
    } else if (fin === 'celebration') {
      var bc = ['#f5d547', '#ef8ab5', '#d83a3f', '#3fae7b', '#2d6fd2', '#ffffff', '#f5d547', '#ef8ab5', '#3fae7b', '#d83a3f', '#2d6fd2', '#ef8ab5', '#f5d547', '#3fae7b', '#d83a3f', '#2d6fd2'];
      for (var bI = 0; bI < 16; bI++) {
        var ab = bI * 22.5 + 9 + (rnd() - 0.5) * 10, rb = D * (0.74 + rnd() * 0.22);
        var pb = pt(rb, ab), r0 = D * (0.07 + rnd() * 0.09);
        tex += '<circle cx="' + pb[0] + '" cy="' + pb[1] + '" r="' + f(r0) + '" fill="' + bc[bI] + '"/>';
      }
    } else if (fin === 'palm' || fin === 'motif') {
      var pm = ctx.u('palm'), psz = D * 0.3;
      ctx.add('<pattern id="' + pm + '" width="' + f(psz) + '" height="' + f(psz) + '" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M' + f(psz * 0.1) + ',' + f(psz * 0.9) + 'Q' + f(psz * 0.4) + ',' + f(psz * 0.2) + ' ' + f(psz * 0.95) + ',' + f(psz * 0.1) + 'M' + f(psz * 0.35) + ',' + f(psz * 0.5) + 'l' + f(psz * 0.1) + ',' + f(-psz * 0.25) + 'M' + f(psz * 0.55) + ',' + f(psz * 0.3) + 'l' + f(psz * 0.18) + ',' + f(-psz * 0.12) + 'M' + f(psz * 0.25) + ',' + f(psz * 0.7) + 'l' + f(-psz * 0.15) + ',' + f(-psz * 0.15) + '" fill="none" stroke="' + (s.dial.light ? '#000' : '#fff') + '" stroke-opacity=".16" stroke-width="1.4"/></pattern>');
      tex += '<rect x="' + f(CX - D) + '" y="' + f(CY - D) + '" width="' + f(2 * D) + '" height="' + f(2 * D) + '" fill="url(#' + pm + ')"/>';
    }
    out += g + tex + '</g>';
    return out;
  }

  function minuteTrack(ctx, s, D, opts) {
    opts = opts || {};
    var out = '', col = s.print;
    var r1 = D * (opts.r1 || 0.955), r2 = D * 0.995;
    for (var m = 0; m < 60; m++) {
      var five = m % 5 === 0;
      if (opts.skipFive && five) continue;
      var a = pt(five ? D * (opts.r1 ? opts.r1 - 0.03 : 0.93) : r1, m * 6), b = pt(r2, m * 6);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + col + '" stroke-opacity="' + (five ? 0.9 : 0.6) + '" stroke-width="' + f(five ? D * 0.014 : D * 0.007) + '"/>';
      if (opts.fifths) {
        for (var q = 1; q < 5; q++) {
          var aa = pt(D * 0.975, m * 6 + q * 1.2), bb = pt(r2, m * 6 + q * 1.2);
          out += '<line x1="' + aa[0] + '" y1="' + aa[1] + '" x2="' + bb[0] + '" y2="' + bb[1] + '" stroke="' + col + '" stroke-opacity=".45" stroke-width="' + f(D * 0.004) + '"/>';
        }
      }
    }
    return out;
  }

  /* ---------------- markers ---------------- */
  function appliedRect(ctx, s, D, a, rOut, rIn, w, opts) {
    opts = opts || {};
    var metal = s.markers.metal;
    var y1 = CY - rOut, h = rOut - rIn;
    var out = '<g transform="rotate(' + f(a) + ' ' + CX + ' ' + CY + ')">';
    out += '<rect x="' + f(CX - w / 2) + '" y="' + f(y1) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(w * 0.12) + '" fill="' + ctx.grad(metal, 'brush') + '"/>';
    if (opts.lume) {
      var i = w * 0.22;
      out += '<rect x="' + f(CX - w / 2 + i) + '" y="' + f(y1 + i) + '" width="' + f(w - 2 * i) + '" height="' + f(h - 2 * i) + '" rx="' + f(w * 0.08) + '" fill="' + (opts.fill || s.lume) + '"/>';
    } else {
      out += '<rect x="' + f(CX) + '" y="' + f(y1) + '" width="' + f(w / 2) + '" height="' + f(h) + '" fill="#000" fill-opacity=".18"/>';
    }
    return out + '</g>';
  }

  function circleMarker(ctx, s, D, a, r, size, lume) {
    var p = pt(r, a);
    var out = '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + f(size) + '" fill="' + ctx.grad(s.markers.metal, 'polish') + '"/>';
    if (lume !== false) out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + f(size * 0.76) + '" fill="' + s.lume + '"/>';
    return out;
  }

  function triMarker(ctx, s, D, rOut, rIn, w, lume) {
    var out = '<polygon points="' + poly([[CX - w / 2, CY - rOut], [CX + w / 2, CY - rOut], [CX, CY - rIn]]) + '" fill="' + ctx.grad(s.markers.metal, 'polish') + '"/>';
    if (lume !== false) {
      var i = w * 0.16;
      out += '<polygon points="' + poly([[CX - w / 2 + i * 1.6, CY - rOut + i], [CX + w / 2 - i * 1.6, CY - rOut + i], [CX, CY - rIn - i * 2]]) + '" fill="' + s.lume + '"/>';
    }
    return out;
  }

  function gemMarker(ctx, s, a, r, size, color) {
    var p = pt(r, a);
    var id = ctx.u('dg');
    if (!ctx.seen[id]) {
      ctx.seen[id] = 1;
      ctx.add('<radialGradient id="' + id + '" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e6edf5"/><stop offset="1" stop-color="#8f9caa"/></radialGradient>');
    }
    return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + f(size * 1.18) + '" fill="' + ctx.grad(s.markers.metal, 'polish') + '"/>' +
      '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + f(size) + '" fill="' + (color || 'url(#' + id + ')') + '"/>' +
      '<circle cx="' + f(p[0] - size * 0.3) + '" cy="' + f(p[1] - size * 0.3) + '" r="' + f(size * 0.22) + '" fill="#fff" opacity=".9"/>';
  }

  function numeral(ctx, s, a, r, txt, size, opts) {
    opts = opts || {};
    var p = pt(r, a);
    var fill = opts.fill || ctx.grad(s.markers.metal, 'polish');
    var rot = opts.radial ? ' transform="rotate(' + f(a) + ' ' + p[0] + ' ' + p[1] + ')"' : '';
    return '<text x="' + p[0] + '" y="' + p[1] + '"' + rot + ' text-anchor="middle" dominant-baseline="central" font-size="' + f(size) + '" font-family="' + (opts.serif ? "'Cormorant Garamond',Georgia,serif" : 'Inter,Helvetica,Arial,sans-serif') + '" font-weight="' + (opts.weight || 600) + '" fill="' + fill + '"' + (opts.stroke ? ' stroke="' + opts.stroke + '" stroke-width="' + (opts.sw || 0.8) + '"' : '') + '>' + esc(txt) + '</text>';
  }

  var ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  function markers(ctx, s, D) {
    var t = s.markers.type, out = '';
    var skip = {};
    (s.markers.skip || []).forEach(function (h) { skip[h] = 1; });
    if (s.date) skip[3] = 1;
    if (s.chrono) { skip[3] = 1; skip[6] = 1; skip[9] = 1; }
    if (s.smallSeconds) skip[6] = 1;
    if (s.day) skip[0] = skip[0] || (t !== 'roman' && t !== 'index' && t !== 'diamond' && t !== 'baguette' ? 0 : 0);
    var lume = s.markers.lume;
    var outerR = s.sky ? D * 0.84 : D * 0.92;

    for (var h = 0; h < 12; h++) {
      if (skip[h]) continue;
      var a = h * 30;
      if (t === 'sub') {
        if (h === 0) out += triMarker(ctx, s, D, D * 0.93, D * 0.68, D * 0.24);
        else if (h % 3 === 0) out += appliedRect(ctx, s, D, a, D * 0.93, D * 0.66, D * 0.1, { lume: true });
        else out += circleMarker(ctx, s, D, a, D * 0.83, D * 0.085);
      } else if (t === 'explorer') {
        if (h === 0) out += triMarker(ctx, s, D, D * 0.93, D * 0.7, D * 0.22);
        else if (h % 3 === 0) out += numeral(ctx, s, a, D * 0.74, String(h), D * 0.27, { weight: 600, stroke: s.lume, sw: 0.5 });
        else out += appliedRect(ctx, s, D, a, D * 0.93, D * 0.72, D * 0.075, { lume: true });
      } else if (t === 'airking') {
        if (h === 0) out += triMarker(ctx, s, D, D * 0.8, D * 0.6, D * 0.18);
        else if (h % 3 === 0) out += numeral(ctx, s, a, D * 0.62, String(h), D * 0.3, { weight: 600, fill: s.print });
      } else if (t === 'roman') {
        if (h === 0 && s.day) continue;
        out += numeral(ctx, s, a, D * 0.75, ROMAN[h], D * (h === 0 ? 0.2 : 0.18), { serif: true, weight: 600, radial: true, stroke: s.markers.outline || null, sw: 0.6 });
      } else if (t === 'arabic') {
        if (h === 0 && s.day) continue;
        out += numeral(ctx, s, a, D * 0.76, String(h === 0 ? 12 : h), D * 0.2, { weight: 500 });
      } else if (t === 'diamond' || t === 'sapphire') {
        if (h === 0 && s.day) continue;
        if ((h === 6 || h === 9) && s.markers.roman69) {
          out += numeral(ctx, s, a, D * 0.75, ROMAN[h], D * 0.18, { serif: true, radial: true });
          continue;
        }
        out += gemMarker(ctx, s, a, D * 0.83, D * (h === 0 ? 0.07 : 0.055), s.markers.stone);
      } else if (t === 'baguette') {
        if (h === 0 && s.day) continue;
        var g = ctx.u('bag');
        if (!ctx.seen[g]) { ctx.seen[g] = 1; ctx.add('<linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#dfe7f0"/><stop offset="1" stop-color="#97a5b4"/></linearGradient>'); }
        out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.72, D * 0.085, { lume: true, fill: s.markers.stone || 'url(#' + g + ')' });
      } else if (t === 'dot') {
        out += circleMarker(ctx, s, D, a, D * 0.85, D * 0.05, false);
      } else if (t === '1908') {
        if (h === 0) out += numeral(ctx, s, a, D * 0.74, '12', D * 0.2, { weight: 400, fill: s.markers.print || ctx.grad(s.markers.metal, 'polish') });
        else if (h === 3 || h === 9) out += numeral(ctx, s, a, D * 0.75, String(h), D * 0.2, { weight: 400 });
        else out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.8, D * 0.025, { lume: false });
      } else if (t === 'stick') {
        out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.76, D * 0.03, { lume: false });
      } else if (t === 'none') {
        // no hour markers
      } else { // index
        var big = h === 0 && !s.day;
        var rOut = outerR, rIn = s.sky ? D * 0.66 : D * 0.7;
        if (s.chrono) { rOut = D * 0.92; rIn = D * 0.78; }
        if (big) {
          out += appliedRect(ctx, s, D, -3.2, rOut, rIn, D * 0.06, { lume: lume });
          out += appliedRect(ctx, s, D, 3.2, rOut, rIn, D * 0.06, { lume: lume });
        } else if (h === 0 && s.day) {
          // day window occupies 12
        } else {
          out += appliedRect(ctx, s, D, a, rOut, rIn, D * 0.065, { lume: lume });
        }
      }
    }
    if (t === 'airking') {
      var nums = [];
      for (var m = 5; m <= 55; m += 5) nums.push(m);
      nums.forEach(function (m) {
        out += numeral(ctx, s, m * 6, D * 0.87, (m < 10 ? '0' : '') + m, D * 0.075, { weight: 500, fill: s.print });
      });
    }
    return out;
  }

  /* ---------------- complications ---------------- */
  function dateWindow(ctx, s, D) {
    var x = CX + D * 0.7, w = D * 0.25, h = D * 0.2;
    var bg = s.dateBg || '#fbfbf8', fg = s.dateFg || '#111';
    var out = '<rect x="' + f(x - w / 2) + '" y="' + f(CY - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(D * 0.015) + '" fill="' + bg + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width="' + f(D * 0.018) + '"/>';
    out += '<text x="' + f(x) + '" y="' + f(CY + D * 0.005) + '" text-anchor="middle" dominant-baseline="central" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="600" font-size="' + f(D * (s.cyclops === false ? 0.12 : 0.16)) + '" fill="' + fg + '">28</text>';
    return out;
  }

  function cyclops(ctx, s, D) {
    var x = CX + D * 0.7, w = D * 0.34, h = D * 0.28;
    var g = ctx.u('cyc');
    ctx.add('<linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>');
    return '<rect x="' + f(x - w / 2) + '" y="' + f(CY - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(D * 0.06) + '" fill="url(#' + g + ')" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>';
  }

  function dayWindow(ctx, s, D) {
    var out = '<path d="' + sector(D * 0.7, D * 0.55, -31, 31) + '" fill="' + (s.dateBg || '#fbfbf8') + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width="' + f(D * 0.016) + '"/>';
    var id = ctx.u('day');
    var rr = D * 0.603;
    var p1 = pt(rr, -30), p2 = pt(rr, 30);
    ctx.add('<path id="' + id + '" d="M' + p1 + 'A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + p2 + '"/>');
    out += '<text font-family="Inter,Helvetica,Arial,sans-serif" font-weight="700" font-size="' + f(D * 0.066) + '" letter-spacing=".3" fill="' + (s.dateFg || '#111') + '" dominant-baseline="central"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">WEDNESDAY</textPath></text>';
    return out;
  }

  function subdial(ctx, s, D, x, y, r, opts) {
    opts = opts || {};
    var ch = s.chrono || {};
    var sub = opts.fill || ch.sub || mix(s.dial.color, '#000', 0.15);
    var ring = opts.ring || ch.ring || ctx.flat(s.markers.metal, 1);
    var tickCol = lum(sub) > 0.3 ? '#1b1b1d' : '#f0f0ec';
    var out = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + sub + '"/>';
    if (ch.ringed !== false) out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="none" stroke="' + ring + '" stroke-width="' + f(D * 0.022) + '"/>';
    // concentric snailing
    out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 0.55) + '" fill="none" stroke="' + tickCol + '" stroke-opacity=".08" stroke-width="' + f(r * 0.6) + '" stroke-dasharray="1 1.6"/>';
    var n = opts.n || 30;
    for (var i = 0; i < n; i++) {
      var big = i % (n / 6) === 0;
      var a = pt(r * (big ? 0.7 : 0.8), i * 360 / n, x, y), b = pt(r * 0.93, i * 360 / n, x, y);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + tickCol + '" stroke-width="' + f(big ? 1.4 : 0.6) + '"/>';
    }
    var ang = opts.hand == null ? 200 : opts.hand;
    var e = pt(r * 0.82, ang, x, y);
    out += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + (opts.handColor || tickCol) + '" stroke-width="' + f(D * 0.016) + '" stroke-linecap="round"/>';
    out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(D * 0.022) + '" fill="' + (opts.handColor || tickCol) + '"/>';
    return out;
  }

  function chronograph(ctx, s, D) {
    var r = D * 0.235, d = D * 0.46;
    return subdial(ctx, s, D, CX + d, CY, r, { hand: 30 }) +
      subdial(ctx, s, D, CX, CY + d, r, { n: 24, hand: 150 }) +
      subdial(ctx, s, D, CX - d, CY, r, { n: 24, hand: 250 });
  }

  function skyDweller(ctx, s, D) {
    var out = '';
    var y = CY + D * 0.2, r = D * 0.34;
    var discCol = s.dial.light ? mix(s.dial.color, '#000', 0.08) : mix(s.dial.color, '#000', 0.25);
    var ringCol = s.dial.light ? mix(s.dial.color, '#000', 0.18) : mix(s.dial.color, '#fff', 0.1);
    out += '<circle cx="' + CX + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + discCol + '" stroke="' + ctx.flat(s.markers.metal, 1) + '" stroke-width="' + f(D * 0.012) + '"/>';
    out += '<path d="' + annulus(r * 0.98, r * 0.72, CX, y) + '" fill-rule="evenodd" fill="' + ringCol + '"/>';
    for (var i = 0; i < 24; i++) {
      var a = pt(r * 0.76, i * 15, CX, y), b = pt(r * 0.95, i * 15, CX, y);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + s.print + '" stroke-width="' + (i % 6 === 0 ? 1.4 : 0.6) + '"/>';
    }
    out += '<polygon points="' + poly([[CX - D * 0.035, y - r * 1.02], [CX + D * 0.035, y - r * 1.02], [CX, y - r * 0.82]]) + '" fill="#c4262e"/>';
    // month apertures next to each hour
    for (var h = 0; h < 12; h++) {
      if (h === 3 && s.date) continue;
      var p = pt(D * 0.9, h * 30);
      out += '<rect x="' + f(p[0] - D * 0.035) + '" y="' + f(p[1] - D * 0.035) + '" width="' + f(D * 0.07) + '" height="' + f(D * 0.07) + '" transform="rotate(' + (h * 30) + ' ' + p[0] + ' ' + p[1] + ')" fill="' + (h === 1 ? '#c4262e' : (s.dial.light ? '#ffffff' : '#0d0d0f')) + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width=".7"/>';
    }
    return out;
  }

  function regatta(ctx, s, D) {
    var out = '';
    for (var i = 0; i < 10; i++) {
      var a1 = i * 6 + 0.6, a2 = (i + 1) * 6 - 0.6;
      out += '<path d="' + sector(D * 0.9, D * 0.74, a1, a2) + '" fill="' + (i < 5 ? '#1f5fbf' : '#c62f37') + '" opacity="' + f(0.55 + i * 0.045) + '"/>';
    }
    out += subdial(ctx, s, D, CX, CY + D * 0.5, D * 0.18, { n: 12, fill: mix(s.dial.color, '#000', 0.05), ring: ctx.flat(s.markers.metal, 1), hand: 120 });
    return out;
  }

  function smallSeconds(ctx, s, D) {
    var y = CY + D * 0.5, r = D * 0.2;
    var col = s.dial.light ? mix(s.dial.color, '#000', 0.05) : mix(s.dial.color, '#fff', 0.04);
    var out = '<circle cx="' + CX + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + col + '" stroke="' + s.print + '" stroke-opacity=".4" stroke-width=".8"/>';
    for (var i = 0; i < 60; i++) {
      var big = i % 5 === 0;
      var a = pt(r * (big ? 0.78 : 0.86), i * 6, CX, y), b = pt(r * 0.95, i * 6, CX, y);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + s.print + '" stroke-opacity=".8" stroke-width="' + (big ? 1 : 0.5) + '"/>';
    }
    var e = pt(r * 0.85, 140, CX, y);
    out += '<line x1="' + CX + '" y1="' + f(y) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + ctx.flat(s.hands.metal, 2) + '" stroke-width="1.2"/>';
    out += '<circle cx="' + CX + '" cy="' + f(y) + '" r="' + f(D * 0.02) + '" fill="' + ctx.flat(s.hands.metal, 2) + '"/>';
    return out;
  }

  /* ---------------- hands ---------------- */
  function handGroup(inner, angle) {
    return '<g transform="rotate(' + f(angle) + ' ' + CX + ' ' + CY + ')">' + inner + '</g>';
  }
  function P(pts, D) { return poly(pts.map(function (p) { return [CX + p[0] * D, CY + p[1] * D]; })); }

  function hourHand(ctx, s, D) {
    var t = s.hands.type, m = ctx.grad(s.hands.metal, 'brush'), lume = s.lume, out = '';
    if (t === 'mercedes') {
      out += '<polygon points="' + P([[-0.032, 0.08], [0.032, 0.08], [0.032, -0.31], [-0.032, -0.31]], D) + '" fill="' + m + '"/>';
      out += '<polygon points="' + P([[-0.016, -0.04], [0.016, -0.04], [0.016, -0.31], [-0.016, -0.31]], D) + '" fill="' + lume + '"/>';
      out += '<circle cx="' + CX + '" cy="' + f(CY - 0.4 * D) + '" r="' + f(0.088 * D) + '" fill="' + lume + '" stroke="' + m + '" stroke-width="' + f(0.022 * D) + '"/>';
      [0, 120, 240].forEach(function (a) {
        var e = pt(0.088 * D, a, CX, CY - 0.4 * D);
        out += '<line x1="' + CX + '" y1="' + f(CY - 0.4 * D) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + m + '" stroke-width="' + f(0.016 * D) + '"/>';
      });
      out += '<polygon points="' + P([[-0.04, -0.48], [0.04, -0.48], [0, -0.58]], D) + '" fill="' + m + '"/>';
      out += '<polygon points="' + P([[-0.022, -0.49], [0.022, -0.49], [0, -0.55]], D) + '" fill="' + lume + '"/>';
    } else if (t === 'leaf' || t === 'dauphine') {
      out += '<path d="M' + CX + ',' + f(CY + 0.05 * D) + 'C' + f(CX + 0.05 * D) + ',' + f(CY - 0.12 * D) + ' ' + f(CX + 0.04 * D) + ',' + f(CY - 0.36 * D) + ' ' + CX + ',' + f(CY - 0.52 * D) + 'C' + f(CX - 0.04 * D) + ',' + f(CY - 0.36 * D) + ' ' + f(CX - 0.05 * D) + ',' + f(CY - 0.12 * D) + ' ' + CX + ',' + f(CY + 0.05 * D) + 'Z" fill="' + m + '"/>';
      out += '<path d="M' + CX + ',' + f(CY + 0.05 * D) + 'C' + f(CX + 0.05 * D) + ',' + f(CY - 0.12 * D) + ' ' + f(CX + 0.04 * D) + ',' + f(CY - 0.36 * D) + ' ' + CX + ',' + f(CY - 0.52 * D) + 'Z" fill="#000" fill-opacity=".2"/>';
    } else {
      out += '<polygon points="' + P([[-0.034, 0.06], [0.034, 0.06], [0.034, -0.45], [0, -0.53], [-0.034, -0.45]], D) + '" fill="' + m + '"/>';
      if (s.markers.lume || t === 'baton-lume') out += '<polygon points="' + P([[-0.016, -0.08], [0.016, -0.08], [0.016, -0.44], [0, -0.48], [-0.016, -0.44]], D) + '" fill="' + lume + '"/>';
      else out += '<polygon points="' + P([[0, 0.06], [0.034, 0.06], [0.034, -0.45], [0, -0.53]], D) + '" fill="#000" fill-opacity=".2"/>';
    }
    return out;
  }

  function minuteHand(ctx, s, D) {
    var t = s.hands.type, m = ctx.grad(s.hands.metal, 'brush'), lume = s.lume, out = '';
    if (t === 'leaf' || t === 'dauphine') {
      out += '<path d="M' + CX + ',' + f(CY + 0.06 * D) + 'C' + f(CX + 0.04 * D) + ',' + f(CY - 0.2 * D) + ' ' + f(CX + 0.03 * D) + ',' + f(CY - 0.6 * D) + ' ' + CX + ',' + f(CY - 0.86 * D) + 'C' + f(CX - 0.03 * D) + ',' + f(CY - 0.6 * D) + ' ' + f(CX - 0.04 * D) + ',' + f(CY - 0.2 * D) + ' ' + CX + ',' + f(CY + 0.06 * D) + 'Z" fill="' + m + '"/>';
      out += '<path d="M' + CX + ',' + f(CY + 0.06 * D) + 'C' + f(CX + 0.04 * D) + ',' + f(CY - 0.2 * D) + ' ' + f(CX + 0.03 * D) + ',' + f(CY - 0.6 * D) + ' ' + CX + ',' + f(CY - 0.86 * D) + 'Z" fill="#000" fill-opacity=".2"/>';
      return out;
    }
    var len = s.chrono ? 0.9 : 0.86;
    if (t === 'mercedes') {
      out += '<polygon points="' + P([[-0.03, 0.08], [0.03, 0.08], [0.036, -0.7], [0, -len - 0.02], [-0.036, -0.7]], D) + '" fill="' + m + '"/>';
      out += '<polygon points="' + P([[-0.018, -0.1], [0.018, -0.1], [0.022, -0.69], [0, -len + 0.06], [-0.022, -0.69]], D) + '" fill="' + lume + '"/>';
    } else {
      out += '<polygon points="' + P([[-0.026, 0.07], [0.026, 0.07], [0.026, -len + 0.06], [0, -len], [-0.026, -len + 0.06]], D) + '" fill="' + m + '"/>';
      if (s.markers.lume) out += '<polygon points="' + P([[-0.012, -0.12], [0.012, -0.12], [0.012, -len + 0.08], [0, -len + 0.05], [-0.012, -len + 0.08]], D) + '" fill="' + lume + '"/>';
      else out += '<polygon points="' + P([[0, 0.07], [0.026, 0.07], [0.026, -len + 0.06], [0, -len]], D) + '" fill="#000" fill-opacity=".2"/>';
    }
    return out;
  }

  function secondsHand(ctx, s, D) {
    var col = s.hands.seconds || ctx.flat(s.hands.metal, 1), out = '';
    if (s.hands.milgauss) {
      var z = [[0, 0.18], [0, -0.42], [0.04, -0.47], [-0.04, -0.55], [0.04, -0.63], [0, -0.68], [0, -0.9]];
      out += '<polyline points="' + P(z, D) + '" fill="none" stroke="' + (s.hands.seconds || '#f07c1c') + '" stroke-width="' + f(D * 0.016) + '" stroke-linejoin="round"/>';
      return out;
    }
    out += '<line x1="' + CX + '" y1="' + f(CY + 0.2 * D) + '" x2="' + CX + '" y2="' + f(CY - 0.9 * D) + '" stroke="' + col + '" stroke-width="' + f(D * 0.012) + '"/>';
    if (s.markers.lume && !s.chrono) out += '<circle cx="' + CX + '" cy="' + f(CY - 0.62 * D) + '" r="' + f(D * 0.04) + '" fill="' + s.lume + '" stroke="' + col + '" stroke-width="' + f(D * 0.012) + '"/>';
    out += '<rect x="' + f(CX - D * 0.014) + '" y="' + f(CY + 0.08 * D) + '" width="' + f(D * 0.028) + '" height="' + f(D * 0.13) + '" rx="' + f(D * 0.01) + '" fill="' + col + '"/>';
    if (s.hands.redTip) out += '<line x1="' + CX + '" y1="' + f(CY - 0.78 * D) + '" x2="' + CX + '" y2="' + f(CY - 0.9 * D) + '" stroke="#c62f37" stroke-width="' + f(D * 0.014) + '"/>';
    return out;
  }

  function gmtHand(ctx, s, D) {
    var col = s.gmt;
    return '<line x1="' + CX + '" y1="' + f(CY + 0.05 * D) + '" x2="' + CX + '" y2="' + f(CY - 0.82 * D) + '" stroke="' + col + '" stroke-width="' + f(D * 0.014) + '"/>' +
      '<polygon points="' + P([[-0.065, -0.79], [0.065, -0.79], [0, -0.95]], D) + '" fill="' + col + '" stroke="' + ctx.flat(s.hands.metal, 2) + '" stroke-width=".6"/>' +
      '<polygon points="' + P([[-0.03, -0.81], [0.03, -0.81], [0, -0.89]], D) + '" fill="' + s.lume + '"/>';
  }

  function hands(ctx, s, D) {
    var shadow = ctx.u('hsh');
    ctx.add('<filter id="' + shadow + '" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.6" dy="2.6" stdDeviation="1.6" flood-color="#000" flood-opacity=".45"/></filter>');
    var hourA = 304.8, minA = 57.6, secA = s.chrono ? 0 : 216;
    var out = '<g filter="url(#' + shadow + ')">';
    if (s.gmt) out += handGroup(gmtHand(ctx, s, D), 105);
    out += handGroup(hourHand(ctx, s, D), hourA);
    out += handGroup(minuteHand(ctx, s, D), minA);
    if (!s.noSeconds) out += handGroup(secondsHand(ctx, s, D), secA);
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D * 0.05) + '" fill="' + ctx.grad(s.hands.metal, 'polish') + '"/>';
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D * 0.018) + '" fill="' + ctx.flat(s.hands.metal, 2) + '"/>';
    return out + '</g>';
  }

  /* ---------------- assembly ---------------- */
  function svg(look, opts) {
    opts = opts || {};
    var s = normalize(look);
    var ctx = new Ctx(opts.seed || JSON.stringify(look).slice(0, 200));
    var R = 84 + (Math.min(s.size, 50) - 26) * 2.15;
    if (s.size > 44) R = 84 + (44 - 26) * 2.15 + (s.size - 44) * 1.2;
    var geo = bezelGeometry(s, R), Rb = geo[0], Ri = geo[1];
    var rehaut = /diver|gmt|tachy|yacht|exp2|deepsea|yacht2/.test(s.bezel.type) ? 0.94 : 0.965;
    var D = Ri * rehaut;

    var body = '';
    // shadow
    var shf = ctx.u('sh');
    ctx.add('<filter id="' + shf + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + f(R * 0.09) + '"/></filter>');
    body += '<ellipse cx="' + f(CX + R * 0.06) + '" cy="' + f(CY + R * 0.1) + '" rx="' + f(R * 1.02) + '" ry="' + f(R * 1.05) + '" fill="#000" opacity=".28" filter="url(#' + shf + ')"/>';

    body += bracelet(ctx, s, R);
    body += lugs(ctx, s, R);
    body += crown(ctx, s, R);
    // case
    body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(R) + '" fill="' + ctx.grad(s.metal, 'radial') + '"/>';
    body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(R - 0.8) + '" fill="none" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".55" stroke-width="1.2"/>';
    if (s.bezel.type === 'deepsea') {
      body += '<path d="' + annulus(R, R * 0.93) + '" fill-rule="evenodd" fill="' + ctx.grad(s.metal, 'bezel') + '"/>';
    }
    body += bezel(ctx, s, R, Rb, Ri);
    // rehaut / flange
    var rehautCol = s.rehaut || (s.dial.light ? mix(s.dial.color, '#000', 0.06) : mix(s.dial.color, '#000', 0.2));
    body += '<path d="' + annulus(Ri, D) + '" fill-rule="evenodd" fill="' + rehautCol + '"/>';
    if (rehaut < 0.95) {
      var rc = 2 * Math.PI * ((Ri + D) / 2);
      body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f((Ri + D) / 2) + '" fill="none" stroke="' + s.print + '" stroke-opacity=".35" stroke-width="' + f((Ri - D) * 0.5) + '" stroke-dasharray="' + f(rc / 240) + ' ' + f(rc / 240) + '"/>';
    }
    // dial
    body += dialBase(ctx, s, D);
    if (s.chrono) body += minuteTrack(ctx, s, D, { fifths: true, r1: 0.95 });
    else if (!s.noTrack) body += minuteTrack(ctx, s, D, s.dress ? { r1: 0.975 } : {});
    if (s.chrono) body += chronograph(ctx, s, D);
    if (s.sky) body += skyDweller(ctx, s, D);
    if (s.regatta) body += regatta(ctx, s, D);
    if (s.smallSeconds) body += smallSeconds(ctx, s, D);
    body += markers(ctx, s, D);
    if (s.date) body += dateWindow(ctx, s, D);
    if (s.day) body += dayWindow(ctx, s, D);
    body += hands(ctx, s, D);
    if (s.date && s.cyclops !== false) body += cyclops(ctx, s, D);
    // crystal glare
    var gl = ctx.u('gl');
    ctx.add('<linearGradient id="' + gl + '" x1=".1" y1="0" x2=".7" y2=".75"><stop offset="0" stop-color="#fff" stop-opacity="' + (s.vintage ? 0.26 : 0.16) + '"/><stop offset=".44" stop-color="#fff" stop-opacity=".03"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>');
    body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(Ri) + '" fill="url(#' + gl + ')"/>';
    if (s.crystalTint) body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(Ri) + '" fill="' + s.crystalTint + '" opacity=".14"/>';

    var vb = opts.view === 'dial'
      ? [CX - R * 1.08, CY - R * 1.08, R * 2.16, R * 2.16]
      : opts.view === 'detail'
        ? [CX + R * 0.05, CY - R * 0.62, R * 1.2, R * 1.2]
        : [0, 0, W, H];
    var attrs = 'xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(f).join(' ') + '" role="img"' +
      (opts.title ? ' aria-label="' + esc(opts.title).replace(/"/g, '&quot;') + '"' : ' aria-hidden="true"') +
      (opts.className ? ' class="' + opts.className + '"' : '');
    return '<svg ' + attrs + '><defs>' + ctx.defs.join('') + '</defs>' + body + '</svg>';
  }

  global.WatchRender = { svg: svg, METALS: METALS, mix: mix };
})(window);

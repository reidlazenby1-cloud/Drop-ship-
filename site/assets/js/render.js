/*
 * Watch renderer
 * ------------------------------------------------------------------
 * Draws a front-on illustration of a watch as an SVG string from a
 * plain description ("look") stored with each catalog entry. It is the
 * fallback image for watches that have no photograph yet.
 *
 * No logos, crowns or brand text are drawn: the illustrations are
 * generic depictions of case, bezel, dial, hands and bracelet.
 *
 * Case shapes: round (default), cushion (Panerai), octagon (Royal Oak),
 * tonneau (Richard Mille) and square (Monaco).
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
    rose:     ['#ffe2d3', '#df9c84', '#a65f47', '#f2bea7', '#6c3a2a'],
    titanium: ['#c6c8cb', '#9a9ca0', '#686b70', '#b2b4b7', '#4a4c50'],
    bronze:   ['#f2d29d', '#c08d50', '#7e5429', '#ddb074', '#4a3015'],
    ceramic:  ['#707175', '#2c2d30', '#0e0e10', '#47484c', '#000000'],
    carbon:   ['#626367', '#2e2f32', '#131315', '#424346', '#000000'],
    whiteceramic: ['#ffffff', '#efeeea', '#c9c8c3', '#f8f7f4', '#a19f9a'],
    rubber:   ['#404044', '#1f1f22', '#0c0c0d', '#2c2c2f', '#000000'],
    black:    ['#55575b', '#2a2b2e', '#111214', '#3b3c3f', '#000000']
  };
  var FONT = 'Inter,Helvetica,Arial,sans-serif';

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
  function poly(points) { return points.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' '); }
  function pathOf(points) { return 'M' + points.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join('L') + 'Z'; }
  function regular(n, r, rot, cx, cy) {
    var pts = [];
    for (var i = 0; i < n; i++) pts.push(pt(r, rot + i * 360 / n, cx, cy));
    return pts;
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
  function rectEl(x, y, w, h, attrs) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" ' + (attrs || '') + '/>'; }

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
    satin: function (k, m) {
      return '<linearGradient id="' + k + '" x1="0" y1="0" x2=".35" y2="1">' +
        '<stop offset="0" stop-color="' + m[3] + '"/><stop offset=".5" stop-color="' + m[1] + '"/>' +
        '<stop offset="1" stop-color="' + m[3] + '"/></linearGradient>';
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
  Ctx.prototype.pal = function (metal) {
    return METALS[metal] || (metal && metal.charAt(0) === '#' ? palette(metal) : METALS.steel);
  };
  Ctx.prototype.grad = function (metal, kind) {
    var m = this.pal(metal);
    var key = this.u(kind + '-' + String(metal).replace('#', 'c'));
    if (!this.seen[key]) { this.seen[key] = 1; this.defs.push(GRADS[kind](key, m)); }
    return 'url(#' + key + ')';
  };
  Ctx.prototype.flat = function (metal, i) { return this.pal(metal)[i == null ? 1 : i]; };

  /* ---------------- spec normalisation ---------------- */
  var NEUTRAL = { steel: 1, white: 1, platinum: 1, titanium: 1, ceramic: 1, carbon: 1, black: 1, whiteceramic: 1 };
  function metalTone(m) {
    if (m === 'yellow' || m === 'everose' || m === 'rose' || m === 'bronze') return m;
    return 'white';
  }

  function normalize(look) {
    var s = JSON.parse(JSON.stringify(look || {}));
    s.shape = s.shape || 'round';
    s.size = s.size || 40;
    s.metal = s.metal || 'steel';
    s.bezelMetal = s.bezelMetal || s.metal;
    s.crownMetal = s.crownMetal || s.bezelMetal;
    s.bezel = s.bezel || {};
    if (typeof s.bezel === 'string') s.bezel = { type: s.bezel };
    s.bezel.type = s.bezel.type || (s.shape === 'octagon' ? 'octagon' : 'smooth');
    s.dial = s.dial || {};
    if (typeof s.dial === 'string') s.dial = { color: s.dial };
    s.dial.color = s.dial.color || '#e9e9e6';
    s.dial.finish = s.dial.finish || 'sunray';
    var light = lum(s.dial.color) > 0.3;
    s.dial.light = light;
    s.print = s.print || (light ? '#1b1b1d' : '#eeeeea');
    s.markers = s.markers || { type: 'index' };
    if (typeof s.markers === 'string') s.markers = { type: s.markers };
    s.markers.type = s.markers.type || 'index';
    s.markers.metal = s.markers.metal || metalTone(NEUTRAL[s.bezelMetal] ? s.metal : s.bezelMetal);
    if (s.markers.lume == null) s.markers.lume = /sub|explorer|airking|index-lume|panerai|california|bigindex|rm|monaco/.test(s.markers.type);
    s.lume = s.lume || (s.vintage ? '#e7cf98' : '#f3f4ee');
    s.hands = s.hands || { type: 'baton' };
    if (typeof s.hands === 'string') s.hands = { type: s.hands };
    s.hands.metal = s.hands.metal || s.markers.metal;
    s.bracelet = s.bracelet || { type: 'oyster' };
    if (typeof s.bracelet === 'string') s.bracelet = { type: s.bracelet };
    s.bracelet.type = s.bracelet.type || 'oyster';
    s.bracelet.metal = s.bracelet.metal || s.metal;
    s.bracelet.center = s.bracelet.center || s.bracelet.metal;
    if (s.guards == null) s.guards = s.shape === 'round' && (/diver|gmt|tachy|yacht|exp2|deepsea|dodecagon/.test(s.bezel.type) || !!s.sport);
    s.datePos = s.datePos || 3;
    if (s.chrono && !s.chrono.layout) s.chrono.layout = '3-6-9';
    return s;
  }

  /* ---------------- bracelets and straps ---------------- */
  function braceletWidth(s, R) {
    var t = s.bracelet.type;
    if (s.shape === 'cushion') return R * (s.bracelet.wide ? 0.55 : 0.52);
    if (s.shape === 'octagon') return t === 'royaloak' ? R * 0.74 : R * (s.offshore ? 0.6 : 0.58);
    if (t === 'integrated') return R * 0.6;
    if (t === 'rubber') return R * (s.bracelet.wide ? 0.56 : 0.5);
    if (t === 'leather' || t === 'alligator') return R * (s.bracelet.wide ? 0.55 : 0.47);
    return R * 0.52;
  }

  // o: { start: distance from centre where the bracelet begins, wL: half width at start }
  function linkRows(ctx, s, R, side, cols, rowH, o) {
    o = o || {};
    var y0 = CY + side * (o.start || R * 1.1);
    var yEnd = side < 0 ? -10 : H + 10;
    var wL = o.wL || braceletWidth(s, R), wE = wL * (o.taper || 0.86);
    var span = Math.abs(yEnd - y0);
    var out = '';
    var gap = o.gap == null ? Math.max(1.4, R * 0.018) : o.gap;
    function half(y) { return wL + (wE - wL) * Math.min(1, Math.abs(y - y0) / span); }
    var hb0 = half(y0), hb1 = half(yEnd);
    out += '<polygon points="' + poly([[CX - hb0, y0], [CX + hb0, y0], [CX + hb1, yEnd], [CX - hb1, yEnd]]) + '" fill="' + (o.base || ctx.flat(s.bracelet.metal, 4)) + '"/>';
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
        if (col.round) {
          var rx = Math.min((xa1 - xa0) / 2, h * 0.45);
          var cxm = (xa0 + xb0 + xa1 + xb1) / 4, wHalf = (xa1 - xa0) / 2 - g;
          out += rectEl(cxm - wHalf, Math.min(yA, yB), wHalf * 2, Math.abs(yB - yA), 'rx="' + f(rx) + '" fill="' + fill + '"');
        } else {
          out += '<path d="M' + f(xa0 + g) + ',' + f(yA) + 'L' + f(xa1 - g) + ',' + f(yA) + 'L' + f(xb1 - g) + ',' + f(yB) + 'L' + f(xb0 + g) + ',' + f(yB) + 'Z" fill="' + fill + '"/>';
          if (col.bevel) {
            out += '<path d="M' + f(xa0 + g) + ',' + f(yA) + 'L' + f(xb0 + g) + ',' + f(yB) + '" stroke="#fff" stroke-opacity=".55" stroke-width="' + f(R * 0.02) + '"/>';
            out += '<path d="M' + f(xa1 - g) + ',' + f(yA) + 'L' + f(xb1 - g) + ',' + f(yB) + '" stroke="#fff" stroke-opacity=".35" stroke-width="' + f(R * 0.02) + '"/>';
          }
        }
      }
    }
    return out;
  }

  function strap(ctx, s, R, side, o) {
    o = o || {};
    var y0 = CY + side * (o.start || R * 1.1), yEnd = side < 0 ? -10 : H + 10;
    var wL = o.wL || braceletWidth(s, R), wE = wL * 0.84;
    var t = s.bracelet.type;
    var color = s.bracelet.color || (t === 'oysterflex' || t === 'rubber' ? '#1c1c1e' : '#3b2418');
    var out = '<polygon points="' + poly([[CX - wL, y0], [CX + wL, y0], [CX + wE, yEnd], [CX - wE, yEnd]]) + '" fill="' + ctx.grad(color, 'brush') + '"/>';
    var span = Math.abs(yEnd - y0);
    if (t === 'oysterflex') {
      [0.34, 0.66].forEach(function (tt) {
        var xa = CX - wL + 2 * wL * tt, xb = CX - wE + 2 * wE * tt;
        out += '<line x1="' + f(xa) + '" y1="' + f(y0) + '" x2="' + f(xb) + '" y2="' + f(yEnd) + '" stroke="#000" stroke-opacity=".55" stroke-width="' + f(R * 0.018) + '"/>';
        out += '<line x1="' + f(xa + R * 0.02) + '" y1="' + f(y0) + '" x2="' + f(xb + R * 0.02) + '" y2="' + f(yEnd) + '" stroke="#fff" stroke-opacity=".08" stroke-width="' + f(R * 0.012) + '"/>';
      });
      var em = y0 + side * R * 0.16;
      out += '<polygon points="' + poly([[CX - wL, y0], [CX + wL, y0], [CX + wL * 0.99, em], [CX - wL * 0.99, em]]) + '" fill="' + ctx.grad(s.bracelet.metal, 'brush') + '"/>';
    } else if (t === 'rubber') {
      // moulded ribs across the strap
      for (var y = R * 0.09; y < span; y += R * 0.11) {
        var yy = y0 + side * y, hw = wL + (wE - wL) * (y / span);
        out += '<line x1="' + f(CX - hw * 0.86) + '" y1="' + f(yy) + '" x2="' + f(CX + hw * 0.86) + '" y2="' + f(yy) + '" stroke="#000" stroke-opacity=".45" stroke-width="' + f(R * 0.018) + '"/>';
        out += '<line x1="' + f(CX - hw * 0.86) + '" y1="' + f(yy - side * R * 0.014) + '" x2="' + f(CX + hw * 0.86) + '" y2="' + f(yy - side * R * 0.014) + '" stroke="#fff" stroke-opacity=".07" stroke-width="' + f(R * 0.01) + '"/>';
      }
    } else {
      if (t === 'alligator') {
        var rnd = ctx.rand;
        for (var ya = 0; ya < span; ya += R * 0.17) {
          var y1 = y0 + side * ya, y2 = y0 + side * (ya + R * 0.17);
          var hwa = wL + (wE - wL) * (ya / span);
          var n = 4, x = CX - hwa;
          for (var i = 0; i < n; i++) {
            var cw = (2 * hwa / n) * (0.8 + rnd() * 0.4);
            if (i === n - 1) cw = CX + hwa - x;
            out += rectEl(x + 1, Math.min(y1, y2) + 1, Math.max(1, cw - 2), R * 0.17 - 2, 'rx="' + f(R * 0.04) + '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1"');
            x += cw;
          }
        }
      }
      var inset = R * (s.bracelet.wide ? 0.07 : 0.06);
      var st = s.bracelet.stitch || mix(color, '#ffffff', 0.55);
      out += '<line x1="' + f(CX - wL + inset) + '" y1="' + f(y0) + '" x2="' + f(CX - wE + inset) + '" y2="' + f(yEnd) + '" stroke="' + st + '" stroke-opacity=".7" stroke-width="1.1" stroke-dasharray="3 2.4"/>';
      out += '<line x1="' + f(CX + wL - inset) + '" y1="' + f(y0) + '" x2="' + f(CX + wE - inset) + '" y2="' + f(yEnd) + '" stroke="' + st + '" stroke-opacity=".7" stroke-width="1.1" stroke-dasharray="3 2.4"/>';
    }
    return out;
  }

  function royalOakLinks(ctx, s, R, side, o) {
    var y0 = CY + side * o.start, yEnd = side < 0 ? -10 : H + 10;
    var wL = o.wL, wE = wL * 0.8, span = Math.abs(yEnd - y0);
    var m = s.bracelet.metal, out = '';
    function half(y) { return wL + (wE - wL) * Math.min(1, Math.abs(y - y0) / span); }
    out += '<polygon points="' + poly([[CX - half(y0), y0], [CX + half(y0), y0], [CX + half(yEnd), yEnd], [CX - half(yEnd), yEnd]]) + '" fill="' + ctx.flat(m, 4) + '"/>';
    var big = R * 0.3, small = R * 0.1, g = R * 0.012;
    for (var d = 0; d < span; d += big + small) {
      var ya = y0 + side * (d + g), yb = y0 + side * (d + big - g);
      var ha = half(ya), hb = half(yb);
      // large tapered link: satin top with polished bevelled edges
      out += '<path d="M' + f(CX - ha) + ',' + f(ya) + 'L' + f(CX + ha) + ',' + f(ya) + 'L' + f(CX + hb * 0.96) + ',' + f(yb) + 'L' + f(CX - hb * 0.96) + ',' + f(yb) + 'Z" fill="' + ctx.grad(m, 'brush') + '"/>';
      out += '<path d="M' + f(CX - ha) + ',' + f(ya) + 'L' + f(CX - hb * 0.96) + ',' + f(yb) + '" stroke="' + ctx.flat(m, 0) + '" stroke-width="' + f(R * 0.03) + '"/>';
      out += '<path d="M' + f(CX + ha) + ',' + f(ya) + 'L' + f(CX + hb * 0.96) + ',' + f(yb) + '" stroke="' + ctx.flat(m, 3) + '" stroke-width="' + f(R * 0.03) + '"/>';
      // small polished "H" link in the gap
      var yc = y0 + side * (d + big + small / 2), hc = half(yc) * 0.34;
      out += rectEl(CX - hc, yc - small * 0.36, hc * 2, small * 0.72, 'rx="' + f(R * 0.02) + '" fill="' + ctx.grad(m, 'polish') + '"');
    }
    return out;
  }

  function bracelet(ctx, s, R, o) {
    o = o || {};
    var t = s.bracelet.type, m = s.bracelet.metal, c = s.bracelet.center;
    var rowH = R * 0.3;
    var parts = '';
    [-1, 1].forEach(function (side) {
      if (t === 'leather' || t === 'alligator' || t === 'oysterflex' || t === 'rubber') { parts += strap(ctx, s, R, side, o); return; }
      if (t === 'royaloak') { parts += royalOakLinks(ctx, s, R, side, { start: o.start || R * 1.18, wL: o.wL || braceletWidth(s, R) }); return; }
      var cols;
      if (t === 'jubilee') {
        cols = [
          { a: 0, b: 0.28, metal: m, h: 1 },
          { a: 0.28, b: 0.43, metal: c, h: 0.5, kind: 'polish', round: true },
          { a: 0.43, b: 0.57, metal: c, h: 0.5, off: 0.25, kind: 'polish', round: true },
          { a: 0.57, b: 0.72, metal: c, h: 0.5, kind: 'polish', round: true },
          { a: 0.72, b: 1, metal: m, h: 1 }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.85, o);
      } else if (t === 'integrated') {
        cols = [
          { a: 0, b: 0.2, metal: m, h: 1 },
          { a: 0.2, b: 0.4, metal: c, h: 0.5, kind: 'polish' },
          { a: 0.4, b: 0.6, metal: m, h: 0.5, off: 0.25 },
          { a: 0.6, b: 0.8, metal: c, h: 0.5, kind: 'polish' },
          { a: 0.8, b: 1, metal: m, h: 1 }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.62, { gap: R * 0.012, start: o.start, wL: o.wL });
      } else if (t === 'president') {
        cols = [
          { a: 0, b: 0.34, metal: m, round: true, kind: 'polish' },
          { a: 0.34, b: 0.66, metal: c, round: true, kind: 'polish' },
          { a: 0.66, b: 1, metal: m, round: true, kind: 'polish' }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.55, o);
      } else if (t === 'pearlmaster') {
        cols = [
          { a: 0, b: 0.2, metal: m, round: true, kind: 'polish' },
          { a: 0.2, b: 0.4, metal: c, round: true, kind: 'polish', off: 0.5 },
          { a: 0.4, b: 0.6, metal: m, round: true, kind: 'polish' },
          { a: 0.6, b: 0.8, metal: c, round: true, kind: 'polish', off: 0.5 },
          { a: 0.8, b: 1, metal: m, round: true, kind: 'polish' }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.5, o);
      } else if (t === 'rivet') {
        cols = [{ a: 0, b: 0.3, metal: m }, { a: 0.3, b: 0.7, metal: c }, { a: 0.7, b: 1, metal: m }];
        parts += linkRows(ctx, s, R, side, cols, rowH * 0.45, o);
      } else { // oyster-type three-link bracelet
        cols = [
          { a: 0, b: 0.31, metal: m },
          { a: 0.31, b: 0.69, metal: c, kind: s.bracelet.polishedCenter ? 'polish' : 'brush' },
          { a: 0.69, b: 1, metal: m }
        ];
        parts += linkRows(ctx, s, R, side, cols, rowH, o);
      }
    });
    var mid = ctx.u('fade');
    ctx.add('<linearGradient id="' + mid + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' +
      '<stop offset="0" stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
      '<mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="url(#' + mid + 'g)"/></mask>');
    var sh = ctx.u('bsh');
    ctx.add('<linearGradient id="' + sh + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' +
      '<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>' +
      '<stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>');
    var wL = o.wL || braceletWidth(s, R);
    return '<g mask="url(#' + mid + ')">' + parts +
      rectEl(CX - wL - 2, 0, 2 * wL + 4, H, 'fill="url(#' + sh + ')"') + '</g>';
  }

  /* ---------------- round case: lugs and crown ---------------- */
  function lugs(ctx, s, R) {
    if (s.bracelet.type === 'integrated') {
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
      res += '<path d="M' + f(CX - lt + 2) + ',' + f(yT - side * r) + 'Q' + f(CX - lt) + ',' + f(CY + side * R * 0.9) + ' ' + f(CX - lw + 3) + ',' + f(yC) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none"/>';
      var yE = CY + side * R * 0.8;
      var lineCol = ctx.flat(s.bracelet.metal, 4);
      var t = s.bracelet.type;
      if (t === 'leather' || t === 'alligator' || t === 'rubber') {
        var col = s.bracelet.color || (t === 'rubber' ? '#1c1c1e' : '#3b2418');
        res += rectEl(CX - wL, Math.min(yE, yT), 2 * wL, Math.abs(yT - yE), 'fill="' + ctx.grad(col, 'brush') + '"');
      } else {
        res += rectEl(CX - wL, Math.min(yE, yT), 2 * wL, Math.abs(yT - yE), 'fill="' + ctx.grad(s.bracelet.metal, 'brush') + '"');
        res += '<line x1="' + f(CX - wL) + '" y1="' + f(yT) + '" x2="' + f(CX + wL) + '" y2="' + f(yT) + '" stroke="' + lineCol + '" stroke-width="1.4"/>';
      }
      res += '<line x1="' + f(CX - wL) + '" y1="' + f(Math.min(yE, yT)) + '" x2="' + f(CX - wL) + '" y2="' + f(Math.max(yE, yT)) + '" stroke="' + lineCol + '" stroke-opacity=".6"/>';
      res += '<line x1="' + f(CX + wL) + '" y1="' + f(Math.min(yE, yT)) + '" x2="' + f(CX + wL) + '" y2="' + f(Math.max(yE, yT)) + '" stroke="' + lineCol + '" stroke-opacity=".6"/>';
    });
    return res;
  }

  function crownCyl(ctx, cm, x0, w, h, ribs) {
    var out = rectEl(x0, CY - h / 2, w, h, 'rx="' + f(h * 0.1) + '" fill="' + ctx.grad(cm, 'vert') + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".5"');
    for (var i = 1; i < (ribs || 8); i++) {
      var y = CY - h / 2 + (h * i) / (ribs || 8);
      out += '<line x1="' + f(x0 + w * 0.12) + '" y1="' + f(y) + '" x2="' + f(x0 + w * 0.92) + '" y2="' + f(y) + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".35" stroke-width=".9"/>';
    }
    return out;
  }

  function pushers(ctx, s, R, radius, caps) {
    var out = '';
    [62, 118].forEach(function (a) {
      var p = pt(radius, a);
      var pw = R * 0.12, ph = R * 0.14;
      var g = '<g transform="rotate(' + (a - 90) + ' ' + p[0] + ' ' + p[1] + ')">';
      g += rectEl(p[0] - pw * 0.4, p[1] - ph / 2, pw, ph, 'rx="' + f(R * 0.02) + '" fill="' + ctx.grad(s.crownMetal, 'vert') + '" stroke="' + ctx.flat(s.crownMetal, 4) + '" stroke-opacity=".45"');
      g += rectEl(p[0] + pw * 0.5, p[1] - ph * 0.4, pw * 0.36, ph * 0.8, 'rx="' + f(R * 0.015) + '" fill="' + (caps || ctx.grad(s.crownMetal, 'vert')) + '"');
      out += g + '</g>';
    });
    return out;
  }

  function crown(ctx, s, R) {
    var out = '';
    var cm = s.crownMetal;
    if (s.chrono) out += pushers(ctx, s, R, R * 1.03);
    if (s.guards) {
      out += '<path d="M' + f(CX + R * 0.86) + ',' + f(CY - R * 0.3) + 'Q' + f(CX + R * 1.1) + ',' + f(CY - R * 0.26) + ' ' + f(CX + R * 1.1) + ',' + f(CY) +
        'Q' + f(CX + R * 1.1) + ',' + f(CY + R * 0.26) + ' ' + f(CX + R * 0.86) + ',' + f(CY + R * 0.3) + 'Z" fill="' + ctx.grad(s.metal, 'vert') + '"/>';
    }
    var x0 = CX + R * (s.guards ? 1.0 : 0.97), h = R * (s.thin ? 0.24 : 0.3);
    out += rectEl(x0 - R * 0.04, CY - h * 0.32, R * 0.06, h * 0.64, 'fill="' + ctx.flat(s.metal, 2) + '"');
    out += crownCyl(ctx, cm, x0, R * 0.15, h);
    if (s.leftCrown) out = '<g transform="translate(' + W + ',0) scale(-1,1)">' + out + '</g>';
    if (s.hev) { // helium escape valve at 10 o'clock
      var p = pt(R * 1.0, 300), hw = R * 0.1, hh = R * 0.2;
      out += '<g transform="rotate(' + (300 - 90) + ' ' + p[0] + ' ' + p[1] + ')">' +
        rectEl(p[0] - hw * 0.2, p[1] - hh / 2, hw, hh, 'rx="' + f(R * 0.03) + '" fill="' + ctx.grad(cm, 'vert') + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".5"') + '</g>';
    }
    return out;
  }

  /* ---------------- cushion case (Panerai) ---------------- */
  function cushionPath(a, b, rc, k) {
    var x0 = CX - a, x1 = CX + a, y0 = CY - b, y1 = CY + b, c = rc * 0.448;
    return 'M' + f(x0 + rc) + ',' + f(y0) +
      'Q' + f(CX) + ',' + f(y0 - k) + ' ' + f(x1 - rc) + ',' + f(y0) +
      'C' + f(x1 - c) + ',' + f(y0) + ' ' + f(x1) + ',' + f(y0 + c) + ' ' + f(x1) + ',' + f(y0 + rc) +
      'Q' + f(x1 + k) + ',' + f(CY) + ' ' + f(x1) + ',' + f(y1 - rc) +
      'C' + f(x1) + ',' + f(y1 - c) + ' ' + f(x1 - c) + ',' + f(y1) + ' ' + f(x1 - rc) + ',' + f(y1) +
      'Q' + f(CX) + ',' + f(y1 + k) + ' ' + f(x0 + rc) + ',' + f(y1) +
      'C' + f(x0 + c) + ',' + f(y1) + ' ' + f(x0) + ',' + f(y1 - c) + ' ' + f(x0) + ',' + f(y1 - rc) +
      'Q' + f(x0 - k) + ',' + f(CY) + ' ' + f(x0) + ',' + f(y0 + rc) +
      'C' + f(x0) + ',' + f(y0 + c) + ' ' + f(x0 + c) + ',' + f(y0) + ' ' + f(x0 + rc) + ',' + f(y0) + 'Z';
  }

  function cushionCase(ctx, s, R) {
    var a = R, b = R * 1.02, out = '';
    var wS = braceletWidth(s, R);
    var strapColor = s.bracelet.color || (s.bracelet.type === 'rubber' ? '#1c1c1e' : '#3b2418');
    if (s.wireLugs) {
      // Radiomir: soft cushion with wire loops
      out += '<path d="' + cushionPath(a * 0.97, b * 0.97, R * 0.5, R * 0.05) + '" fill="' + ctx.grad(s.metal, 'radial') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".5"/>';
      return { body: out, before: '', after: wireLugs(ctx, s, R, b) };
    }
    // Luminor lugs: straight, chunky extensions of the case
    var lugsSvg = '';
    [-1, 1].forEach(function (side) {
      var yC = CY + side * (b - R * 0.3), yT = CY + side * (b + R * 0.2);
      var xo = a * 0.92, xt = a * 0.84, r = R * 0.05;
      lugsSvg += '<path d="M' + f(CX - xo) + ',' + f(yC) + 'L' + f(CX - xt) + ',' + f(yT - side * r) +
        'Q' + f(CX - xt) + ',' + f(yT) + ' ' + f(CX - xt + r) + ',' + f(yT) + 'L' + f(CX + xt - r) + ',' + f(yT) +
        'Q' + f(CX + xt) + ',' + f(yT) + ' ' + f(CX + xt) + ',' + f(yT - side * r) + 'L' + f(CX + xo) + ',' + f(yC) + 'Z" fill="' + ctx.grad(s.metal, 'polish') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".5"/>';
      // strap end between the lugs
      lugsSvg += rectEl(CX - wS, Math.min(yT, CY + side * b * 0.8), 2 * wS, Math.abs(yT - CY - side * b * 0.8), 'fill="' + ctx.grad(strapColor, 'brush') + '"');
    });
    out += '<path d="' + cushionPath(a, b, R * 0.42, R * 0.05) + '" fill="' + ctx.grad(s.metal, 'radial') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".55"/>';
    out += '<path d="' + cushionPath(a * 0.985, b * 0.985, R * 0.41, R * 0.05) + '" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>';
    return { body: out, before: lugsSvg, after: '' };
  }

  function wireLugs(ctx, s, R, b) {
    var wS = braceletWidth(s, R), out = '';
    [-1, 1].forEach(function (side) {
      var yA = CY + side * (b - R * 0.16), yB = CY + side * (b + R * 0.26);
      var xl = CX - wS - R * 0.04, xr = CX + wS + R * 0.04;
      out += '<path d="M' + f(xl) + ',' + f(yA) + 'L' + f(xl) + ',' + f(yB) + 'L' + f(xr) + ',' + f(yB) + 'L' + f(xr) + ',' + f(yA) + '" fill="none" stroke="' + ctx.flat(s.metal, 2) + '" stroke-width="' + f(R * 0.06) + '" stroke-linejoin="round" stroke-linecap="round"/>';
      out += '<path d="M' + f(xl) + ',' + f(yA) + 'L' + f(xl) + ',' + f(yB) + 'L' + f(xr) + ',' + f(yB) + 'L' + f(xr) + ',' + f(yA) + '" fill="none" stroke="' + ctx.flat(s.metal, 0) + '" stroke-width="' + f(R * 0.022) + '" stroke-linejoin="round" stroke-linecap="round" transform="translate(-1,-1)"/>';
    });
    return out;
  }

  function panBridge(ctx, s, R) {
    var x0 = CX + R * 0.93, out = '', cm = s.crownMetal;
    out += '<path d="M' + f(x0) + ',' + f(CY - R * 0.38) + 'C' + f(x0 + R * 0.22) + ',' + f(CY - R * 0.38) + ' ' + f(x0 + R * 0.27) + ',' + f(CY - R * 0.22) + ' ' + f(x0 + R * 0.27) + ',' + f(CY) +
      'C' + f(x0 + R * 0.27) + ',' + f(CY + R * 0.22) + ' ' + f(x0 + R * 0.22) + ',' + f(CY + R * 0.38) + ' ' + f(x0) + ',' + f(CY + R * 0.38) + 'Z" fill="' + ctx.grad(s.metal, 'vert') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".5"/>';
    out += crownCyl(ctx, cm, x0 + R * 0.1, R * 0.12, R * 0.26, 6);
    // hinged lever over the crown
    out += '<path d="M' + f(x0 + R * 0.08) + ',' + f(CY + R * 0.3) + 'L' + f(x0 + R * 0.235) + ',' + f(CY + R * 0.06) + 'L' + f(x0 + R * 0.235) + ',' + f(CY - R * 0.24) +
      'Q' + f(x0 + R * 0.235) + ',' + f(CY - R * 0.3) + ' ' + f(x0 + R * 0.17) + ',' + f(CY - R * 0.3) + 'L' + f(x0 + R * 0.13) + ',' + f(CY - R * 0.3) + 'L' + f(x0 + R * 0.13) + ',' + f(CY + R * 0.24) + 'Z" fill="' + ctx.grad(s.metal, 'polish') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".6"/>';
    out += '<circle cx="' + f(x0 + R * 0.105) + '" cy="' + f(CY + R * 0.27) + '" r="' + f(R * 0.04) + '" fill="' + ctx.grad(s.metal, 'polish') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".6"/>';
    return out;
  }

  function onionCrown(ctx, s, R) {
    var x0 = CX + R * 0.93, cm = s.crownMetal;
    var out = rectEl(x0, CY - R * 0.07, R * 0.08, R * 0.14, 'fill="' + ctx.flat(s.metal, 2) + '"');
    out += '<path d="M' + f(x0 + R * 0.06) + ',' + f(CY - R * 0.09) + 'L' + f(x0 + R * 0.22) + ',' + f(CY - R * 0.17) + 'Q' + f(x0 + R * 0.27) + ',' + f(CY) + ' ' + f(x0 + R * 0.22) + ',' + f(CY + R * 0.17) + 'L' + f(x0 + R * 0.06) + ',' + f(CY + R * 0.09) + 'Z" fill="' + ctx.grad(cm, 'vert') + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".5"/>';
    for (var i = -2; i <= 2; i++) out += '<line x1="' + f(x0 + R * 0.08) + '" y1="' + f(CY + i * R * 0.035) + '" x2="' + f(x0 + R * 0.24) + '" y2="' + f(CY + i * R * 0.062) + '" stroke="' + ctx.flat(cm, 4) + '" stroke-opacity=".4" stroke-width=".8"/>';
    return out;
  }

  /* ---------------- octagon case (Royal Oak) ---------------- */
  function octagonCase(ctx, s, R) {
    var off = !!s.offshore, out = '';
    var a = R * (off ? 1.12 : 1.06), b = R * (off ? 1.04 : 0.98);
    var wB = braceletWidth(s, R);
    // ears leading into the bracelet
    [-1, 1].forEach(function (side) {
      var y1 = CY + side * b * 0.62, y2 = CY + side * R * 1.2;
      out += '<path d="M' + f(CX - a * 0.86) + ',' + f(y1) + 'L' + f(CX - wB * 1.02) + ',' + f(y2) + 'L' + f(CX + wB * 1.02) + ',' + f(y2) + 'L' + f(CX + a * 0.86) + ',' + f(y1) + 'Z" fill="' + ctx.grad(s.metal, 'vert') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".45"/>';
      out += '<path d="M' + f(CX - a * 0.86) + ',' + f(y1) + 'L' + f(CX - wB * 1.02) + ',' + f(y2) + '" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"/>';
    });
    out += '<path d="' + cushionPath(a, b, R * 0.55, R * 0.02) + '" fill="' + ctx.grad(s.metal, 'polish') + '" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".55"/>';
    return out;
  }

  function octagonCrown(ctx, s, R) {
    var off = !!s.offshore, out = '', cm = s.crownMetal;
    var x0 = CX + R * (off ? 1.08 : 1.03);
    if (s.chrono) {
      var caps = off ? '#1a1a1c' : null;
      out += pushers(ctx, s, R, R * (off ? 1.1 : 1.05), caps);
    }
    if (s.innerBezel) { // second crown at 10 o'clock for the inner bezel
      var p = pt(R * 1.08, 300);
      out += '<g transform="rotate(210 ' + p[0] + ' ' + p[1] + ')">' + rectEl(p[0] - R * 0.03, p[1] - R * 0.12, R * 0.15, R * 0.24, 'rx="' + f(R * 0.04) + '" fill="' + ctx.grad(cm, 'vert') + '"') + rectEl(p[0] + R * 0.09, p[1] - R * 0.1, R * 0.06, R * 0.2, 'rx="' + f(R * 0.02) + '" fill="#1a1a1c"') + '</g>';
    }
    out += rectEl(x0 - R * 0.06, CY - R * 0.09, R * 0.08, R * 0.18, 'fill="' + ctx.flat(s.metal, 2) + '"');
    out += crownCyl(ctx, cm, x0, R * 0.13, R * 0.3, 7);
    if (off) out += rectEl(x0 + R * 0.1, CY - R * 0.12, R * 0.05, R * 0.24, 'rx="' + f(R * 0.02) + '" fill="#1a1a1c"');
    return out;
  }

  function hexScrew(ctx, metal, p, r, rot) {
    var pts = regular(6, r, rot + 30, p[0], p[1]);
    var out = '<path d="' + pathOf(pts) + '" fill="' + ctx.grad(metal, 'polish') + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".6" stroke-width=".6"/>';
    var s1 = pt(r * 0.62, rot, p[0], p[1]), s2 = pt(r * 0.62, rot + 180, p[0], p[1]);
    out += '<line x1="' + s1[0] + '" y1="' + s1[1] + '" x2="' + s2[0] + '" y2="' + s2[1] + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".7" stroke-width="' + f(r * 0.22) + '" stroke-linecap="round"/>';
    return out;
  }

  function octagonBezel(ctx, s, R, Ro, Ri) {
    var bm = s.bezelMetal, out = '';
    out += '<path d="' + pathOf(regular(8, Ro * 1.03, 22.5)) + '" fill="#121213"/>'; // gasket
    out += '<path d="' + pathOf(regular(8, Ro, 22.5)) + '" fill="' + ctx.grad(bm, 'polish') + '" stroke="' + ctx.flat(bm, 4) + '" stroke-opacity=".6"/>';
    out += '<path d="' + pathOf(regular(8, Ro * 0.93, 22.5)) + '" fill="' + ctx.grad(bm, 'satin') + '"/>';
    // polished inner chamfer around the crystal
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(Ri * 1.045) + '" fill="' + ctx.grad(bm, 'bezel') + '"/>';
    regular(8, Ro * 0.83, 22.5).forEach(function (p, i) {
      out += hexScrew(ctx, s.offshore && NEUTRAL[bm] && bm !== 'steel' ? 'white' : (NEUTRAL[bm] ? 'white' : bm), p, R * (s.offshore ? 0.062 : 0.055), 22.5 + i * 45);
    });
    return out;
  }

  /* ---------------- bezels (round) ---------------- */
  function bezelGeometry(s, R) {
    var t = s.bezel.type;
    if (s.shape === 'octagon') return [R * (s.offshore ? 1.06 : 1.02), R * (s.offshore ? 0.73 : 0.79)];
    if (s.shape === 'cushion') return t === 'diver' ? [R * 0.93, R * 0.71] : [R * 0.9, R * 0.77];
    if (t === 'tachy' && s.bezel.narrow) return [R * 0.995, R * 0.81];
    if (/diver|gmt|tachy|yacht|exp2|deepsea|yacht2|dodecagon/.test(t)) return [R * 0.995, R * 0.77];
    if (t === 'fluted' || t === 'ringcommand') return [R * 0.975, R * 0.79];
    if (t === 'gem' || t === 'baguette') return [R * 0.99, R * 0.78];
    if (t === 'thin') return [R * 0.975, R * 0.9];
    if (t === 'domed') return [R * 0.975, R * 0.82];
    if (t === 'roman') return [R * 0.985, R * 0.8];
    return [R * 0.975, R * 0.85];
  }

  function textAround(ctx, items, r, size, fill, opts) {
    opts = opts || {};
    var out = '';
    items.forEach(function (it) {
      var a = it.a, flip = opts.upright && a > 90 && a < 270;
      var p = pt(r, a);
      var rot = flip ? a + 180 : a;
      out += '<text x="' + p[0] + '" y="' + p[1] + '" transform="rotate(' + f(rot) + ' ' + p[0] + ' ' + p[1] + ')" text-anchor="middle" dominant-baseline="central" font-size="' + f(size) + '" font-family="' + (opts.serif ? "'Cormorant Garamond',Georgia,serif" : FONT) + '" font-weight="' + (opts.weight || 600) + '" letter-spacing="' + (opts.ls || 0) + '" fill="' + fill + '"' + (opts.stroke ? ' stroke="' + opts.stroke + '" stroke-width=".4"' : '') + '>' + esc(it.t) + '</text>';
    });
    return out;
  }

  function coinEdge(ctx, s, Rb, R) {
    var r = Rb - R * 0.028, c = 2 * Math.PI * r, n = s.bezel.scallop ? 40 : 120, duty = s.bezel.scallop ? 0.5 : 0.35;
    return '<path d="' + annulus(Rb, Rb - R * 0.055) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(r) + '" fill="none" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity="' + (s.bezel.scallop ? 0.7 : 0.55) + '" stroke-width="' + f(R * 0.055) + '" stroke-dasharray="' + f(c / n * duty) + ' ' + f(c / n * (1 - duty)) + '"/>';
  }

  function insertFill(ctx, color, glossy) {
    var id = ctx.u('ins' + color.replace('#', ''));
    if (!ctx.seen[id]) {
      ctx.seen[id] = 1;
      ctx.add('<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + mix(color, '#ffffff', glossy ? 0.22 : 0.1) + '"/><stop offset=".45" stop-color="' + color + '"/><stop offset="1" stop-color="' + mix(color, '#000000', 0.35) + '"/></linearGradient>');
    }
    return 'url(#' + id + ')';
  }

  function triangle(ctx, s, R, r, fill, noPip) {
    var w = R * 0.065, hgt = R * 0.075;
    var p = [[CX - w, CY - r - hgt * 0.5], [CX + w, CY - r - hgt * 0.5], [CX, CY - r + hgt * 0.62]];
    var out = '<polygon points="' + poly(p) + '" fill="' + fill + '"/>';
    if (!noPip && !s.bezel.noPip) out += '<circle cx="' + CX + '" cy="' + f(CY - r - hgt * 0.06) + '" r="' + f(R * 0.022) + '" fill="' + s.lume + '" stroke="' + ctx.flat('white', 2) + '" stroke-width=".6"/>';
    return out;
  }

  function minuteScale(ctx, s, R, insOuter, rIn, t, tf) {
    var out = '', rtD = (insOuter + rIn) / 2, nd = [];
    if (t === 'yacht2') {
      for (var y2 = 5; y2 < 60; y2 += 5) if (y2 % 15) nd.push({ a: y2 * 6, t: (y2 < 10 ? '0' : '') + y2 });
    } else {
      for (var m = 10; m < 60; m += 10) nd.push({ a: m * 6, t: String(m) });
    }
    var scale = (insOuter - rIn) / (R * 0.17);
    out += textAround(ctx, nd, rtD, R * (t === 'yacht2' ? 0.07 : 0.09) * Math.min(1, scale), tf, { weight: t === 'yacht' ? 700 : 600, stroke: t === 'yacht' ? 'rgba(0,0,0,.25)' : null });
    for (var mm = 1; mm < 60; mm++) {
      if (t !== 'yacht2' && mm % 10 === 0) continue;
      if (t === 'yacht2' && mm % 5 === 0 && mm % 15) continue;
      var big = mm % 5 === 0;
      if (!big && mm > 15) continue;
      var l1 = pt(rtD - R * (big ? 0.04 : 0.02), mm * 6), l2 = pt(rtD + R * (big ? 0.04 : 0.02), mm * 6);
      out += '<line x1="' + l1[0] + '" y1="' + l1[1] + '" x2="' + l2[0] + '" y2="' + l2[1] + '" stroke="' + tf + '" stroke-width="' + f(big ? R * 0.028 : R * 0.012) + '"/>';
    }
    out += triangle(ctx, s, R, rtD, tf);
    return out;
  }

  var TACHY = {
    rolex: [400, 300, 200, 150, 120, 100, 90, 80, 70, 60],
    speedmaster: [500, 400, 300, 250, 200, 175, 150, 125, 110, 100, 90, 80, 70, 60]
  };

  function bezel(ctx, s, R, Rb, Ri) {
    var b = s.bezel, t = b.type, out = '';
    var textMetal = b.textMetal || (s.bezelMetal === 'yellow' || s.bezelMetal === 'everose' || s.bezelMetal === 'rose' || s.bezelMetal === 'bronze' ? s.bezelMetal : 'platinum');
    var textFill = b.text || ctx.grad(textMetal, 'polish');
    var rIn = Ri;

    if (t === 'smooth' || t === 'domed' || t === 'thin' || t === 'none') {
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f((Rb + Ri) / 2) + '" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="' + f((Rb - Ri) * 0.25) + '"/>';
      return out;
    }

    if (t === 'roman') {
      out += '<path d="' + annulus(Rb, Ri) + '" fill-rule="evenodd" fill="' + ctx.grad(s.bezelMetal, 'bezel') + '"/>';
      var rom = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map(function (tx, i) { return { a: i * 30, t: tx }; });
      out += textAround(ctx, rom, (Rb + Ri) / 2, R * 0.072, ctx.flat(s.bezelMetal, 4), { weight: 600, serif: true });
      if (s.claws) {
        [-1, 1].forEach(function (side) {
          var x = CX + side * (Rb - R * 0.02);
          out += rectEl(x - R * 0.07, CY - R * 0.11, R * 0.14, R * 0.22, 'rx="' + f(R * 0.05) + '" fill="' + ctx.grad(s.bezelMetal, 'polish') + '" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity=".6"');
          out += '<line x1="' + f(x - R * 0.04) + '" y1="' + f(CY) + '" x2="' + f(x + R * 0.04) + '" y2="' + f(CY) + '" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity=".6" stroke-width="1.2"/>';
        });
      }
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
          out += rectEl(pB[0] - gw * 0.36, pB[1] - gw * 0.13, gw * 0.72, gw * 0.26, 'transform="rotate(' + f(aB + 90) + ' ' + pB[0] + ' ' + pB[1] + ')" fill="' + fillB + '" stroke="#fff" stroke-opacity=".5" stroke-width=".4"');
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

    var insOuter = Rb - R * 0.055;
    if (t === 'dodecagon') {
      out += '<path d="' + pathOf(regular(12, Rb / Math.cos(Math.PI / 12), 15)) + '" fill="' + ctx.grad(s.bezelMetal, 'polish') + '" stroke="' + ctx.flat(s.bezelMetal, 4) + '" stroke-opacity=".6"/>';
      regular(12, Rb * 0.985, 0).forEach(function (pp, k) {
        var q = pt(Rb * 0.9, k * 30);
        out += '<line x1="' + pp[0] + '" y1="' + pp[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>';
      });
      insOuter = Rb * 0.9;
    } else {
      out += coinEdge(ctx, s, Rb, R);
    }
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
      var tf = metalInsert ? '#17181a' : (b.text || (b.scale === 'speedmaster' ? '#f1f1ec' : textFill));
      var vals = TACHY[b.scale] || TACHY.rolex;
      var tn = vals.map(function (v) { return { a: (3600 / v) / 60 * 360 % 360, t: String(v) }; });
      var fs = R * (b.scale === 'speedmaster' ? 0.056 : 0.068) * (b.narrow ? 0.92 : 1);
      out += textAround(ctx, tn, rtT, fs, tf, { upright: true });
      var arcId = ctx.u('tarc');
      var s1 = pt(rtT, b.scale === 'speedmaster' ? 4 : 6), s2 = pt(rtT, b.scale === 'speedmaster' ? 36 : 46);
      ctx.add('<path id="' + arcId + '" d="M' + s1 + 'A' + f(rtT) + ',' + f(rtT) + ' 0 0 1 ' + s2 + '"/>');
      out += '<text font-size="' + f(R * 0.046) + '" font-family="' + FONT + '" font-weight="600" letter-spacing="1" fill="' + tf + '" dominant-baseline="central"><textPath href="#' + arcId + '" startOffset="50%" text-anchor="middle">TACHYMETRE</textPath></text>';
      for (var tk = 0; tk < 60; tk++) {
        if (tk % 5) continue;
        var k1 = pt(rIn + R * 0.005, tk * 6), k2 = pt(rIn + R * 0.03, tk * 6);
        out += '<line x1="' + k1[0] + '" y1="' + k1[1] + '" x2="' + k2[0] + '" y2="' + k2[1] + '" stroke="' + tf + '" stroke-width="1"/>';
      }
    } else {
      // diver / yacht / deepsea / yacht2 / dodecagon : 60-minute scale
      if (t === 'yacht' && metalInsert) out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + ctx.flat(metalInsert, 2) + '"/>';
      else out += '<path d="' + annulus(insOuter, rIn) + '" fill-rule="evenodd" fill="' + insertFill(ctx, c1, t !== 'yacht') + '"/>';
      var tfD = t === 'yacht' ? (b.text || ctx.grad(metalInsert ? metalInsert : textMetal, 'polish')) : textFill;
      out += minuteScale(ctx, s, R, insOuter, rIn, t, tfD);
    }
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(rIn) + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>';
    return out;
  }

  /* ---------------- dial textures ---------------- */
  function gridPattern(ctx, s, D, cell, depth) {
    var id = ctx.u('tap' + Math.round(cell));
    var c = s.dial.color, p = cell, g = Math.max(0.5, p * 0.09);
    var dark = mix(c, '#000', 0.42), hi = s.dial.light ? 0.38 : 0.22, lo = s.dial.light ? 0.16 : 0.34;
    ctx.add('<pattern id="' + id + '" width="' + f(p) + '" height="' + f(p) + '" patternUnits="userSpaceOnUse" x="' + f(CX - p / 2) + '" y="' + f(CY - p / 2) + '">' +
      rectEl(0, 0, p, p, 'fill="' + dark + '"') + rectEl(g, g, p - 2 * g, p - 2 * g, 'fill="' + c + '"') +
      '<path d="M' + f(g) + ',' + f(g) + 'L' + f(p - g) + ',' + f(g) + 'L' + f(p / 2) + ',' + f(p / 2) + 'Z" fill="#fff" fill-opacity="' + hi + '"/>' +
      '<path d="M' + f(g) + ',' + f(g) + 'L' + f(g) + ',' + f(p - g) + 'L' + f(p / 2) + ',' + f(p / 2) + 'Z" fill="#fff" fill-opacity="' + f(hi * 0.5) + '"/>' +
      '<path d="M' + f(p - g) + ',' + f(g) + 'L' + f(p - g) + ',' + f(p - g) + 'L' + f(p / 2) + ',' + f(p / 2) + 'Z" fill="#000" fill-opacity="' + f(lo * 0.7) + '"/>' +
      '<path d="M' + f(g) + ',' + f(p - g) + 'L' + f(p - g) + ',' + f(p - g) + 'L' + f(p / 2) + ',' + f(p / 2) + 'Z" fill="#000" fill-opacity="' + lo + '"/>' +
      '</pattern>');
    return 'url(#' + id + ')';
  }

  function skeletonWorks(ctx, s, cx, cy, sx, sy, accent) {
    // a stylised skeletonised movement inside a box of half-size sx, sy
    var out = '', u = Math.min(sx, sy), rnd = ctx.rand;
    var bridge = s.metal === 'carbon' || s.metal === 'ceramic' ? 'titanium' : (s.metal === 'whiteceramic' ? 'platinum' : (s.metal === 'rose' || s.metal === 'yellow' || s.metal === 'everose' ? s.metal : 'titanium'));
    function P(x, y) { return [cx + x * sx, cy + y * sy]; }
    function wheel(x, y, r, col) {
      var p = P(x, y), rr = r * u, c2 = 2 * Math.PI * rr, o = '';
      o += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(rr) + '" fill="none" stroke="' + col + '" stroke-width="' + f(rr * 0.12) + '" stroke-dasharray="' + f(c2 / 60 * 0.5) + ' ' + f(c2 / 60 * 0.5) + '"/>';
      o += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(rr * 0.9) + '" fill="none" stroke="' + col + '" stroke-width="' + f(rr * 0.12) + '"/>';
      for (var k = 0; k < 5; k++) { var q = pt(rr * 0.88, k * 72 + rnd() * 20, p[0], p[1]); o += '<line x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + col + '" stroke-width="' + f(rr * 0.1) + '"/>'; }
      o += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(rr * 0.2) + '" fill="' + col + '"/>';
      o += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(Math.max(1.2, rr * 0.08)) + '" fill="#b3122e"/>';
      return o;
    }
    var gilt = '#c8b07a', steelc = '#9aa0a6';
    out += wheel(0, -0.5, 0.3, gilt);
    out += wheel(0.42, -0.08, 0.17, steelc);
    out += wheel(-0.38, 0.06, 0.14, gilt);
    out += wheel(0.16, 0.3, 0.1, steelc);
    if (s.tourbillon) {
      var tp = P(0, 0.55), tr = 0.26 * u;
      out += '<circle cx="' + f(tp[0]) + '" cy="' + f(tp[1]) + '" r="' + f(tr) + '" fill="none" stroke="' + ctx.flat(bridge, 1) + '" stroke-width="' + f(tr * 0.1) + '"/>';
      for (var k3 = 0; k3 < 3; k3++) { var q3 = pt(tr, k3 * 120 + 15, tp[0], tp[1]); out += '<line x1="' + f(tp[0]) + '" y1="' + f(tp[1]) + '" x2="' + q3[0] + '" y2="' + q3[1] + '" stroke="' + ctx.flat(bridge, 0) + '" stroke-width="' + f(tr * 0.12) + '"/>'; }
      out += '<circle cx="' + f(tp[0]) + '" cy="' + f(tp[1]) + '" r="' + f(tr * 0.6) + '" fill="none" stroke="' + gilt + '" stroke-width="' + f(tr * 0.08) + '"/>';
    } else {
      var bp = P(-0.32, 0.56), br = 0.2 * u;
      out += '<circle cx="' + f(bp[0]) + '" cy="' + f(bp[1]) + '" r="' + f(br) + '" fill="none" stroke="' + gilt + '" stroke-width="' + f(br * 0.12) + '"/>';
      for (var k2 = 0; k2 < 3; k2++) { var q2 = pt(br, k2 * 120, bp[0], bp[1]); out += '<line x1="' + f(bp[0]) + '" y1="' + f(bp[1]) + '" x2="' + q2[0] + '" y2="' + q2[1] + '" stroke="' + gilt + '" stroke-width="' + f(br * 0.08) + '"/>'; }
      for (var c3 = 1; c3 < 4; c3++) out += '<circle cx="' + f(bp[0]) + '" cy="' + f(bp[1]) + '" r="' + f(br * c3 * 0.18) + '" fill="none" stroke="' + steelc + '" stroke-opacity=".6" stroke-width=".7"/>';
    }
    // bridges: brushed bars with polished edges
    var bw = u * 0.085;
    var bars = [[[-0.82, -0.78], [0.82, 0.8]], [[0.82, -0.78], [-0.82, 0.8]], [[-0.9, -0.12], [0.9, -0.12]], [[-0.55, 0.92], [0.55, 0.92]]];
    bars.forEach(function (bar, i) {
      var a = P(bar[0][0], bar[0][1]), b2 = P(bar[1][0], bar[1][1]);
      out += '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b2[0]) + '" y2="' + f(b2[1]) + '" stroke="' + ctx.flat(bridge, 4) + '" stroke-width="' + f(bw * 1.25) + '" stroke-linecap="round"/>';
      out += '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b2[0]) + '" y2="' + f(b2[1]) + '" stroke="' + ctx.flat(bridge, 1) + '" stroke-width="' + f(bw) + '" stroke-linecap="round"/>';
      out += '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b2[0]) + '" y2="' + f(b2[1]) + '" stroke="#fff" stroke-opacity=".35" stroke-width="' + f(bw * 0.22) + '" stroke-linecap="round" transform="translate(' + f(-bw * 0.2) + ',' + f(-bw * 0.2) + ')"/>';
    });
    // screws and jewels
    [[-0.66, -0.62], [0.66, -0.62], [-0.66, 0.66], [0.66, 0.66], [0, -0.12], [-0.6, -0.12], [0.6, -0.12]].forEach(function (q, i) {
      var p = P(q[0], q[1]), r = u * 0.045;
      var col = i < 4 && accent ? accent : ctx.flat('steel', 0);
      out += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(r) + '" fill="' + col + '" stroke="#000" stroke-opacity=".5" stroke-width=".6"/>';
      out += '<line x1="' + f(p[0] - r * 0.6) + '" y1="' + f(p[1] - r * 0.6) + '" x2="' + f(p[0] + r * 0.6) + '" y2="' + f(p[1] + r * 0.6) + '" stroke="#000" stroke-opacity=".6" stroke-width="' + f(r * 0.3) + '"/>';
    });
    return out;
  }

  function dialBase(ctx, s, D) {
    var c = s.dial.color, fin = s.dial.finish, out = '';
    var clip = ctx.u('dclip');
    ctx.add('<clipPath id="' + clip + '"><circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '"/></clipPath>');
    var rg = ctx.u('drg');
    var edge = s.dial.color2 || mix(c, '#000000', fin === 'ombre' ? 0.78 : (s.dial.light ? 0.16 : 0.42));
    var centre = mix(c, '#ffffff', fin === 'matte' ? 0.04 : (fin === 'ombre' ? 0.12 : 0.1));
    ctx.add('<radialGradient id="' + rg + '" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + centre + '"/><stop offset="' + (fin === 'ombre' ? '.35' : '.6') + '" stop-color="' + c + '"/><stop offset="1" stop-color="' + edge + '"/></radialGradient>');
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + rg + ')"/>';
    var tex = '';
    var rnd = ctx.rand;
    var box = rectEl(CX - D, CY - D, 2 * D, 2 * D, '');
    function overlay(fill, extra) { return rectEl(CX - D, CY - D, 2 * D, 2 * D, 'fill="' + fill + '"' + (extra ? ' ' + extra : '')); }
    function sheen() {
      var a = ctx.u('sr1'), b = ctx.u('sr2');
      ctx.add('<linearGradient id="' + a + '" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="' + (s.dial.light ? 0.35 : 0.16) + '"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient>');
      ctx.add('<linearGradient id="' + b + '" x1="1" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity="' + (s.dial.light ? 0.08 : 0.22) + '"/><stop offset=".75" stop-color="#000" stop-opacity="0"/></linearGradient>');
      return overlay('url(#' + a + ')') + overlay('url(#' + b + ')');
    }
    function spec(op) {
      var sp = ctx.u('spec');
      ctx.add('<radialGradient id="' + sp + '" cx=".35" cy=".28" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="' + op + '"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');
      return '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="url(#' + sp + ')"/>';
    }

    if (fin === 'sunray' || fin === 'ombre' || fin === 'fluted') {
      tex += sheen();
      if (fin === 'fluted') {
        var cc = 2 * Math.PI * (D / 2), nn = 48;
        tex += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D / 2) + '" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="' + f(D) + '" stroke-dasharray="' + f(cc / nn / 2) + ' ' + f(cc / nn / 2) + '"/>';
      }
    } else if (fin === 'piepan') {
      for (var pi = 0; pi < 12; pi++) {
        tex += '<path d="M' + CX + ',' + CY + 'L' + pt(D * 1.05, pi * 30) + 'L' + pt(D * 1.05, pi * 30 + 30) + 'Z" fill="' + (pi % 2 ? '#000' : '#fff') + '" fill-opacity="' + (pi % 2 ? 0.07 : 0.12) + '"/>';
      }
      tex += spec(0.2);
    } else if (fin === 'lacquer' || fin === 'enamel') {
      tex += spec(0.28);
    } else if (fin === 'tapisserie' || fin === 'petite' || fin === 'mega') {
      var cell = D * (fin === 'mega' ? 0.13 : (fin === 'petite' ? 0.05 : 0.075));
      tex += overlay(gridPattern(ctx, s, D, cell));
      tex += spec(0.16);
    } else if (fin === 'waves') {
      var wp = ctx.u('wave'), ww = D * 0.36, wh = D * 0.11;
      ctx.add('<pattern id="' + wp + '" width="' + f(ww) + '" height="' + f(wh) + '" patternUnits="userSpaceOnUse"><path d="M0,' + f(wh * 0.5) + 'Q' + f(ww * 0.25) + ',' + f(wh * 0.05) + ' ' + f(ww * 0.5) + ',' + f(wh * 0.5) + 'T' + f(ww) + ',' + f(wh * 0.5) + '" fill="none" stroke="#fff" stroke-opacity="' + (s.dial.light ? 0.5 : 0.13) + '" stroke-width="' + f(wh * 0.22) + '"/><path d="M0,' + f(wh * 0.62) + 'Q' + f(ww * 0.25) + ',' + f(wh * 0.17) + ' ' + f(ww * 0.5) + ',' + f(wh * 0.62) + 'T' + f(ww) + ',' + f(wh * 0.62) + '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="' + f(wh * 0.1) + '"/></pattern>');
      tex += overlay('url(#' + wp + ')');
      tex += sheen();
    } else if (fin === 'teak') {
      var tp = ctx.u('teak'), tw = D * 0.08;
      ctx.add('<pattern id="' + tp + '" width="' + f(tw) + '" height="10" patternUnits="userSpaceOnUse" x="' + f(CX) + '">' + rectEl(0, 0, tw * 0.55, 10, 'fill="#fff" fill-opacity="' + (s.dial.light ? 0.3 : 0.08) + '"') + rectEl(tw * 0.55, 0, tw * 0.06, 10, 'fill="#000" fill-opacity=".25"') + '</pattern>');
      tex += overlay('url(#' + tp + ')');
      tex += sheen();
    } else if (fin === 'lines') {
      var lp = ctx.u('lines'), lh = Math.max(2.2, D * 0.022);
      ctx.add('<pattern id="' + lp + '" width="10" height="' + f(lh) + '" patternUnits="userSpaceOnUse">' + rectEl(0, 0, 10, lh * 0.45, 'fill="#fff" fill-opacity=".07"') + '</pattern>');
      tex += overlay('url(#' + lp + ')');
      tex += sheen();
    } else if (fin === 'skeleton') {
      out = '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D) + '" fill="' + mix(c, '#000', 0.45) + '"/>';
      tex += skeletonWorks(ctx, s, CX, CY, D * 0.92, D * 0.92, s.accent);
      tex += spec(0.12);
    } else if (fin === 'mop') {
      var mf = ctx.u('mop');
      ctx.add('<filter id="' + mf + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".018 .045" numOctaves="3" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="matrix" values="1.1 0 0 0 .25  0 1 0 0 .3  0 0 1.2 0 .3  0 0 0 0 .55"/></filter>');
      tex += rectEl(CX - D, CY - D, 2 * D, 2 * D, 'filter="url(#' + mf + ')" opacity=".55" style="mix-blend-mode:soft-light"');
      tex += rectEl(CX - D, CY - D, 2 * D, 2 * D, 'filter="url(#' + mf + ')" opacity=".22"');
    } else if (fin === 'meteorite') {
      var mt = ctx.u('met');
      ctx.add('<filter id="' + mt + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".005 .09" numOctaves="2" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 .5 0 .7 0 .4"/></feComponentTransfer></filter>');
      tex += '<g opacity=".55">' + rectEl(CX - D, CY - D, 2 * D, 2 * D, 'filter="url(#' + mt + ')" transform="rotate(32 ' + CX + ' ' + CY + ')"');
      tex += rectEl(CX - D, CY - D, 2 * D, 2 * D, 'filter="url(#' + mt + ')" transform="rotate(-38 ' + CX + ' ' + CY + ')" opacity=".7"') + '</g>';
    } else if (fin === 'stone' || fin === 'tiger') {
      var pal = s.dial.stone || (fin === 'tiger' ? ['#1d1309', '#6b4317', '#c9932f', '#2a1c0d', '#e0b04a'] : [mix(c, '#000000', 0.5), c, mix(c, '#ffffff', 0.35), c]);
      var rgbs = pal.map(hex2rgb);
      var tv = function (i) { return rgbs.map(function (x) { return f(x[i] / 255); }).join(' '); };
      var sf = ctx.u('stone');
      var freq = fin === 'tiger' ? '.004 .05' : (s.dial.freq || '.02 .03');
      ctx.add('<filter id="' + sf + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="4" seed="' + Math.floor(rnd() * 99) + '"/><feColorMatrix type="matrix" values=".33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 0 1"/><feComponentTransfer><feFuncR type="table" tableValues="' + tv(0) + '"/><feFuncG type="table" tableValues="' + tv(1) + '"/><feFuncB type="table" tableValues="' + tv(2) + '"/></feComponentTransfer></filter>');
      tex += rectEl(CX - D, CY - D, 2 * D, 2 * D, 'filter="url(#' + sf + ')"' + (fin === 'tiger' ? ' transform="rotate(-20 ' + CX + ' ' + CY + ')"' : ''));
      tex += spec(0.22);
    } else if (fin === 'aventurine') {
      for (var k = 0; k < 140; k++) {
        var rr = Math.sqrt(rnd()) * D, aa = rnd() * 360, pp = pt(rr, aa);
        tex += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="' + f(0.4 + rnd() * 0.9) + '" fill="' + (s.dial.sparkle || '#f6f2e0') + '" opacity="' + f(0.35 + rnd() * 0.6) + '"/>';
      }
    } else if (fin === 'honeycomb') {
      var hp = ctx.u('hex'), hs = D * 0.075;
      var hx = hs * Math.sqrt(3);
      ctx.add('<pattern id="' + hp + '" width="' + f(hx) + '" height="' + f(hs * 3) + '" patternUnits="userSpaceOnUse"><path d="M' + f(hx / 2) + ',0 L' + f(hx) + ',' + f(hs / 2) + ' L' + f(hx) + ',' + f(hs * 1.5) + ' L' + f(hx / 2) + ',' + f(hs * 2) + ' L0,' + f(hs * 1.5) + ' L0,' + f(hs / 2) + 'Z M' + f(hx / 2) + ',' + f(hs * 2) + ' L' + f(hx / 2) + ',' + f(hs * 3) + '" fill="none" stroke="' + (s.dial.light ? '#000' : '#fff') + '" stroke-opacity=".13" stroke-width="1"/></pattern>');
      tex += overlay('url(#' + hp + ')');
      tex += spec(0.3);
    } else if (fin === 'grain') {
      var gp = ctx.u('grain'), gs = D * 0.05;
      ctx.add('<pattern id="' + gp + '" width="' + f(gs) + '" height="' + f(gs) + '" patternUnits="userSpaceOnUse"><ellipse cx="' + f(gs / 4) + '" cy="' + f(gs / 4) + '" rx="' + f(gs * 0.18) + '" ry="' + f(gs * 0.09) + '" fill="#000" fill-opacity=".14"/><ellipse cx="' + f(gs * 0.75) + '" cy="' + f(gs * 0.75) + '" rx="' + f(gs * 0.18) + '" ry="' + f(gs * 0.09) + '" fill="#000" fill-opacity=".14"/><ellipse cx="' + f(gs * 0.25) + '" cy="' + f(gs * 0.2) + '" rx="' + f(gs * 0.12) + '" ry="' + f(gs * 0.05) + '" fill="#fff" fill-opacity=".3"/></pattern>');
      tex += overlay('url(#' + gp + ')');
    } else if (fin === 'pave') {
      var pv = ctx.u('pave'), ps = D * 0.075;
      ctx.add('<radialGradient id="' + pv + 'g" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e5ebf2"/><stop offset="1" stop-color="#9aa6b3"/></radialGradient>');
      ctx.add('<pattern id="' + pv + '" width="' + f(ps) + '" height="' + f(ps * 0.87) + '" patternUnits="userSpaceOnUse"><circle cx="' + f(ps / 4) + '" cy="' + f(ps * 0.22) + '" r="' + f(ps * 0.23) + '" fill="url(#' + pv + 'g)"/><circle cx="' + f(ps * 0.75) + '" cy="' + f(ps * 0.65) + '" r="' + f(ps * 0.23) + '" fill="url(#' + pv + 'g)"/></pattern>');
      tex += overlay('url(#' + pv + ')');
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
      tex += overlay('url(#' + pm + ')');
    }
    void box;
    out += '<g clip-path="url(#' + clip + ')">' + tex + '</g>';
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
    out += rectEl(CX - w / 2, y1, w, h, 'rx="' + f(w * 0.12) + '" fill="' + ctx.grad(metal, 'brush') + '"');
    if (opts.lume) {
      var i = w * 0.22;
      out += rectEl(CX - w / 2 + i, y1 + i, w - 2 * i, h - 2 * i, 'rx="' + f(w * 0.08) + '" fill="' + (opts.fill || s.lume) + '"');
    } else {
      out += rectEl(CX, y1, w / 2, h, 'fill="#000" fill-opacity=".18"');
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
    var tr = opts.radial ? ' transform="rotate(' + f(a) + ' ' + p[0] + ' ' + p[1] + ')"' : '';
    if (opts.condensed) tr = ' transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + opts.condensed + ',1) translate(' + f(-p[0]) + ' ' + f(-p[1]) + ')"';
    return '<text x="' + p[0] + '" y="' + p[1] + '"' + tr + ' text-anchor="middle" dominant-baseline="central" font-size="' + f(size) + '" font-family="' + (opts.serif ? "'Cormorant Garamond',Georgia,serif" : FONT) + '" font-weight="' + (opts.weight || 600) + '" fill="' + fill + '"' + (opts.stroke ? ' stroke="' + opts.stroke + '" stroke-width="' + (opts.sw || 0.8) + '"' : '') + '>' + esc(txt) + '</text>';
  }

  var ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  function lumeBar(ctx, s, D, a, rOut, rIn, w) {
    // sandwich-style marker: lume seen through a cut-out in the dial
    var edge = s.sandwich ? mix(s.dial.color, '#000', 0.6) : ctx.flat(s.markers.metal, 2);
    return '<g transform="rotate(' + f(a) + ' ' + CX + ' ' + CY + ')">' +
      rectEl(CX - w / 2, CY - rOut, w, rOut - rIn, 'rx="' + f(w * 0.18) + '" fill="' + s.lume + '" stroke="' + edge + '" stroke-width="' + f(Math.max(0.8, w * 0.1)) + '"') + '</g>';
  }

  function markerSkips(s) {
    var skip = {};
    (s.markers.skip || []).forEach(function (h) { skip[h] = 1; });
    if (s.date) { if (s.datePos === 3) skip[3] = 1; if (s.datePos === 6) skip[6] = 1; }
    if (s.chrono) {
      var l = s.chrono.layout;
      if (l === '3-9') { skip[3] = 1; skip[9] = 1; }
      else if (l === 'perpetual') { skip[0] = 1; skip[3] = 1; skip[6] = 1; skip[9] = 1; }
      else { skip[3] = 1; skip[6] = 1; skip[9] = 1; }
    }
    if (s.smallSeconds) skip[6] = 1;
    if (s.smallSeconds9) skip[9] = 1;
    return skip;
  }

  function markers(ctx, s, D) {
    var t = s.markers.type, out = '';
    var skip = markerSkips(s);
    var lume = s.markers.lume;
    var outerR = s.sky ? D * 0.84 : D * 0.92;
    var p, q;

    if (t === 'panerai') {
      for (var h = 0; h < 12; h++) {
        if (skip[h]) continue;
        if (h % 3 === 0) {
          var txt = h === 0 ? '12' : String(h);
          out += numeral(ctx, s, h * 30, D * (h % 6 === 0 ? 0.66 : 0.7), txt, D * 0.33, { weight: 600, fill: s.lume, stroke: s.sandwich ? mix(s.dial.color, '#000', 0.6) : null, sw: 1, condensed: 0.78 });
        } else {
          out += lumeBar(ctx, s, D, h * 30, D * 0.93, D * 0.7, D * 0.075);
        }
      }
      return out;
    }
    if (t === 'california') {
      var cal = { 10: 'X', 11: 'XI', 0: 'XII', 1: 'I', 2: 'II', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8' };
      for (var hc = 0; hc < 12; hc++) {
        if (skip[hc]) continue;
        if (hc === 3 || hc === 9) out += lumeBar(ctx, s, D, hc * 30, D * 0.93, D * 0.66, D * 0.085);
        else out += numeral(ctx, s, hc * 30, D * 0.74, cal[hc], D * (cal[hc].length > 1 ? 0.2 : 0.24), { weight: 600, fill: s.lume, condensed: 0.8 });
      }
      return out;
    }

    for (var hh = 0; hh < 12; hh++) {
      if (skip[hh]) continue;
      var a = hh * 30;
      if (t === 'sub') {
        if (hh === 0) out += triMarker(ctx, s, D, D * 0.93, D * 0.68, D * 0.24);
        else if (hh % 3 === 0) out += appliedRect(ctx, s, D, a, D * 0.93, D * 0.66, D * 0.1, { lume: true });
        else out += circleMarker(ctx, s, D, a, D * 0.83, D * 0.085);
      } else if (t === 'explorer') {
        if (hh === 0) out += triMarker(ctx, s, D, D * 0.93, D * 0.7, D * 0.22);
        else if (hh % 3 === 0) out += numeral(ctx, s, a, D * 0.74, String(hh), D * 0.27, { weight: 600, stroke: s.lume, sw: 0.5 });
        else out += appliedRect(ctx, s, D, a, D * 0.93, D * 0.72, D * 0.075, { lume: true });
      } else if (t === 'airking') {
        if (hh === 0) out += triMarker(ctx, s, D, D * 0.8, D * 0.6, D * 0.18);
        else if (hh % 3 === 0) out += numeral(ctx, s, a, D * 0.62, String(hh), D * 0.3, { weight: 600, fill: s.print });
      } else if (t === 'roman') {
        if (hh === 0 && s.day) continue;
        out += numeral(ctx, s, a, D * 0.75, ROMAN[hh], D * (hh === 0 ? 0.2 : 0.18), { serif: true, weight: 600, radial: true, stroke: s.markers.outline || null, sw: 0.6 });
      } else if (t === 'arabic') {
        if (hh === 0 && s.day) continue;
        out += numeral(ctx, s, a, D * 0.76, String(hh === 0 ? 12 : hh), D * 0.2, { weight: 500 });
      } else if (t === 'diamond' || t === 'sapphire') {
        if (hh === 0 && s.day) continue;
        if ((hh === 6 || hh === 9) && s.markers.roman69) {
          out += numeral(ctx, s, a, D * 0.75, ROMAN[hh], D * 0.18, { serif: true, radial: true });
          continue;
        }
        out += gemMarker(ctx, s, a, D * 0.83, D * (hh === 0 ? 0.07 : 0.055), s.markers.stone);
      } else if (t === 'baguette') {
        if (hh === 0 && s.day) continue;
        var g = ctx.u('bag');
        if (!ctx.seen[g]) { ctx.seen[g] = 1; ctx.add('<linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#dfe7f0"/><stop offset="1" stop-color="#97a5b4"/></linearGradient>'); }
        out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.72, D * 0.085, { lume: true, fill: s.markers.stone || 'url(#' + g + ')' });
      } else if (t === 'dot') {
        out += circleMarker(ctx, s, D, a, D * 0.85, D * 0.05, false);
      } else if (t === '1908') {
        if (hh === 0) out += numeral(ctx, s, a, D * 0.74, '12', D * 0.2, { weight: 400 });
        else if (hh === 3 || hh === 9) out += numeral(ctx, s, a, D * 0.75, String(hh), D * 0.2, { weight: 400 });
        else out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.8, D * 0.025, { lume: false });
      } else if (t === 'stick') {
        out += appliedRect(ctx, s, D, a, D * 0.92, D * 0.76, D * 0.03, { lume: false });
      } else if (t === 'bigindex') {
        var ro = s.chrono ? D * 0.92 : D * 0.9, ri = s.chrono ? D * 0.76 : D * 0.66;
        out += appliedRect(ctx, s, D, a, ro, ri, D * (hh === 0 ? 0.1 : 0.085), { lume: lume });
      } else if (t === 'none') {
        // no hour markers
      } else { // index
        var big = hh === 0 && !s.day;
        var rOut = outerR, rIn = s.sky ? D * 0.66 : D * 0.7;
        if (s.chrono) { rOut = D * 0.92; rIn = D * 0.78; }
        if (big) {
          out += appliedRect(ctx, s, D, -3.2, rOut, rIn, D * 0.06, { lume: lume });
          out += appliedRect(ctx, s, D, 3.2, rOut, rIn, D * 0.06, { lume: lume });
        } else if (!(hh === 0 && s.day)) {
          out += appliedRect(ctx, s, D, a, rOut, rIn, D * 0.065, { lume: lume });
        }
      }
    }
    if (t === 'airking') {
      for (var m = 5; m <= 55; m += 5) out += numeral(ctx, s, m * 6, D * 0.87, (m < 10 ? '0' : '') + m, D * 0.075, { weight: 500, fill: s.print });
    }
    void p; void q;
    return out;
  }

  /* ---------------- complications ---------------- */
  function datePlace(s, D) {
    if (s.datePos === 6) return { p: [CX, CY + D * 0.7], rot: 0 };
    if (s.datePos === 4.5) { return { p: pt(D * 0.68, 135), rot: -45 }; }
    var r = s.shape === 'cushion' ? D * 0.67 : D * 0.7;
    return { p: [CX + r, CY], rot: 0 };
  }

  function dateWindow(ctx, s, D) {
    var pl = datePlace(s, D), x = pl.p[0], y = pl.p[1];
    var mag = s.datePos === 3 && s.cyclops !== false;
    var w = D * 0.25, h = D * 0.2;
    if (!mag) { w = D * 0.2; h = D * 0.16; }
    var bg = s.dateBg || (s.dial.light ? '#fbfbf8' : (s.dateDark ? '#111' : '#fbfbf8')), fg = s.dateFg || '#111';
    var g = '<g transform="rotate(' + pl.rot + ' ' + f(x) + ' ' + f(y) + ')">';
    g += rectEl(x - w / 2, y - h / 2, w, h, 'rx="' + f(D * 0.015) + '" fill="' + bg + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width="' + f(D * 0.018) + '"');
    g += '<text x="' + f(x) + '" y="' + f(y + D * 0.005) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-weight="600" font-size="' + f(D * (mag ? 0.16 : 0.12)) + '" fill="' + fg + '">28</text>';
    return g + '</g>';
  }

  function cyclops(ctx, s, D) {
    var x = CX + D * 0.7, w = D * 0.34, h = D * 0.28;
    var g = ctx.u('cyc');
    ctx.add('<linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>');
    return rectEl(x - w / 2, CY - h / 2, w, h, 'rx="' + f(D * 0.06) + '" fill="url(#' + g + ')" stroke="#fff" stroke-opacity=".45" stroke-width="1"');
  }

  function dayWindow(ctx, s, D) {
    var out = '<path d="' + sector(D * 0.7, D * 0.55, -31, 31) + '" fill="' + (s.dateBg || '#fbfbf8') + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width="' + f(D * 0.016) + '"/>';
    var id = ctx.u('day');
    var rr = D * 0.603;
    var p1 = pt(rr, -30), p2 = pt(rr, 30);
    ctx.add('<path id="' + id + '" d="M' + p1 + 'A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + p2 + '"/>');
    out += '<text font-family="' + FONT + '" font-weight="700" font-size="' + f(D * 0.066) + '" letter-spacing=".3" fill="' + (s.dateFg || '#111') + '" dominant-baseline="central"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">WEDNESDAY</textPath></text>';
    return out;
  }

  function subdial(ctx, s, D, x, y, r, opts) {
    opts = opts || {};
    var ch = s.chrono || {};
    var sub = opts.fill || ch.sub || mix(s.dial.color, '#000', 0.15);
    var ring = opts.ring || ch.ring || ctx.flat(s.markers.metal, 1);
    var tickCol = lum(sub) > 0.3 ? '#1b1b1d' : '#f0f0ec';
    var out = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + sub + '"/>';
    if (ch.ringed !== false && opts.ringed !== false) out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="none" stroke="' + ring + '" stroke-width="' + f(D * 0.022) + '"/>';
    else out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="' + f(D * 0.01) + '"/>';
    out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 0.55) + '" fill="none" stroke="' + tickCol + '" stroke-opacity=".08" stroke-width="' + f(r * 0.6) + '" stroke-dasharray="1 1.6"/>';
    var n = opts.n || 30;
    for (var i = 0; i < n; i++) {
      var big = i % (n / 6) === 0;
      var a = pt(r * (big ? 0.7 : 0.8), i * 360 / n, x, y), b = pt(r * 0.93, i * 360 / n, x, y);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + tickCol + '" stroke-width="' + f(big ? 1.4 : 0.6) + '"/>';
    }
    if (opts.moon) {
      out += '<path d="' + sector(r * 0.82, 0.01, -80, 80, x, y) + '" fill="#13203f"/>';
      out += '<circle cx="' + f(x - r * 0.12) + '" cy="' + f(y - r * 0.38) + '" r="' + f(r * 0.24) + '" fill="#e8c766"/>';
      [[0.3, -0.55], [0.45, -0.3], [-0.45, -0.45]].forEach(function (st) { out += '<circle cx="' + f(x + st[0] * r) + '" cy="' + f(y + st[1] * r) + '" r="' + f(r * 0.03) + '" fill="#fff"/>'; });
      return out;
    }
    var ang = opts.hand == null ? 200 : opts.hand;
    var e = pt(r * 0.82, ang, x, y);
    out += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + (opts.handColor || tickCol) + '" stroke-width="' + f(D * 0.016) + '" stroke-linecap="round"/>';
    out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(D * 0.022) + '" fill="' + (opts.handColor || tickCol) + '"/>';
    return out;
  }

  function chronograph(ctx, s, D) {
    var l = s.chrono.layout;
    if (l === '3-9') {
      var r2 = D * 0.25, d2 = D * 0.46;
      return subdial(ctx, s, D, CX + d2, CY, r2, { hand: 30 }) + subdial(ctx, s, D, CX - d2, CY, r2, { n: 24, hand: 250 });
    }
    if (l === 'perpetual') {
      var r4 = D * 0.2, d4 = D * 0.47;
      return subdial(ctx, s, D, CX, CY - d4, r4, { n: 12, hand: 40 }) + subdial(ctx, s, D, CX + d4, CY, r4, { n: 31, hand: 110 }) +
        subdial(ctx, s, D, CX - d4, CY, r4, { n: 7, hand: 260 }) + subdial(ctx, s, D, CX, CY + d4, r4, { moon: true });
    }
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
    for (var h = 0; h < 12; h++) {
      if (h === 3 && s.date) continue;
      var p = pt(D * 0.9, h * 30);
      out += rectEl(p[0] - D * 0.035, p[1] - D * 0.035, D * 0.07, D * 0.07, 'transform="rotate(' + (h * 30) + ' ' + p[0] + ' ' + p[1] + ')" fill="' + (h === 1 ? '#c4262e' : (s.dial.light ? '#ffffff' : '#0d0d0f')) + '" stroke="' + ctx.flat(s.markers.metal, 2) + '" stroke-width=".7"');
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

  function smallSeconds(ctx, s, D, x, y) {
    var r = D * 0.2;
    var col = s.dial.light ? mix(s.dial.color, '#000', 0.05) : mix(s.dial.color, '#fff', 0.04);
    var out = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + col + '" stroke="' + s.print + '" stroke-opacity=".4" stroke-width=".8"/>';
    for (var i = 0; i < 60; i++) {
      var big = i % 5 === 0;
      var a = pt(r * (big ? 0.78 : 0.86), i * 6, x, y), b = pt(r * 0.95, i * 6, x, y);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + s.print + '" stroke-opacity=".8" stroke-width="' + (big ? 1 : 0.5) + '"/>';
    }
    var e = pt(r * 0.85, 140, x, y);
    out += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + (s.sandwich ? s.lume : ctx.flat(s.hands.metal, 2)) + '" stroke-width="1.4"/>';
    out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(D * 0.022) + '" fill="' + ctx.flat(s.hands.metal, 2) + '"/>';
    return out;
  }

  function rehautTachy(ctx, s, Ri, D) {
    var rt = (Ri + D) / 2, out = '';
    var col = s.dial.light ? '#2a2a2c' : '#e8e8e4';
    out += '<path d="' + annulus(Ri, D) + '" fill-rule="evenodd" fill="' + (s.dial.light ? mix(s.dial.color, '#000', 0.08) : mix(s.dial.color, '#000', 0.3)) + '"/>';
    var vals = TACHY.rolex.map(function (v) { return { a: (3600 / v) / 60 * 360 % 360, t: String(v) }; });
    out += textAround(ctx, vals, rt, (Ri - D) * 0.55, col, { upright: true, weight: 500 });
    for (var m = 0; m < 60; m++) {
      var a = pt(D * 1.005, m * 6), b = pt(D * (m % 5 ? 1.03 : 1.05), m * 6);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + col + '" stroke-opacity=".7" stroke-width=".6"/>';
    }
    return out;
  }

  function innerBezel(ctx, s, D) {
    var out = '', r1 = D, r2 = D * 0.84, rt = (r1 + r2) / 2;
    out += '<path d="' + annulus(r1, r2) + '" fill-rule="evenodd" fill="' + mix(s.dial.color, '#000', 0.35) + '"/>';
    out += '<path d="' + sector(r1, r2, 0, 90) + '" fill="' + (s.innerBezelColor || '#d7dbe0') + '" fill-opacity=".9"/>';
    out += textAround(ctx, [{ a: 90, t: '15' }, { a: 180, t: '30' }, { a: 270, t: '45' }], rt, D * 0.07, '#f0f0ec', { weight: 600 });
    for (var m = 0; m < 60; m++) {
      if (m % 15 === 0) continue;
      var a = pt(rt - D * 0.03, m * 6), b = pt(rt + D * 0.03, m * 6);
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (m < 15 ? '#1b1b1d' : '#f0f0ec') + '" stroke-width="' + (m % 5 ? 0.7 : 1.4) + '"/>';
    }
    out += triangle(ctx, s, D * 1.1, rt, '#1b1b1d', true);
    return out;
  }

  /* ---------------- hands ---------------- */
  function handGroup(inner, angle) { return '<g transform="rotate(' + f(angle) + ' ' + CX + ' ' + CY + ')">' + inner + '</g>'; }
  function P(pts, D) { return poly(pts.map(function (p) { return [CX + p[0] * D, CY + p[1] * D]; })); }

  function handShape(ctx, s, D, kind) {
    // kind: 'hour' or 'minute'
    var t = s.hands.type, m = ctx.grad(s.hands.metal, 'brush'), lume = s.lume, out = '';
    var isMin = kind === 'minute';
    var len = isMin ? (s.chrono ? 0.9 : 0.86) : 0.55;
    var mFill = isMin && s.hands.minute ? s.hands.minute : m;
    if (t === 'mercedes') {
      if (!isMin) {
        out += '<polygon points="' + P([[-0.032, 0.08], [0.032, 0.08], [0.032, -0.31], [-0.032, -0.31]], D) + '" fill="' + m + '"/>';
        out += '<polygon points="' + P([[-0.016, -0.04], [0.016, -0.04], [0.016, -0.31], [-0.016, -0.31]], D) + '" fill="' + lume + '"/>';
        out += '<circle cx="' + CX + '" cy="' + f(CY - 0.4 * D) + '" r="' + f(0.088 * D) + '" fill="' + lume + '" stroke="' + m + '" stroke-width="' + f(0.022 * D) + '"/>';
        [0, 120, 240].forEach(function (a) {
          var e = pt(0.088 * D, a, CX, CY - 0.4 * D);
          out += '<line x1="' + CX + '" y1="' + f(CY - 0.4 * D) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + m + '" stroke-width="' + f(0.016 * D) + '"/>';
        });
        out += '<polygon points="' + P([[-0.04, -0.48], [0.04, -0.48], [0, -0.58]], D) + '" fill="' + m + '"/>';
        out += '<polygon points="' + P([[-0.022, -0.49], [0.022, -0.49], [0, -0.55]], D) + '" fill="' + lume + '"/>';
      } else {
        out += '<polygon points="' + P([[-0.03, 0.08], [0.03, 0.08], [0.036, -0.7], [0, -len - 0.02], [-0.036, -0.7]], D) + '" fill="' + mFill + '"/>';
        out += '<polygon points="' + P([[-0.018, -0.1], [0.018, -0.1], [0.022, -0.69], [0, -len + 0.06], [-0.022, -0.69]], D) + '" fill="' + lume + '"/>';
      }
      return out;
    }
    if (t === 'leaf' || t === 'dauphine') {
      var L = isMin ? 0.86 : 0.52, w = isMin ? 0.04 : 0.05;
      var d = 'M' + CX + ',' + f(CY + 0.05 * D) + 'C' + f(CX + w * D) + ',' + f(CY - 0.15 * D) + ' ' + f(CX + w * 0.8 * D) + ',' + f(CY - L * 0.7 * D) + ' ' + CX + ',' + f(CY - L * D) + 'C' + f(CX - w * 0.8 * D) + ',' + f(CY - L * 0.7 * D) + ' ' + f(CX - w * D) + ',' + f(CY - 0.15 * D) + ' ' + CX + ',' + f(CY + 0.05 * D) + 'Z';
      out += '<path d="' + d + '" fill="' + mFill + '"/>';
      out += '<path d="M' + CX + ',' + f(CY + 0.05 * D) + 'C' + f(CX + w * D) + ',' + f(CY - 0.15 * D) + ' ' + f(CX + w * 0.8 * D) + ',' + f(CY - L * 0.7 * D) + ' ' + CX + ',' + f(CY - L * D) + 'Z" fill="#000" fill-opacity=".2"/>';
      return out;
    }
    if (t === 'skeleton' || t === 'rm') {
      var Ls = isMin ? len : 0.52, ws = isMin ? 0.034 : 0.05;
      var outline = [[-ws * 0.6, 0.08], [ws * 0.6, 0.08], [ws, -Ls * 0.25], [ws * 0.9, -Ls * 0.82], [0, -Ls], [-ws * 0.9, -Ls * 0.82], [-ws, -Ls * 0.25]];
      out += '<polygon points="' + P(outline, D) + '" fill="none" stroke="' + mFill + '" stroke-width="' + f(D * 0.014) + '" stroke-linejoin="round"/>';
      out += '<polygon points="' + P([[ws * 0.75, -Ls * 0.62], [ws * 0.7, -Ls * 0.82], [0, -Ls * 0.95], [-ws * 0.7, -Ls * 0.82], [-ws * 0.75, -Ls * 0.62]], D) + '" fill="' + (t === 'rm' && s.accent ? s.accent : lume) + '"/>';
      out += '<polygon points="' + P([[-ws * 0.6, 0.08], [ws * 0.6, 0.08], [ws * 0.8, -Ls * 0.12], [-ws * 0.8, -Ls * 0.12]], D) + '" fill="' + mFill + '"/>';
      return out;
    }
    if (t === 'panerai') {
      var Lp = isMin ? 0.88 : 0.56, wp = isMin ? 0.05 : 0.065;
      out += '<polygon points="' + P([[-wp * 0.5, 0.08], [wp * 0.5, 0.08], [wp, -Lp * 0.18], [wp * 0.9, -Lp * 0.8], [0, -Lp], [-wp * 0.9, -Lp * 0.8], [-wp, -Lp * 0.18]], D) + '" fill="' + mFill + '"/>';
      out += '<polygon points="' + P([[wp * 0.55, -Lp * 0.22], [wp * 0.5, -Lp * 0.78], [0, -Lp * 0.93], [-wp * 0.5, -Lp * 0.78], [-wp * 0.55, -Lp * 0.22]], D) + '" fill="' + lume + '"/>';
      return out;
    }
    if (t === 'arrow') {
      if (!isMin) {
        out += '<polygon points="' + P([[-0.022, 0.08], [0.022, 0.08], [0.022, -0.3], [-0.022, -0.3]], D) + '" fill="' + m + '"/>';
        out += '<polygon points="' + P([[0, -0.56], [0.085, -0.38], [0, -0.3], [-0.085, -0.38]], D) + '" fill="' + m + '"/>';
        out += '<polygon points="' + P([[0, -0.52], [0.058, -0.385], [0, -0.33], [-0.058, -0.385]], D) + '" fill="' + lume + '"/>';
      } else {
        out += '<polygon points="' + P([[-0.026, 0.08], [0.026, 0.08], [0.03, -0.72], [0, -len], [-0.03, -0.72]], D) + '" fill="' + mFill + '"/>';
        out += '<polygon points="' + P([[-0.014, -0.12], [0.014, -0.12], [0.017, -0.71], [0, -len + 0.06], [-0.017, -0.71]], D) + '" fill="' + lume + '"/>';
      }
      return out;
    }
    // baton (default), royaloak
    var lumeOn = s.markers.lume || t === 'baton-lume' || t === 'royaloak';
    var bw = t === 'royaloak' ? 0.04 : (isMin ? 0.026 : 0.034);
    if (!isMin) {
      out += '<polygon points="' + P([[-bw, 0.06], [bw, 0.06], [bw, -0.45], [0, -0.53], [-bw, -0.45]], D) + '" fill="' + m + '"/>';
      if (lumeOn) out += '<polygon points="' + P([[-bw * 0.47, -0.08], [bw * 0.47, -0.08], [bw * 0.47, -0.44], [0, -0.48], [-bw * 0.47, -0.44]], D) + '" fill="' + lume + '"/>';
      else out += '<polygon points="' + P([[0, 0.06], [bw, 0.06], [bw, -0.45], [0, -0.53]], D) + '" fill="#000" fill-opacity=".2"/>';
    } else {
      var mw = t === 'royaloak' ? 0.032 : bw;
      out += '<polygon points="' + P([[-mw, 0.07], [mw, 0.07], [mw, -len + 0.06], [0, -len], [-mw, -len + 0.06]], D) + '" fill="' + mFill + '"/>';
      if (lumeOn) out += '<polygon points="' + P([[-mw * 0.46, -0.12], [mw * 0.46, -0.12], [mw * 0.46, -len + 0.08], [0, -len + 0.05], [-mw * 0.46, -len + 0.08]], D) + '" fill="' + lume + '"/>';
      else out += '<polygon points="' + P([[0, 0.07], [mw, 0.07], [mw, -len + 0.06], [0, -len]], D) + '" fill="#000" fill-opacity=".2"/>';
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
    out += rectEl(CX - D * 0.014, CY + 0.08 * D, D * 0.028, D * 0.13, 'rx="' + f(D * 0.01) + '" fill="' + col + '"');
    if (s.hands.redTip) out += '<line x1="' + CX + '" y1="' + f(CY - 0.78 * D) + '" x2="' + CX + '" y2="' + f(CY - 0.9 * D) + '" stroke="#c62f37" stroke-width="' + f(D * 0.014) + '"/>';
    return out;
  }

  function gmtHand(ctx, s, D) {
    var col = s.gmt;
    return '<line x1="' + CX + '" y1="' + f(CY + 0.05 * D) + '" x2="' + CX + '" y2="' + f(CY - 0.82 * D) + '" stroke="' + col + '" stroke-width="' + f(D * 0.014) + '"/>' +
      '<polygon points="' + P([[-0.065, -0.79], [0.065, -0.79], [0, -0.95]], D) + '" fill="' + col + '" stroke="' + ctx.flat(s.hands.metal, 2) + '" stroke-width=".6"/>' +
      '<polygon points="' + P([[-0.03, -0.81], [0.03, -0.81], [0, -0.89]], D) + '" fill="' + s.lume + '"/>';
  }

  function hands(ctx, s, D, cx, cy) {
    var shadow = ctx.u('hsh');
    ctx.add('<filter id="' + shadow + '" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.6" dy="2.6" stdDeviation="1.6" flood-color="#000" flood-opacity=".45"/></filter>');
    var hourA = 304.8, minA = 57.6, secA = s.chrono ? 0 : 216;
    var out = '<g filter="url(#' + shadow + ')">';
    if (s.gmt) out += handGroup(gmtHand(ctx, s, D), 105).replace('<g ', '<g data-hand="gmt" ');
    out += handGroup(handShape(ctx, s, D, 'hour'), hourA).replace('<g ', '<g data-hand="h" ');
    out += handGroup(handShape(ctx, s, D, 'minute'), minA).replace('<g ', '<g data-hand="m" ');
    if (!s.noSeconds && !s.smallSeconds9 && !(s.smallSeconds && !s.chrono)) out += handGroup(secondsHand(ctx, s, D), secA).replace('<g ', '<g data-hand="' + (s.chrono ? 'c' : 's') + '" ');
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D * 0.05) + '" fill="' + ctx.grad(s.hands.metal, 'polish') + '"/>';
    out += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(D * 0.018) + '" fill="' + ctx.flat(s.hands.metal, 2) + '"/>';
    out += '</g>';
    if (cx != null && (cx !== CX || cy !== CY)) out = '<g transform="translate(' + f(cx - CX) + ' ' + f(cy - CY) + ')">' + out + '</g>';
    return out;
  }

  function glare(ctx, s, shapeEl) {
    var gl = ctx.u('gl');
    ctx.add('<linearGradient id="' + gl + '" x1=".1" y1="0" x2=".7" y2=".75"><stop offset="0" stop-color="#fff" stop-opacity="' + (s.vintage ? 0.26 : 0.16) + '"/><stop offset=".44" stop-color="#fff" stop-opacity=".03"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>');
    return shapeEl.replace('/>', ' fill="url(#' + gl + ')"/>');
  }

  /* ---------------- tonneau (Richard Mille) ---------------- */
  function tonneauPath(a, b) {
    var at = a * 0.76, k = 1.15;
    return 'M' + f(CX - at) + ',' + f(CY - b) +
      'Q' + f(CX) + ',' + f(CY - b - b * 0.08) + ' ' + f(CX + at) + ',' + f(CY - b) +
      'C' + f(CX + a * k) + ',' + f(CY - b * 0.66) + ' ' + f(CX + a * k) + ',' + f(CY + b * 0.66) + ' ' + f(CX + at) + ',' + f(CY + b) +
      'Q' + f(CX) + ',' + f(CY + b + b * 0.08) + ' ' + f(CX - at) + ',' + f(CY + b) +
      'C' + f(CX - a * k) + ',' + f(CY + b * 0.66) + ' ' + f(CX - a * k) + ',' + f(CY - b * 0.66) + ' ' + f(CX - at) + ',' + f(CY - b) + 'Z';
  }

  function splineScrew(ctx, metal, x, y, r) {
    var out = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + ctx.grad(metal, 'polish') + '" stroke="#000" stroke-opacity=".45" stroke-width=".6"/>';
    for (var k = 0; k < 5; k++) { var q = pt(r * 0.62, k * 72 + 10, x, y); out += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#000" stroke-opacity=".55" stroke-width="' + f(r * 0.22) + '" stroke-linecap="round"/>'; }
    return out;
  }

  function carbonTexture(ctx, clipId, a, b) {
    var id = ctx.u('ntpt');
    ctx.add('<pattern id="' + id + '" width="40" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M0,3.5 Q10,1 20,3.5 T40,3.5" fill="none" stroke="#9a9ca2" stroke-opacity=".28" stroke-width="1.1"/><path d="M0,6 Q10,4.2 20,6 T40,6" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".9"/></pattern>');
    return '<g clip-path="url(#' + clipId + ')">' + rectEl(CX - a * 1.2, CY - b * 1.1, a * 2.4, b * 2.2, 'fill="url(#' + id + ')"') + '</g>';
  }

  function tonneauWatch(ctx, s, R) {
    var a = R * 0.98, b = a * (s.ratio || 1.25), out = '';
    var metal = s.metal, bm = s.bezelMetal;
    var shf = ctx.u('sh');
    ctx.add('<filter id="' + shf + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + f(R * 0.09) + '"/></filter>');
    out += '<ellipse cx="' + f(CX + R * 0.06) + '" cy="' + f(CY + R * 0.1) + '" rx="' + f(a * 1.08) + '" ry="' + f(b * 1.02) + '" fill="#000" opacity=".3" filter="url(#' + shf + ')"/>';
    // integrated rubber strap
    var wS = a * 0.74;
    out += bracelet(ctx, s, R, { start: b * 0.9, wL: wS });
    // crown, pushers
    var cx0 = CX + a * 1.0;
    if (s.chrono) {
      [-1, 1].forEach(function (side) {
        out += rectEl(cx0 - R * 0.06, CY + side * b * 0.42 - R * 0.07, R * 0.2, R * 0.14, 'rx="' + f(R * 0.04) + '" fill="' + ctx.grad(bm, 'vert') + '" stroke="#000" stroke-opacity=".4"');
      });
    }
    out += rectEl(cx0 - R * 0.04, CY - R * 0.1, R * 0.1, R * 0.2, 'fill="' + ctx.flat(metal, 2) + '"');
    out += crownCyl(ctx, bm, cx0 + R * 0.04, R * 0.15, R * 0.34, 9);
    out += rectEl(cx0 + R * 0.08, CY - R * 0.17, R * 0.035, R * 0.34, 'fill="' + (s.accent || '#c62f37') + '"');
    // case band and bezel
    var caseClip = ctx.u('tclip');
    ctx.add('<clipPath id="' + caseClip + '"><path d="' + tonneauPath(a, b) + '"/></clipPath>');
    out += '<path d="' + tonneauPath(a, b) + '" fill="' + ctx.grad(metal, 'radial') + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".6"/>';
    var bzClip = ctx.u('bzclip');
    ctx.add('<clipPath id="' + bzClip + '"><path d="' + tonneauPath(a * 0.965, b * 0.965) + '"/></clipPath>');
    out += '<path d="' + tonneauPath(a * 0.965, b * 0.965) + '" fill="' + ctx.grad(bm, 'satin') + '" stroke="' + ctx.flat(bm, 4) + '" stroke-opacity=".5"/>';
    if (metal === 'carbon' || bm === 'carbon') out += carbonTexture(ctx, caseClip, a, b);
    if (s.gems) {
      var gidT = ctx.u('tg');
      ctx.add('<radialGradient id="' + gidT + '" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e3eaf2"/><stop offset="1" stop-color="#8e9cab"/></radialGradient>');
      for (var gi = 0; gi < 44; gi++) {
        var ang = gi * 360 / 44 * Math.PI / 180;
        var gx = CX + Math.sin(ang) * a * 0.9, gy = CY - Math.cos(ang) * b * 0.885;
        out += '<circle cx="' + f(gx) + '" cy="' + f(gy) + '" r="' + f(R * 0.04) + '" fill="url(#' + gidT + ')" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/>';
      }
    } else {
      [[-0.62, -0.86], [0, -0.9], [0.62, -0.86], [-0.62, 0.86], [0, 0.9], [0.62, 0.86]].forEach(function (q) {
        out += splineScrew(ctx, NEUTRAL[bm] && bm !== 'whiteceramic' ? 'titanium' : (bm === 'whiteceramic' ? 'titanium' : bm), CX + q[0] * a, CY + q[1] * b, R * 0.045);
      });
    }
    // crystal opening with skeleton movement
    var ia = a * 0.8, ib = b * 0.79;
    var dClip = ctx.u('tdial');
    ctx.add('<clipPath id="' + dClip + '"><path d="' + tonneauPath(ia, ib) + '"/></clipPath>');
    out += '<path d="' + tonneauPath(ia * 1.03, ib * 1.03) + '" fill="#0a0a0b"/>';
    out += '<g clip-path="url(#' + dClip + ')">' + rectEl(CX - a, CY - b, 2 * a, 2 * b, 'fill="' + mix(s.dial.color, '#000', 0.35) + '"') +
      skeletonWorks(ctx, s, CX, CY + ib * 0.04, ia * 0.95, ib * 0.92, s.accent) + '</g>';
    // chapter ring: hour markers on an inner tonneau
    var ra = ia * 0.88, rb = ib * 0.88;
    out += '<path d="' + tonneauPath(ia * 0.99, ib * 0.99) + '" fill="none" stroke="' + mix(s.accent || '#c62f37', '#000', 0.2) + '" stroke-width="' + f(R * 0.022) + '" stroke-opacity=".9"/>';
    for (var h = 0; h < 12; h++) {
      var th = h * 30 * Math.PI / 180;
      var mx = CX + Math.sin(th) * ra, my = CY - Math.cos(th) * rb;
      var dx = Math.sin(th), dy = -Math.cos(th);
      var len = R * 0.11;
      out += '<line x1="' + f(mx) + '" y1="' + f(my) + '" x2="' + f(mx - dx * len) + '" y2="' + f(my - dy * len) + '" stroke="' + ctx.flat(s.markers.metal, 1) + '" stroke-width="' + f(R * 0.055) + '" stroke-linecap="round"/>';
      out += '<line x1="' + f(mx) + '" y1="' + f(my) + '" x2="' + f(mx - dx * len) + '" y2="' + f(my - dy * len) + '" stroke="' + s.lume + '" stroke-width="' + f(R * 0.026) + '" stroke-linecap="round"/>';
    }
    if (s.chrono && s.chrono.layout === 'rm') {
      // oversize date at 12 and a counter at 6
      [-1, 1].forEach(function (k, i) {
        var dx2 = CX + k * R * 0.085, dy2 = CY - ib * 0.5;
        out += rectEl(dx2 - R * 0.075, dy2 - R * 0.1, R * 0.15, R * 0.2, 'rx="' + f(R * 0.02) + '" fill="#f4f4f0" stroke="' + ctx.flat('titanium', 2) + '" stroke-width="1.2"');
        out += '<text x="' + f(dx2) + '" y="' + f(dy2 + R * 0.005) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-weight="700" font-size="' + f(R * 0.15) + '" fill="#111">' + (i ? '8' : '2') + '</text>';
      });
      var sd = mix(s.dial.color, '#000', 0.2);
      out += subdial(ctx, s, R * 0.9, CX, CY + ib * 0.5, R * 0.2, { fill: sd, ring: s.accent || '#c62f37', n: 30, hand: 60 });
    }
    out += hands(ctx, s, R * 0.9);
    out += glare(ctx, s, '<path d="' + tonneauPath(ia, ib) + '"/>');
    return { body: out, half: [a * 1.18, b * 1.06] };
  }

  /* ---------------- square (Monaco) ---------------- */
  function squareWatch(ctx, s, R) {
    var a = R * 0.95, out = '', metal = s.metal;
    var shf = ctx.u('sh');
    ctx.add('<filter id="' + shf + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + f(R * 0.09) + '"/></filter>');
    out += rectEl(CX - a + R * 0.06, CY - a + R * 0.1, 2 * a, 2 * a, 'rx="' + f(R * 0.4) + '" fill="#000" opacity=".3" filter="url(#' + shf + ')"');
    var wS = R * 0.5;
    out += bracelet(ctx, s, R, { start: a + R * 0.16, wL: wS });
    // lugs
    [-1, 1].forEach(function (side) {
      [-1, 1].forEach(function (lr) {
        var x1 = CX + lr * a * 0.9, x2 = CX + lr * (wS + R * 0.02);
        var y1 = CY + side * a * 0.7, y2 = CY + side * (a + R * 0.18);
        out += '<path d="M' + f(x1) + ',' + f(y1) + 'L' + f(x1 - lr * R * 0.06) + ',' + f(y2) + 'L' + f(x2) + ',' + f(y2) + 'L' + f(x2) + ',' + f(y1) + 'Z" fill="' + ctx.grad(metal, 'polish') + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".5"/>';
      });
      out += rectEl(CX - wS, Math.min(CY + side * a * 0.8, CY + side * (a + R * 0.18)), 2 * wS, Math.abs(a * 0.2 + R * 0.18), 'fill="' + ctx.grad(s.bracelet.color || '#161616', 'brush') + '"');
    });
    // crown and pushers
    var cr = '';
    cr += rectEl(CX + a - R * 0.02, CY - R * 0.08, R * 0.08, R * 0.16, 'fill="' + ctx.flat(metal, 2) + '"');
    cr += crownCyl(ctx, s.crownMetal, CX + a + R * 0.05, R * 0.13, R * 0.28, 7);
    var pu = '';
    [-1, 1].forEach(function (side) {
      pu += rectEl(CX + a - R * 0.02, CY + side * a * 0.58 - R * 0.07, R * 0.17, R * 0.14, 'rx="' + f(R * 0.03) + '" fill="' + ctx.grad(s.crownMetal, 'vert') + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".5"');
    });
    out += pu;
    out += s.leftCrown ? '<g transform="translate(' + W + ',0) scale(-1,1)">' + cr + '</g>' : cr;
    // case
    out += '<path d="' + cushionPath(a, a, R * 0.36, R * 0.04) + '" fill="' + ctx.grad(metal, 'radial') + '" stroke="' + ctx.flat(metal, 4) + '" stroke-opacity=".55"/>';
    out += '<path d="' + cushionPath(a * 0.93, a * 0.93, R * 0.32, R * 0.03) + '" fill="' + ctx.grad(metal, 'satin') + '"/>';
    // dial
    var D = a * 0.8, rc = D * 0.24;
    var dClip = ctx.u('sqclip');
    ctx.add('<clipPath id="' + dClip + '"><path d="' + cushionPath(D, D, rc, D * 0.02) + '"/></clipPath>');
    out += '<path d="' + cushionPath(D * 1.04, D * 1.04, rc * 1.04, D * 0.02) + '" fill="#0d0d0e"/>';
    var rg = ctx.u('sqrg');
    ctx.add('<radialGradient id="' + rg + '" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="' + mix(s.dial.color, '#fff', 0.14) + '"/><stop offset=".6" stop-color="' + s.dial.color + '"/><stop offset="1" stop-color="' + mix(s.dial.color, '#000', 0.45) + '"/></radialGradient>');
    var dial = rectEl(CX - D, CY - D, 2 * D, 2 * D, 'fill="url(#' + rg + ')"');
    var a1 = ctx.u('sqs');
    ctx.add('<linearGradient id="' + a1 + '" x1="0" y1="0" x2="1" y2="1"><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/></linearGradient>');
    dial += rectEl(CX - D, CY - D, 2 * D, 2 * D, 'fill="url(#' + a1 + ')"');
    if (s.dial.finish === 'gulf') {
      dial += rectEl(CX - D * 0.82, CY - D, D * 0.13, 2 * D, 'fill="#7cc4e0"');
      dial += rectEl(CX - D * 0.66, CY - D, D * 0.07, 2 * D, 'fill="#f07020"');
      dial += rectEl(CX - D * 0.56, CY - D, D * 0.13, 2 * D, 'fill="#7cc4e0"');
    }
    // minute track along the edge
    for (var m = 0; m < 60; m++) {
      var th = m * 6 * Math.PI / 180, dx = Math.sin(th), dy = -Math.cos(th);
      var k = (D * 0.97) / Math.max(Math.abs(dx), Math.abs(dy));
      var k2 = k - D * (m % 5 ? 0.04 : 0.08);
      dial += '<line x1="' + f(CX + dx * k) + '" y1="' + f(CY + dy * k) + '" x2="' + f(CX + dx * k2) + '" y2="' + f(CY + dy * k2) + '" stroke="#fff" stroke-opacity="' + (m % 5 ? 0.6 : 0.95) + '" stroke-width="' + (m % 5 ? 0.7 : 1.4) + '"/>';
    }
    out += '<g clip-path="url(#' + dClip + ')">' + dial + '</g>';
    // square registers at 3 and 9
    [-1, 1].forEach(function (side) {
      var sx = CX + side * D * 0.47, sz = D * 0.36;
      out += '<path d="' + cushionPath(sz / 2, sz / 2, sz * 0.18, 0) + '" transform="translate(' + f(sx - CX) + ' 0)" fill="' + ((s.chrono && s.chrono.sub) || '#ececea') + '" stroke="' + ctx.flat('white', 2) + '" stroke-width="1.2"/>';
      for (var t2 = 0; t2 < 12; t2++) {
        var p1 = pt(sz * 0.4, t2 * 30, sx, CY), p2 = pt(sz * 0.46, t2 * 30, sx, CY);
        out += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '" stroke="#1b1b1d" stroke-width="1"/>';
      }
      var e = pt(sz * 0.36, side < 0 ? 300 : 40, sx, CY);
      out += '<line x1="' + f(sx) + '" y1="' + f(CY) + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="#e3421f" stroke-width="1.8" stroke-linecap="round"/>';
      out += '<circle cx="' + f(sx) + '" cy="' + f(CY) + '" r="2.4" fill="#e3421f"/>';
    });
    // hour markers: applied bars pointing at the centre
    for (var h = 0; h < 12; h++) {
      if (h === 3 || h === 9 || (h === 6 && s.date)) continue;
      var th2 = h * 30 * Math.PI / 180, ddx = Math.sin(th2), ddy = -Math.cos(th2);
      var kk = (D * 0.86) / Math.max(Math.abs(ddx), Math.abs(ddy));
      var deg = h * 30;
      var px = CX + ddx * kk, py = CY + ddy * kk;
      var lenM = D * (h === 0 ? 0.26 : 0.18), wM = D * (h === 0 ? 0.09 : 0.065);
      out += '<g transform="rotate(' + deg + ' ' + f(px) + ' ' + f(py) + ')">' + rectEl(px - wM / 2, py, wM, lenM, 'rx="1.5" fill="' + ctx.grad(s.markers.metal, 'brush') + '"') + rectEl(px - wM * 0.25, py + 1.5, wM * 0.5, lenM - 3, 'fill="' + s.lume + '"') + '</g>';
    }
    if (s.date) {
      var dy0 = CY + D * 0.66;
      out += rectEl(CX - D * 0.1, dy0 - D * 0.075, D * 0.2, D * 0.15, 'fill="#fbfbf8" stroke="' + ctx.flat('white', 2) + '" stroke-width="1.2"');
      out += '<text x="' + CX + '" y="' + f(dy0 + 0.5) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-weight="600" font-size="' + f(D * 0.11) + '" fill="#111">28</text>';
    }
    out += hands(ctx, s, D);
    out += glare(ctx, s, '<path d="' + cushionPath(D, D, rc, D * 0.02) + '"/>');
    return { body: out, half: [a * 1.3, a * 1.25] };
  }

  /* ---------------- assembly ---------------- */
  function svg(look, opts) {
    opts = opts || {};
    var s = normalize(look);
    var ctx = new Ctx(opts.seed || JSON.stringify(look).slice(0, 200));
    var size = Math.min(s.size, 50);
    var R = 84 + (Math.min(size, 44) - 26) * 2.15 + Math.max(0, size - 44) * 1.2;
    var body = '', half = [R * 1.08, R * 1.08];

    if (s.shape === 'tonneau' || s.shape === 'square') {
      var res = s.shape === 'tonneau' ? tonneauWatch(ctx, s, R) : squareWatch(ctx, s, R);
      body = res.body; half = res.half;
    } else {
      var geo = bezelGeometry(s, R), Rb = geo[0], Ri = geo[1];
      var rehaut = s.shape === 'octagon' ? 0.93 : (/diver|gmt|tachy|yacht|exp2|deepsea|yacht2|dodecagon/.test(s.bezel.type) ? 0.94 : 0.965);
      if (s.rehautTachy) rehaut = 0.86;
      var D = Ri * rehaut;

      var shf = ctx.u('sh');
      ctx.add('<filter id="' + shf + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + f(R * 0.09) + '"/></filter>');
      body += '<ellipse cx="' + f(CX + R * 0.06) + '" cy="' + f(CY + R * 0.1) + '" rx="' + f(R * 1.05) + '" ry="' + f(R * 1.08) + '" fill="#000" opacity=".28" filter="url(#' + shf + ')"/>';

      if (s.shape === 'cushion') {
        var cc = cushionCase(ctx, s, R);
        var strapStart = s.wireLugs ? R * 1.02 + R * 0.26 : R * 1.02 + R * 0.18;
        body += bracelet(ctx, s, R, { start: strapStart, wL: braceletWidth(s, R) });
        body += cc.before;
        body += s.wireLugs ? onionCrown(ctx, s, R) : (s.bridge ? panBridge(ctx, s, R) : crown(ctx, s, R));
        body += cc.body + cc.after;
        half = [R * 1.3, R * 1.2];
      } else if (s.shape === 'octagon') {
        body += bracelet(ctx, s, R, { start: R * 1.17, wL: braceletWidth(s, R) });
        body += octagonCrown(ctx, s, R);
        body += octagonCase(ctx, s, R);
        half = [R * 1.2, R * 1.15];
      } else {
        body += bracelet(ctx, s, R);
        body += lugs(ctx, s, R);
        body += crown(ctx, s, R);
        body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(R) + '" fill="' + ctx.grad(s.metal, 'radial') + '"/>';
        body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(R - 0.8) + '" fill="none" stroke="' + ctx.flat(s.metal, 4) + '" stroke-opacity=".55" stroke-width="1.2"/>';
        if (s.bezel.type === 'deepsea') body += '<path d="' + annulus(R, R * 0.93) + '" fill-rule="evenodd" fill="' + ctx.grad(s.metal, 'bezel') + '"/>';
      }

      body += s.shape === 'octagon' ? octagonBezel(ctx, s, R, Rb, Ri) : bezel(ctx, s, R, Rb, Ri);
      // rehaut / flange
      var rehautCol = s.rehaut || (s.dial.light ? mix(s.dial.color, '#000', 0.06) : mix(s.dial.color, '#000', 0.2));
      if (s.rehautTachy) body += rehautTachy(ctx, s, Ri, D);
      else body += '<path d="' + annulus(Ri, D) + '" fill-rule="evenodd" fill="' + rehautCol + '"/>';
      if (rehaut < 0.95 && !s.rehautTachy) {
        var rc = 2 * Math.PI * ((Ri + D) / 2);
        body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f((Ri + D) / 2) + '" fill="none" stroke="' + s.print + '" stroke-opacity=".35" stroke-width="' + f((Ri - D) * 0.5) + '" stroke-dasharray="' + f(rc / 240) + ' ' + f(rc / 240) + '"/>';
      }
      // dial
      body += dialBase(ctx, s, D);
      if (s.innerBezel) body += innerBezel(ctx, s, D);
      var trackless = s.noTrack || s.dial.finish === 'skeleton' || s.markers.type === 'panerai' || s.markers.type === 'california' || s.innerBezel;
      if (s.chrono) body += minuteTrack(ctx, s, D, { fifths: true, r1: 0.95 });
      else if (!trackless) body += minuteTrack(ctx, s, D, s.dress ? { r1: 0.975 } : {});
      if (s.chrono) body += chronograph(ctx, s, D);
      if (s.sky) body += skyDweller(ctx, s, D);
      if (s.regatta) body += regatta(ctx, s, D);
      if (s.smallSeconds && !s.chrono) body += smallSeconds(ctx, s, D, CX, CY + D * 0.5);
      if (s.smallSeconds9) body += smallSeconds(ctx, s, D, CX - D * 0.5, CY);
      body += markers(ctx, s, D);
      if (s.date) body += dateWindow(ctx, s, D);
      if (s.day) body += dayWindow(ctx, s, D);
      body += hands(ctx, s, D);
      if (s.date && s.datePos === 3 && s.cyclops !== false) body += cyclops(ctx, s, D);
      body += glare(ctx, s, '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(Ri) + '"/>');
      if (s.crystalTint) body += '<circle cx="' + CX + '" cy="' + CY + '" r="' + f(Ri) + '" fill="' + s.crystalTint + '" opacity=".14"/>';
    }

    var vb = opts.view === 'dial'
      ? [CX - half[0], CY - half[1], half[0] * 2, half[1] * 2]
      : opts.view === 'detail'
        ? [CX + R * 0.05, CY - R * 0.62, R * 1.2, R * 1.2]
        : [0, 0, W, H];
    var attrs = 'xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(f).join(' ') + '" role="img"' +
      (opts.title ? ' aria-label="' + esc(opts.title).replace(/"/g, '&quot;') + '"' : ' aria-hidden="true"') +
      (opts.className ? ' class="' + opts.className + '"' : '');
    return '<svg ' + attrs + '><defs>' + ctx.defs.join('') + '</defs>' + body + '</svg>';
  }

  /*
   * Live time: WatchRender.live(container) sets the hands of every watch inside
   * the container to the current local time and keeps them moving (seconds sweep
   * smoothly). Returns a stop() function. Hands rotate about the dial centre, so
   * a watch drawn with the default viewBox keeps its centre at (CX, CY).
   */
  function live(root) {
    var stopped = false, reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function set(g, deg) {
      var t = g.getAttribute('transform') || '', m = t.match(/rotate\([^ ]+ ([^ ]+) ([^)]+)\)/);
      if (m) g.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' ' + m[1] + ' ' + m[2] + ')');
    }
    function frame() {
      if (stopped) return;
      var d = new Date(), ms = d.getMilliseconds(), sec = d.getSeconds() + (reduce ? 0 : ms / 1000);
      var min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
      var nodes = root.querySelectorAll('[data-hand]');
      for (var i = 0; i < nodes.length; i++) {
        var k = nodes[i].getAttribute('data-hand');
        if (k === 'h') set(nodes[i], hr * 30);
        else if (k === 'm') set(nodes[i], min * 6);
        else if (k === 's') set(nodes[i], sec * 6);
        else if (k === 'gmt') set(nodes[i], ((d.getUTCHours() + min / 60) % 24) * 15);
      }
      if (reduce) setTimeout(frame, 1000); else global.requestAnimationFrame(frame);
    }
    frame();
    return function stop() { stopped = true; };
  }

  global.WatchRender = { svg: svg, live: live, METALS: METALS, mix: mix };
})(typeof window !== 'undefined' ? window : globalThis);

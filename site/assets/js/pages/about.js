(function () {
  'use strict';
  var A = window.App, C = window.Catalog, K = window.Content, esc = A.esc;

  K.facts(A.$('#about-facts'));
  K.fillSite(document);

  // (03) a GMT drawn at the visitor's local time; its 24-hour hand reads Greenwich
  var gmt = C.find('126710BLRO') || C.inCollection('gmt-master-ii')[0];
  var box = A.$('#live-watch');
  if (gmt && box) {
    box.innerHTML = A.art(gmt, { title: true, illustration: true });
    if (window.WatchRender && WatchRender.live) WatchRender.live(box);
    A.$('#live-cap').innerHTML = '<span>Fig. 1</span><span>' + esc(A.brandOf(gmt).name + ' ' + gmt.name) + '</span><span>Ref. ' + esc(gmt.ref) + '</span>';
  }

  // (04) the Paul Newman Daytona, drawn from its specification
  var pn = C.find('6239') || C.all[0];
  A.$('#about-art').innerHTML = A.placeholder(pn);
  A.$('#about-cap').innerHTML = '<span>Fig. 2</span><span>' + esc(A.brandOf(pn).name + ' ' + A.fullName(pn)) + '</span><span>Ref. ' + esc(pn.ref) + '</span>';

  // your zone, and the 24-hour scale with the visitor marked on it
  var off = K.offsetMin(), zone = K.zoneName();
  A.$('#zone-name').textContent = (zone && zone !== 'UTC' ? zone.replace(/_/g, ' ').split('/').pop() + ' · ' : '') + K.utcLabel(off);
  var pos = function (h) { return ((h + 12) / 24 * 100).toFixed(3) + '%'; };
  var html = '<div class="cx-scale-line"></div>';
  for (var h = -12; h <= 12; h++) html += '<i class="' + (h % 6 === 0 ? 'major' : '') + (h === 0 ? ' zero' : '') + '" style="left:' + pos(h) + '"></i>';
  [-12, -6, 0, 6, 12].forEach(function (h) {
    html += '<span class="cx-scale-lbl' + (h === 0 ? ' zero' : '') + (Math.abs(h) === 6 ? ' mid' : '') + '" style="left:' + pos(h) + '">' + (h === 0 ? '0&deg; Greenwich' : K.utcLabel(h * 60)) + '</span>';
  });
  var you = Math.max(-12, Math.min(12, off / 60));
  html += '<span class="cx-scale-you" style="left:' + pos(you) + '"><b>You &middot; ' + K.utcLabel(off) + '</b></span>';
  A.$('#tz-scale').innerHTML = html;

  K.startClocks();
  A.hydrate(document);
  A.reveal(document);
  K.scrollToHash();
})();

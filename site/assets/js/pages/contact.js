(function () {
  'use strict';
  var S = window.SITE, A = window.App, K = window.Content, esc = A.esc;

  var e = A.$('#c-email'); e.textContent = S.email; e.href = 'mailto:' + S.email;
  var p = A.$('#c-phone'); p.textContent = S.phone; p.href = 'tel:' + S.phone.replace(/[^+\d]/g, '');
  A.$('#c-hours').textContent = S.hours;

  // the hour in six cities
  var cities = [['New York', 'America/New_York'], ['London', 'Europe/London'], ['Geneva', 'Europe/Zurich'], ['Dubai', 'Asia/Dubai'], ['Hong Kong', 'Asia/Hong_Kong'], ['Tokyo', 'Asia/Tokyo']];
  A.$('#city-clocks').innerHTML = cities.map(function (c) {
    return '<li data-city>' + K.face(c[1]) +
      '<div class="cx-city"><span class="cx-city-name">' + esc(c[0]) + '</span>' +
      '<span class="cx-city-meta"><time data-cx-clock="' + c[1] + '" data-fmt="hm">--:--</time><span>' + K.utcLabel(K.offsetMin(c[1])) + '</span></span></div></li>';
  }).join('');
  K.startClocks();

  var faq = [
    ['Are your watches authentic?', 'Yes. Every watch is authenticated before dispatch: reference and serial, case, dial, hands, bezel, bracelet and movement are checked for originality. If a watch were ever shown not to be authentic, we refund it in full.'],
    ['How is my watch shipped?', 'Fully insured, in discreet packaging, with tracking and signature on delivery. Shipping is complimentary. Orders ship once payment has cleared and the final inspection is complete.'],
    ['Can I return a watch?', 'Unworn watches can be returned within ' + S.returnDays + ' days of delivery, in their original condition with all packaging. Contact us first and we arrange insured return shipping.'],
    ['What does the warranty cover?', 'Our ' + S.warrantyMonths + '-month warranty covers mechanical defects of the movement. It excludes accidental damage, water ingress on vintage watches and normal wear.'],
    ['Why do some watches say “Price on request”?', 'Exceptionally rare pieces, such as the Paul Newman Daytona, current Richard Mille models, gem-set references and allocation-only novelties, are priced individually based on the exact example available. Ask the concierge for a quote.'],
    ['Are the images photographs of the actual watch?', 'Where a watch has a photograph, it is a reference photo of the model, credited on the product page and on the image credits page. Other watches are shown as illustrations of their configuration. Photographs and video of the exact watch you are buying are available on request before purchase.'],
    ['Are you an authorised dealer?', 'No. We are an independent retailer and are not affiliated with Rolex, Audemars Piguet, Richard Mille, Omega, Panerai or TAG Heuer. This is why we can offer discontinued and vintage references and many current models without a waiting list.'],
    ['How do I pay?', 'Once you request an order, our concierge confirms availability and the final price, then arranges payment by bank wire or card through a secure payment link.']
  ];
  K.accordion(A.$('#faq-list'), faq, 'faq');

  A.$('#contact-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var body = 'Name: ' + A.$('#cf-name').value + '\nEmail: ' + A.$('#cf-email').value + '\nPhone: ' + A.$('#cf-phone').value + '\n\n' + A.$('#cf-msg').value;
    location.href = 'mailto:' + S.email + '?subject=' + encodeURIComponent(A.$('#cf-subject').value) + '&body=' + encodeURIComponent(body);
    A.toast('Your email app is opening with your message ready to send.');
  });

  // "Start a sell or trade enquiry" pre-selects the subject and moves to the form
  A.$('#sell-start').addEventListener('click', function () {
    A.$('#cf-subject').value = 'Selling or trading a watch';
    var msg = A.$('#cf-msg');
    if (!msg.value) msg.placeholder = 'Reference, year, condition, box and papers...';
    A.$('#enquiry').scrollIntoView({ behavior: K.reduce ? 'auto' : 'smooth' });
    setTimeout(function () { A.$('#cf-name').focus({ preventScroll: true }); }, K.reduce ? 0 : 700);
  });

  A.reveal(document);
  K.scrollToHash();
})();

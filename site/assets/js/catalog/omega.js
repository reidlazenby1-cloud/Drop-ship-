/*
 * Omega: Speedmaster, Seamaster (Diver 300M, Planet Ocean, Aqua Terra, 300),
 * Constellation, plus discontinued and vintage references.
 */
(function (B) {
  'use strict';
  var set = B.set, w = B.w, L = B.L, merge = B.merge, gold = B.gold, C = B.C;

  B.brand({
    slug: 'omega', name: 'Omega', since: 1848, origin: 'Biel/Bienne',
    tagline: 'The first watch worn on the Moon.',
    blurb: 'Founded in 1848, Omega has been the official timekeeper of the Olympic Games since 1932, went to the Moon with the Speedmaster on Apollo 11 and has equipped James Bond with the Seamaster since 1995. Its Master Chronometer movements are certified by METAS for precision and resistance to magnetism.'
  });

  B.collection({ slug: 'speedmaster', name: 'Speedmaster', style: 'chronograph', since: 1957, tag: 'The Moonwatch.', blurb: 'Launched in 1957 as a racing chronograph, flight-qualified by NASA in 1965 and worn on the Moon in 1969. The Moonwatch Professional remains hand-wound, with a tachymeter bezel and a three-register dial.' });
  B.collection({ slug: 'seamaster-diver-300m', name: 'Seamaster Diver 300M', style: 'diver', since: 1993, tag: 'The diver worn by James Bond.', blurb: 'Introduced in 1993 with a helium escape valve and a wave-pattern dial, and on James Bond’s wrist since 1995. Today’s generation has a ceramic bezel, a laser-engraved wave dial and a Master Chronometer calibre.' });
  B.collection({ slug: 'seamaster-planet-ocean', name: 'Seamaster Planet Ocean', style: 'diver', since: 2005, tag: 'The high-performance Seamaster.', blurb: 'Waterproof to 600 metres, with a helium escape valve and a unidirectional ceramic bezel. The Planet Ocean is Omega’s professional diving line, introduced in 2005.' });
  B.collection({ slug: 'seamaster-aqua-terra', name: 'Seamaster Aqua Terra', style: 'sport', since: 2002, tag: 'The everyday Seamaster.', blurb: 'A teak-pattern dial inspired by the decks of sailing yachts, 150 metres of water resistance and Master Chronometer movements: the most versatile watch in the Seamaster family.' });
  B.collection({ slug: 'seamaster-300', name: 'Seamaster 300', style: 'diver', since: 1957, tag: 'A 1957 diver, reborn.', blurb: 'A modern reading of the 1957 Seamaster 300, one of Omega’s first professional dive watches, with a sandwich dial, broad-arrow hands and a Master Chronometer movement.' });
  B.collection({ slug: 'constellation', name: 'Constellation', style: 'dress', since: 1952, tag: 'Chronometer elegance.', blurb: 'Omega’s chronometer line since 1952, recognisable today by the “claws” at 3 and 9 o’clock and the Roman numerals engraved in the bezel.' });

  /* ---------------- Speedmaster ---------------- */
  var SPEEDY = { bezel: { type: 'tachy', color: '#141416', scale: 'speedmaster', narrow: true }, dial: { color: '#121213', finish: 'matte' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, chrono: { sub: '#141415', ringed: false }, bracelet: { type: 'oyster' }, guards: true };
  set({ collection: 'speedmaster', name: 'Speedmaster Moonwatch Professional', ref: '310.30.42.50.01.001', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black aluminium, tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre 3861 (manual winding)', power: 50, wr: 50, year: 2021, status: 'current', look: L(SPEEDY, { metal: 'steel' }) });
  w({ dial: 'Black, hesalite crystal', dialKey: 'black', price: 7300, tags: ['bestseller', 'featured'], note: 'The Moonwatch with the hesalite crystal, as flown on the Apollo missions, now with the Master Chronometer calibre 3861.' });
  w({ ref: '310.30.42.50.01.002', dial: 'Black, sapphire crystal', dialKey: 'black', price: 8400, note: 'Sapphire crystal front and back, with a view of calibre 3861 through the caseback.' });
  set({ collection: 'speedmaster', name: 'Speedmaster Moonwatch 321', ref: '311.30.40.30.01.001', size: 39.7, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, white enamel tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre 321 (manual winding)', power: 55, wr: 50, year: 2019, status: 'current', look: L(SPEEDY, { metal: 'steel', size: 40 }) });
  w({ dial: 'Black step dial', dialKey: 'black', price: 14600, tags: ['featured'], note: 'The column-wheel calibre 321 of the original Moonwatch, rebuilt by Omega and fitted to a case modelled on the 1960s ST 105.003.' });
  set({ collection: 'speedmaster', name: 'Speedmaster Dark Side of the Moon', ref: '311.92.44.51.01.007', size: 44.25, material: 'Black zirconium oxide ceramic', metalKey: 'ceramic', bezel: 'Black ceramic, tachymeter scale', bracelet: 'Black leather strap', movement: 'Calibre 9300 (automatic)', power: 60, wr: 50, year: 2013, status: 'current', look: L(SPEEDY, gold('ceramic'), { size: 44, bezel: { color: '#111113' }, dial: { color: '#0d0d0e' }, chrono: { sub: '#0f0f10' }, bracelet: { type: 'leather', color: '#161616' } }) });
  w({ dial: 'Black ceramic', dialKey: 'black', price: 9300, note: 'Case, dial and bezel in polished black ceramic, with the co-axial chronograph calibre 9300.' });
  set({ collection: 'speedmaster', name: 'Speedmaster “Silver Snoopy Award” 50th Anniversary', ref: '310.32.42.50.02.001', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Blue ceramic, tachymeter scale', bracelet: 'Blue nylon fabric strap', movement: 'Calibre 3861 (manual winding)', power: 50, wr: 50, year: 2020, status: 'current', look: L(SPEEDY, { metal: 'steel', bezel: { color: '#1f3570' }, dial: { color: '#cfd2d6', finish: 'sunray' }, chrono: { sub: '#c2c6cb' }, markers: { metal: 'white' }, bracelet: { type: 'leather', color: '#1d2b52' } }) });
  w({ dial: 'Silver', dialKey: 'silver', nickname: 'Silver Snoopy', price: 15900, tags: ['featured'], note: 'Celebrates the 50th anniversary of the Silver Snoopy Award NASA gave Omega for its role in bringing the Apollo 13 crew home.' });
  set({ collection: 'speedmaster', name: 'Speedmaster ’57', ref: '332.10.41.51.01.001', size: 40.5, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel, engraved tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre 9906 (manual winding)', power: 60, wr: 50, year: 2021, status: 'current', look: L(SPEEDY, { metal: 'steel', bezel: { color: 'steel' }, hands: { type: 'arrow' } }) });
  w({ dial: 'Black', dialKey: 'black', price: 8300, note: 'Inspired by the 1957 CK2915, with broad-arrow hands and a steel tachymeter bezel.' });
  // discontinued
  set({ collection: 'speedmaster', name: 'Speedmaster Professional Moonwatch', ref: '311.30.42.30.01.005', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black aluminium, tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre 1861 (manual winding)', power: 48, wr: 50, year: 2014, endYear: 2021, status: 'discontinued', look: L(SPEEDY, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 5800 });
  w({ ref: '3570.50.00', year: 1996, endYear: 2014, dial: 'Black', dialKey: 'black', price: 4900, note: 'The classic calibre 1861 Moonwatch, produced for almost two decades.' });
  // vintage
  set({ collection: 'speedmaster', name: 'Speedmaster Professional', ref: '105.012', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black aluminium, tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre 321 (manual winding)', power: 44, wr: 30, year: 1964, endYear: 1969, status: 'vintage', look: L(SPEEDY, { metal: 'steel', vintage: true, lume: '#e6cd96', bezel: { color: '#1a1a1d' } }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Pre-Moon', price: 42000, tags: ['featured'], note: 'The reference worn on the lunar surface during Apollo 11, with the column-wheel calibre 321.' });
  w({ ref: '145.022', year: 1968, endYear: 1988, movement: 'Calibre 861 (manual winding)', power: 45, dial: 'Black', dialKey: 'black', price: 9800 });

  /* ---------------- Seamaster Diver 300M ---------------- */
  var D300 = { bezel: { type: 'diver', color: '#101012', scallop: true }, dial: { color: '#0c0c0d', finish: 'waves' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'skeleton', metal: 'white' }, date: true, datePos: 6, cyclops: false, hev: true, guards: true, bracelet: { type: 'oyster' } };
  set({ collection: 'seamaster-diver-300m', name: 'Seamaster Diver 300M', ref: '210.30.42.20.01.001', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 8800 (automatic)', power: 55, wr: 300, year: 2018, status: 'current', look: L(D300, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 5900, tags: ['bestseller'] });
  w({ ref: '210.30.42.20.03.001', bezel: 'Blue ceramic, unidirectional', dial: 'Blue', dialKey: 'blue', price: 5900, tags: ['bestseller'], look: { bezel: { color: '#1a2f66' }, dial: { color: '#1d3878' } } });
  w({ ref: '210.30.42.20.04.001', dial: 'White', dialKey: 'white', price: 6100, look: { dial: { color: '#f1f1ee' } } });
  w({ ref: '210.32.42.20.01.001', bracelet: 'Black rubber strap', dial: 'Black', dialKey: 'black', price: 5400, look: { bracelet: { type: 'rubber', color: '#141414' } } });
  set({ collection: 'seamaster-diver-300m', name: 'Seamaster Diver 300M 007 Edition', ref: '210.90.42.20.01.001', size: 42, material: 'Grade 2 titanium', metalKey: 'titanium', bezel: 'Brown aluminium, unidirectional', bracelet: 'Titanium mesh bracelet', movement: 'Calibre 8806 (automatic)', power: 55, wr: 300, year: 2020, status: 'current', look: L(D300, gold('titanium'), { bezel: { color: '#4a3a2a' }, dial: { color: '#3d2f22', finish: 'matte' }, lume: '#e7d2a2', date: false }) });
  w({ dial: 'Tropical brown', dialKey: 'brown', nickname: 'No Time To Die', price: 10200, tags: ['featured'], note: 'Made for Daniel Craig’s final Bond film: titanium case and mesh bracelet, aluminium bezel and vintage-toned lume.' });
  set({ collection: 'seamaster-diver-300m', name: 'Seamaster Professional Diver 300M', ref: '2531.80.00', size: 41.5, material: 'Stainless steel', metalKey: 'steel', bezel: 'Blue aluminium, unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 1120 (automatic)', power: 44, wr: 300, year: 1997, endYear: 2006, status: 'discontinued', look: L(D300, { metal: 'steel', bezel: { color: '#22397a' }, dial: { color: '#1f3a80' }, date: false }) });
  w({ dial: 'Blue wave', dialKey: 'blue', nickname: 'Brosnan Bond', price: 4100, note: 'The automatic Seamaster worn by Pierce Brosnan as James Bond.' });

  /* ---------------- Seamaster Planet Ocean ---------------- */
  var PO = { bezel: { type: 'diver', color: '#101012' }, dial: { color: '#0d0d0e', finish: 'lacquer' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'skeleton', metal: 'white' }, date: true, cyclops: false, hev: true, guards: true, bracelet: { type: 'oyster' } };
  set({ collection: 'seamaster-planet-ocean', name: 'Seamaster Planet Ocean 600M', ref: '215.30.44.21.01.001', size: 43.5, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 8900 (automatic)', power: 60, wr: 600, year: 2016, endYear: 2025, status: 'discontinued', look: L(PO, { metal: 'steel', hands: { minute: '#f07c1c' } }) });
  w({ dial: 'Black', dialKey: 'black', price: 5600 });
  set({ collection: 'seamaster-planet-ocean', name: 'Seamaster Planet Ocean 600M GMT “Deep Black”', ref: '215.92.46.22.01.001', size: 45.5, material: 'Black ceramic', metalKey: 'ceramic', bezel: 'Black ceramic, unidirectional', bracelet: 'Black rubber strap', movement: 'Calibre 8906 (automatic, GMT)', power: 60, wr: 600, year: 2016, status: 'current', look: L(PO, gold('ceramic'), { size: 45, gmt: '#e8e8e8', bracelet: { type: 'rubber', color: '#121212' } }) });
  w({ dial: 'Black ceramic', dialKey: 'black', price: 10400 });

  /* ---------------- Seamaster Aqua Terra ---------------- */
  var AT = { bezel: { type: 'domed' }, dial: { finish: 'teak' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, date: true, datePos: 6, cyclops: false, bracelet: { type: 'oyster' } };
  set({ collection: 'seamaster-aqua-terra', name: 'Seamaster Aqua Terra 150M', ref: '220.10.41.21.03.004', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Stainless steel bracelet', movement: 'Calibre 8900 (automatic)', power: 60, wr: 150, year: 2017, status: 'current', look: L(AT, { metal: 'steel' }) });
  w({ dial: 'Blue teak', dialKey: 'blue', price: 6600, tags: ['bestseller'], look: { dial: { color: '#1f3c7a' } } });
  w({ ref: '220.10.41.21.02.004', dial: 'Silver teak', dialKey: 'silver', price: 7000, look: { dial: { color: '#d4d6d8' } } });
  w({ ref: '220.10.41.21.06.001', dial: 'Grey teak', dialKey: 'grey', price: 6500, look: { dial: { color: '#6d7178' } } });

  /* ---------------- Seamaster 300 ---------------- */
  var SM300 = { bezel: { type: 'diver', color: '#141416' }, dial: { color: '#121213', finish: 'matte' }, markers: { type: 'explorer', metal: 'white' }, hands: { type: 'arrow', metal: 'white' }, sandwich: true, guards: false, bracelet: { type: 'oyster' } };
  set({ collection: 'seamaster-300', name: 'Seamaster 300', ref: '234.30.41.21.01.001', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 8912 (automatic)', power: 60, wr: 300, year: 2021, status: 'current', look: L(SM300, { metal: 'steel', lume: '#efe2c0' }) });
  w({ dial: 'Black', dialKey: 'black', price: 6400 });
  w({ ref: '234.30.41.21.03.001', bezel: 'Blue ceramic, unidirectional', dial: 'Blue', dialKey: 'blue', price: 6500, look: { bezel: { color: '#1c2f63' }, dial: { color: '#1d3570' } } });
  set({ collection: 'seamaster-300', name: 'Seamaster 300', ref: '165.024', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black aluminium, unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 552 (automatic)', power: 46, wr: 200, year: 1964, endYear: 1970, status: 'vintage', look: L(SM300, { metal: 'steel', vintage: true, lume: '#e6cd96', sandwich: false }) });
  w({ dial: 'Black', dialKey: 'black', price: 12800, note: 'The 1960s Seamaster 300 issued to military divers, the inspiration for today’s heritage model.' });

  /* ---------------- Constellation ---------------- */
  set({ collection: 'constellation', name: 'Constellation 41', ref: '131.10.41.21.03.001', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel, engraved Roman numerals', bracelet: 'Stainless steel bracelet', movement: 'Calibre 8900 (automatic)', power: 60, wr: 50, year: 2020, status: 'current', look: { metal: 'steel', bezel: { type: 'roman' }, claws: true, dial: { color: '#1d3a7a' }, markers: { type: 'index', metal: 'white' }, hands: { type: 'baton', metal: 'white' }, date: true, datePos: 6, cyclops: false, bracelet: { type: 'oyster' } } });
  w({ dial: 'Blue', dialKey: 'blue', price: 5900 });
  set({ collection: 'constellation', name: 'Constellation “Pie-Pan”', ref: '168.005', size: 34, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Leather strap', movement: 'Calibre 561 (automatic chronometer)', power: 46, wr: 30, year: 1962, endYear: 1968, status: 'vintage', look: { metal: 'steel', vintage: true, bezel: { type: 'domed' }, dial: { color: '#d9cfb8', finish: 'piepan' }, markers: { type: 'index', metal: 'yellow' }, hands: { type: 'dauphine', metal: 'yellow' }, bracelet: { type: 'leather', color: '#4a2c1b' }, dress: true } });
  w({ dial: 'Champagne pie-pan', dialKey: 'champagne', price: 3900, note: 'The faceted “pie-pan” dial and chronometer movement made the 1960s Constellation a collector favourite.' });
})(window.CatalogBuilder);

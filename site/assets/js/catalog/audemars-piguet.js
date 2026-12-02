/*
 * Audemars Piguet: Royal Oak and Royal Oak Offshore, plus vintage.
 */
(function (B) {
  'use strict';
  var set = B.set, w = B.w, L = B.L, gold = B.gold, C = B.C;

  B.brand({
    slug: 'audemars-piguet', name: 'Audemars Piguet', short: 'AP', since: 1875, origin: 'Le Brassus',
    tagline: 'The Royal Oak, since 1972.',
    blurb: 'Family-owned since its founding in 1875 in Le Brassus, in the Vallée de Joux. Its Royal Oak, designed by Gérald Genta and unveiled in 1972, created the luxury steel sports watch; the Royal Oak Offshore made it bigger and bolder in 1993.'
  });

  B.collection({ slug: 'royal-oak', name: 'Royal Oak', style: 'sport', since: 1972, tag: 'The original luxury sports watch.', blurb: 'Designed by Gérald Genta and unveiled in 1972: an octagonal bezel held by eight hexagonal screws, an integrated bracelet and the “Tapisserie” guilloché dial, finished by hand in alternating satin and polish.' });
  B.collection({ slug: 'royal-oak-offshore', name: 'Royal Oak Offshore', style: 'chronograph', since: 1993, tag: 'The Royal Oak, unleashed.', blurb: 'Introduced in 1993, the Offshore enlarged the Royal Oak into a bold, sporty chronograph and diver, with protected pushers, “Méga Tapisserie” dials and rubber straps.' });

  /* ---------------- Royal Oak ---------------- */
  var RO = { shape: 'octagon', dial: { finish: 'tapisserie' }, markers: { type: 'bigindex', lume: true, metal: 'white' }, hands: { type: 'royaloak', metal: 'white' }, date: true, cyclops: false, bracelet: { type: 'royaloak' } };
  set({ collection: 'royal-oak', name: 'Royal Oak “Jumbo” Extra-Thin', ref: '16202ST', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 7121 (automatic)', power: 55, wr: 50, year: 2022, status: 'current', look: L(RO, { metal: 'steel', noSeconds: true, dial: { color: '#23355f', finish: 'petite' } }) });
  w({ dial: 'Blue “Bleu Nuit, Nuage 50”', dialKey: 'blue', nickname: 'Jumbo', price: 105000, tags: ['featured', 'bestseller'], note: 'The 50th-anniversary successor to the original 1972 Royal Oak: 39 mm, 8.1 mm thin, Petite Tapisserie dial and the new calibre 7121.' });
  set({ collection: 'royal-oak', name: 'Royal Oak Selfwinding 41', ref: '15510ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 4302 (automatic)', power: 70, wr: 50, year: 2022, status: 'current', look: L(RO, { metal: 'steel' }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 66000, tags: ['bestseller'], look: { dial: { color: '#22386a' } } });
  w({ dial: 'Grey “Grande Tapisserie”', dialKey: 'grey', price: 56500, look: { dial: { color: '#686c72' } } });
  w({ dial: 'Black “Grande Tapisserie”', dialKey: 'black', price: 58500, look: { dial: { color: '#151618' } } });
  w({ dial: 'Silver “Grande Tapisserie”', dialKey: 'silver', price: 57900, look: { dial: { color: '#d3d5d7' } } });
  w({ dial: 'Green “Grande Tapisserie”', dialKey: 'green', price: 61500, look: { dial: { color: '#2c4a3a' } } });
  set({ collection: 'royal-oak', name: 'Royal Oak Selfwinding Chronograph 41', ref: '26240ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 4401 (automatic flyback chronograph)', power: 70, wr: 50, year: 2019, status: 'current', style: 'chronograph', look: L(RO, { metal: 'steel', datePos: 4.5, chrono: { sub: '#1d3060', ringed: false }, dial: { color: '#22386a' } }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 62000 });
  set({ collection: 'royal-oak', name: 'Royal Oak Perpetual Calendar', ref: '26574ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 5134 (automatic perpetual calendar)', power: 40, wr: 20, year: 2015, status: 'current', style: 'complication', look: L(RO, { metal: 'steel', date: false, chrono: { layout: 'perpetual', sub: '#1d3060', ringed: false }, noSeconds: true, dial: { color: '#22386a' } }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 185000, tags: ['featured'], note: 'Date, day, month, leap year, week number and astronomical moon phase, corrected automatically until 2100.' });
  set({ collection: 'royal-oak', name: 'Royal Oak Double Balance Wheel Openworked', ref: '15407ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 3132 (automatic, openworked)', power: 45, wr: 50, year: 2016, status: 'current', look: L(RO, { metal: 'steel', date: false, dial: { color: '#3a3d44', finish: 'skeleton' }, markers: { type: 'stick' } }) });
  w({ dial: 'Openworked, slate grey', dialKey: 'grey', price: 98000, note: 'Two balance wheels on a single axis for stability, revealed by a fully openworked movement.' });
  // discontinued
  set({ collection: 'royal-oak', name: 'Royal Oak “Jumbo” Extra-Thin', ref: '15202ST', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 2121 (automatic)', power: 40, wr: 50, year: 2000, endYear: 2021, status: 'discontinued', look: L(RO, { metal: 'steel', noSeconds: true, dial: { color: '#26385e', finish: 'petite' } }) });
  w({ dial: 'Blue “Petite Tapisserie”', dialKey: 'blue', nickname: 'Jumbo', price: 92000, tags: ['featured'], note: 'The direct descendant of the 1972 A-series, with the legendary calibre 2121.' });
  set({ collection: 'royal-oak', name: 'Royal Oak Selfwinding 41', ref: '15500ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 4302 (automatic)', power: 70, wr: 50, year: 2019, endYear: 2022, status: 'discontinued', look: L(RO, { metal: 'steel', dial: { color: '#22386a' } }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 52000 });
  set({ collection: 'royal-oak', name: 'Royal Oak Selfwinding 41', ref: '15400ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 3120 (automatic)', power: 60, wr: 50, year: 2012, endYear: 2019, status: 'discontinued', look: L(RO, { metal: 'steel', dial: { color: '#22386a' } }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 42500 });
  set({ collection: 'royal-oak', name: 'Royal Oak Selfwinding 37', ref: '15450ST', size: 37, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 3120 (automatic)', power: 60, wr: 50, year: 2012, endYear: 2022, status: 'discontinued', look: L(RO, { metal: 'steel', dial: { color: '#22386a' } }) });
  w({ dial: 'Blue “Grande Tapisserie”', dialKey: 'blue', price: 38500 });
  set({ collection: 'royal-oak', name: 'Royal Oak Chronograph 41', ref: '26331ST', size: 41, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 2385 (automatic chronograph)', power: 40, wr: 50, year: 2017, endYear: 2019, status: 'discontinued', style: 'chronograph', look: L(RO, { metal: 'steel', datePos: 4.5, chrono: { sub: '#22386a', ringed: false }, dial: { color: '#e9e8e4' } }) });
  w({ dial: 'White, blue counters', dialKey: 'white', nickname: 'Panda', price: 47500 });
  // vintage
  set({ collection: 'royal-oak', name: 'Royal Oak', ref: '5402ST', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 2121 (automatic)', power: 40, wr: 50, year: 1972, endYear: 1980, status: 'vintage', look: L(RO, { metal: 'steel', vintage: true, noSeconds: true, dial: { color: '#2a3a5c', finish: 'petite' }, lume: '#e6cd96' }) });
  w({ dial: 'Blue “Petite Tapisserie”', dialKey: 'blue', nickname: 'A-Series', price: null, tags: ['featured'], note: 'The original 1972 Royal Oak by Gérald Genta. Early series examples are sourced individually with provenance.' });
  set({ collection: 'royal-oak', name: 'Royal Oak', ref: '14790ST', size: 36, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal, eight hexagonal screws', bracelet: 'Integrated steel bracelet', movement: 'Calibre 2225 (automatic)', power: 40, wr: 50, year: 1992, endYear: 2005, status: 'vintage', look: L(RO, { metal: 'steel', vintage: true, dial: { color: '#2a3a5c' }, lume: '#ece3c4' }) });
  w({ dial: 'Blue', dialKey: 'blue', price: 24000 });

  /* ---------------- Royal Oak Offshore ---------------- */
  var ROO = L(RO, { offshore: true, dial: { finish: 'mega' }, datePos: 4.5, chrono: { ringed: false }, bracelet: { type: 'rubber', color: '#151515', wide: true } });
  set({ collection: 'royal-oak-offshore', name: 'Royal Oak Offshore Selfwinding Chronograph 42', ref: '26238ST.OO.2000ST.01', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal steel, eight hexagonal screws', bracelet: 'Stainless steel bracelet', movement: 'Calibre 4404 (automatic flyback chronograph)', power: 70, wr: 100, year: 2023, status: 'current', look: L(ROO, { metal: 'steel', dial: { color: '#22386a' }, chrono: { sub: '#1c2f5a' }, bracelet: { type: 'royaloak' } }) });
  w({ dial: 'Blue “Méga Tapisserie”', dialKey: 'blue', price: 48500, tags: ['bestseller'] });
  set({ collection: 'royal-oak-offshore', name: 'Royal Oak Offshore Selfwinding Chronograph 43', ref: '26420SO.OO.A600CA.01', size: 43, material: 'Stainless steel and black ceramic', metalKey: 'steel', bezel: 'Black ceramic, eight hexagonal screws', bracelet: 'Black rubber strap', movement: 'Calibre 4401 (automatic flyback chronograph)', power: 70, wr: 100, year: 2021, status: 'current', look: L(ROO, { metal: 'steel', bezelMetal: 'ceramic', crownMetal: 'ceramic', dial: { color: '#5b5650' }, chrono: { sub: '#4b4742' } }) });
  w({ dial: 'Smoked taupe “Méga Tapisserie”', dialKey: 'grey', price: 37500 });
  set({ collection: 'royal-oak-offshore', name: 'Royal Oak Offshore Chronograph 42', ref: '26470ST', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Octagonal steel, eight hexagonal screws', bracelet: 'Brown leather strap', movement: 'Calibre 3126/3840 (automatic chronograph)', power: 50, wr: 100, year: 2014, endYear: 2021, status: 'discontinued', look: L(ROO, { metal: 'steel', dial: { color: '#5a3a22' }, chrono: { sub: '#4a2f1b' }, bracelet: { type: 'leather', color: '#4a2c1b', wide: true } }) });
  w({ dial: 'Tobacco brown “Méga Tapisserie”', dialKey: 'brown', price: 29500 });
  set({ collection: 'royal-oak-offshore', name: 'Royal Oak Offshore Diver', ref: '15720ST', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Internal rotating diving bezel', bracelet: 'Black rubber strap', movement: 'Calibre 3120 (automatic)', power: 60, wr: 300, year: 2017, endYear: 2021, status: 'discontinued', style: 'diver', look: L(ROO, { metal: 'steel', chrono: null, datePos: 3, innerBezel: true, dial: { color: '#141517' } }) });
  w({ dial: 'Black “Méga Tapisserie”', dialKey: 'black', price: 27500 });
})(window.CatalogBuilder);

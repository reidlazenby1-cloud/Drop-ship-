/*
 * TAG Heuer: Monaco, Carrera, Aquaracer, plus vintage Heuer.
 */
(function (B) {
  'use strict';
  var set = B.set, w = B.w, L = B.L, gold = B.gold, C = B.C;

  B.brand({
    slug: 'tag-heuer', name: 'TAG Heuer', since: 1860, origin: 'La Chaux-de-Fonds',
    tagline: 'Born on the race track.',
    blurb: 'Edouard Heuer opened his workshop in 1860. Heuer chronographs timed motor racing and Olympic events, and the Carrera, the Autavia and the square Monaco worn by Steve McQueen in the film Le Mans remain the house icons. Today’s collections pair those designs with in-house chronograph movements.'
  });

  B.collection({ slug: 'monaco', name: 'Monaco', style: 'chronograph', since: 1969, tag: 'The square chronograph.', blurb: 'The first square-cased waterproof automatic chronograph, launched in 1969 with Calibre 11 and immortalised by Steve McQueen in the 1971 film Le Mans.' });
  B.collection({ slug: 'carrera', name: 'Carrera', style: 'chronograph', since: 1963, tag: 'Designed for drivers.', blurb: 'Created by Jack Heuer in 1963 and named after the Carrera Panamericana road race: a clean, legible chronograph for drivers. The 39 mm “Glassbox” revives the domed crystal of the originals.' });
  B.collection({ slug: 'aquaracer', name: 'Aquaracer', style: 'diver', since: 2004, tag: 'The twelve-sided diver.', blurb: 'TAG Heuer’s dive watch, recognisable by its twelve-sided unidirectional bezel. The Aquaracer Professional 300 is waterproof to 300 metres.' });
  B.collection({ slug: 'autavia', name: 'Autavia', style: 'chronograph', since: 1962, tag: 'Automobiles and aviation.', blurb: 'A name first used for a 1933 dashboard timer, then for Heuer’s 1962 wrist chronograph with a rotating bezel, worn by racing drivers and pilots.' });

  /* ---------------- Monaco ---------------- */
  var MONACO = { shape: 'square', dial: { color: '#1d3f86', finish: 'sunray' }, markers: { type: 'monaco', metal: 'white' }, hands: { type: 'baton', metal: 'white', seconds: '#e3421f' }, chrono: { layout: '3-9', sub: '#e9e9e6' }, date: true, datePos: 6, cyclops: false, bracelet: { type: 'leather', color: '#161616' } };
  set({ collection: 'monaco', name: 'Monaco Calibre 11', ref: 'CAW211P.FC6356', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Square steel case', bracelet: 'Black alligator leather strap', movement: 'Calibre 11 (automatic chronograph)', power: 40, wr: 100, year: 2015, status: 'current', look: L(MONACO, { metal: 'steel', leftCrown: true }) });
  w({ dial: 'Blue sunray', dialKey: 'blue', nickname: 'Steve McQueen', price: 7600, tags: ['bestseller', 'featured'], note: 'The 1969 layout with the crown on the left, as worn by Steve McQueen in Le Mans.' });
  w({ ref: 'CAW211R.FC6401', name: 'Monaco Calibre 11 Gulf', status: 'discontinued', bracelet: 'Blue leather strap', dial: 'Blue with Gulf stripes', dialKey: 'blue', nickname: 'Gulf', price: 6900, note: 'Special edition in the light-blue and orange racing livery of Gulf Oil.', look: { dial: { color: '#2b4f9a', finish: 'gulf' }, bracelet: { color: '#24365f' } } });
  set({ collection: 'monaco', name: 'Monaco Calibre Heuer 02', ref: 'CBL2111.FC6453', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Square steel case', bracelet: 'Blue alligator leather strap', movement: 'Calibre Heuer 02 (automatic chronograph)', power: 80, wr: 100, year: 2019, status: 'current', look: L(MONACO, { metal: 'steel', bracelet: { color: '#1b2a52' } }) });
  w({ dial: 'Blue sunray', dialKey: 'blue', price: 5700, note: 'The in-house Heuer 02 column-wheel chronograph with 80 hours of power reserve, crown on the right.' });
  set({ collection: 'monaco', name: 'Heuer Monaco', ref: '1133B', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Square steel case', bracelet: 'Black leather strap', movement: 'Calibre 11 (automatic chronograph)', power: 40, wr: 100, year: 1969, endYear: 1974, status: 'vintage', look: L(MONACO, { metal: 'steel', leftCrown: true, vintage: true, lume: '#e6cd96', dial: { color: '#2a4b93' } }) });
  w({ dial: 'Metallic blue', dialKey: 'blue', nickname: 'McQueen', price: 55000, tags: ['featured'], note: 'The original square Monaco of 1969, one of the first automatic chronographs. Sourced with provenance on request.' });

  /* ---------------- Carrera ---------------- */
  var GLASSBOX = { bezel: { type: 'thin' }, rehautTachy: true, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, chrono: { layout: '3-9' }, bracelet: { type: 'oyster' } };
  set({ collection: 'carrera', name: 'Carrera Chronograph 39 “Glassbox”', ref: 'CBS2210.FC6534', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Black leather strap', movement: 'Calibre TH20-00 (automatic chronograph)', power: 80, wr: 100, year: 2023, status: 'current', look: L(GLASSBOX, { metal: 'steel', dial: { color: '#121213' }, chrono: { sub: '#d9dadb' }, bracelet: { type: 'leather', color: '#151515' } }) });
  w({ dial: 'Black, silver counters', dialKey: 'black', nickname: 'Reverse Panda', price: 6300, tags: ['bestseller'], note: 'Reimagined from the reverse-panda Carrera 2447 NS of the 1960s.' });
  w({ ref: 'CBS2210.BA0048', bracelet: 'Stainless steel bracelet', dial: 'Black, silver counters', dialKey: 'black', nickname: 'Reverse Panda', price: 6700, look: { bracelet: { type: 'oyster' } } });
  w({ ref: 'CBS2212.FC6535', bracelet: 'Blue leather strap', dial: 'Blue', dialKey: 'blue', price: 6300, look: { dial: { color: '#1f3e7e' }, chrono: { sub: '#1a356c' }, bracelet: { type: 'leather', color: '#1c2b50' } } });
  w({ ref: 'CBS2212.BA0048', bracelet: 'Stainless steel bracelet', dial: 'Blue', dialKey: 'blue', price: 6700, look: { dial: { color: '#1f3e7e' }, chrono: { sub: '#1a356c' }, bracelet: { type: 'oyster' } } });
  set({ collection: 'carrera', name: 'Carrera Chronograph 44 Heuer 02', ref: 'CBN2A1B.BA0643', size: 44, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, tachymeter scale', bracelet: 'Stainless steel bracelet', movement: 'Calibre Heuer 02 (automatic chronograph)', power: 80, wr: 100, year: 2019, status: 'current', look: { metal: 'steel', bezel: { type: 'tachy', color: '#121214', narrow: true }, dial: { color: '#141415', finish: 'matte' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, chrono: { sub: '#1d1d1f', ring: '#9a9ea4' }, guards: true, bracelet: { type: 'oyster' } } });
  w({ dial: 'Black', dialKey: 'black', price: 5900 });
  set({ collection: 'carrera', name: 'Carrera Date 39', ref: 'WBN2111.BA0639', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Stainless steel bracelet', movement: 'Calibre 5 (automatic)', power: 38, wr: 100, year: 2021, status: 'current', style: 'dress', look: { metal: 'steel', bezel: { type: 'thin' }, dial: { color: '#d4d6d8', finish: 'sunray' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, date: true, datePos: 6, cyclops: false, bracelet: { type: 'oyster' } } });
  w({ dial: 'Silver sunray', dialKey: 'silver', price: 3300 });
  set({ collection: 'carrera', name: 'Heuer Carrera', ref: '2447', size: 36, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Leather strap', movement: 'Valjoux 72 (manual chronograph)', power: 48, wr: 30, year: 1963, endYear: 1970, status: 'vintage', look: { metal: 'steel', vintage: true, bezel: { type: 'thin' }, rehautTachy: true, dial: { color: '#d8d7d1', finish: 'matte' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, chrono: { sub: '#d0cfc8', ring: '#2a2a2c' }, lume: '#e6cd96', bracelet: { type: 'leather', color: '#3a2418' } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 28500, note: 'Jack Heuer’s original Carrera of 1963, with the Valjoux 72 three-register chronograph.' });

  /* ---------------- Aquaracer ---------------- */
  var AQ = { bezel: { type: 'dodecagon', color: '#121214' }, dial: { color: '#121213', finish: 'lines' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'arrow', metal: 'white' }, date: true, datePos: 6, cyclops: false, guards: true, bracelet: { type: 'oyster' } };
  set({ collection: 'aquaracer', name: 'Aquaracer Professional 300', ref: 'WBP201A.BA0632', size: 43, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, twelve-sided unidirectional', bracelet: 'Stainless steel bracelet', movement: 'Calibre 5 (automatic)', power: 38, wr: 300, year: 2021, status: 'discontinued', look: L(AQ, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 2700 });
  w({ ref: 'WBP201B.BA0632', bezel: 'Blue ceramic, twelve-sided unidirectional', dial: 'Blue', dialKey: 'blue', price: 2900, look: { bezel: { color: '#1b2f63' }, dial: { color: '#1d3878' } } });
  set({ collection: 'aquaracer', name: 'Aquaracer Professional 300 Night Diver', ref: 'WBP201D.FT6197', size: 43, material: 'Black DLC-coated steel', metalKey: 'steel', bezel: 'Black ceramic, twelve-sided unidirectional', bracelet: 'Black rubber strap', movement: 'Calibre 5 (automatic)', power: 38, wr: 300, year: 2022, status: 'current', look: L(AQ, { metal: 'black', bezelMetal: 'black', crownMetal: 'black', markers: { metal: 'white' }, hands: { metal: 'white' }, lume: '#d8f5d0', bracelet: { type: 'rubber', color: '#141414' } }) });
  w({ dial: 'Black, fully luminous markers', dialKey: 'black', price: 4100 });

  /* ---------------- Autavia ---------------- */
  set({ collection: 'autavia', name: 'Heuer Autavia', ref: '2446', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black rotating bezel, 60-minute scale', bracelet: 'Leather strap', movement: 'Valjoux 72 (manual chronograph)', power: 48, wr: 50, year: 1962, endYear: 1972, status: 'vintage', look: { metal: 'steel', vintage: true, bezel: { type: 'diver', color: '#161618', noPip: true }, dial: { color: '#121213', finish: 'matte' }, markers: { type: 'index', lume: true, metal: 'white' }, hands: { type: 'baton', metal: 'white' }, chrono: { sub: '#e6e3da', ring: '#e6e3da' }, lume: '#e6cd96', guards: false, bracelet: { type: 'leather', color: '#3a2418' } } });
  w({ dial: 'Black, white counters', dialKey: 'black', price: 24500, note: 'Heuer’s first wrist chronograph with a rotating bezel, popular with racing drivers and pilots in the 1960s.' });
})(window.CatalogBuilder);

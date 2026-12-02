/*
 * Panerai: Luminor, Submersible, Radiomir, plus discontinued references.
 */
(function (B) {
  'use strict';
  var set = B.set, w = B.w, L = B.L, gold = B.gold, C = B.C;

  B.brand({
    slug: 'panerai', name: 'Panerai', since: 1860, origin: 'Florence',
    tagline: 'Born under the sea, made in Italy.',
    blurb: 'Founded in Florence in 1860, Panerai supplied precision instruments to the Italian Navy and developed the luminous Radiomir and the crown-protecting Luminor for its frogmen. Its cushion cases, sandwich dials and bold numerals are recognisable at a glance.'
  });

  B.collection({ slug: 'luminor', name: 'Luminor', style: 'sport', since: 1950, tag: 'The crown-protecting bridge.', blurb: 'The Luminor brought the patented crown-protecting bridge and a sturdier cushion case to the Panerai line in the 1950s. The Luminor Marina, with its sandwich dial, date and small seconds, is the brand’s signature.' });
  B.collection({ slug: 'submersible', name: 'Submersible', style: 'diver', since: 2000, tag: 'Panerai’s professional diver.', blurb: 'The Luminor case fitted with a unidirectional rotating bezel and 300 metres of water resistance, in materials ranging from recycled steel to bronze that develops its own patina.' });
  B.collection({ slug: 'radiomir', name: 'Radiomir', style: 'sport', since: 1936, tag: 'The original Panerai.', blurb: 'The first Panerai of 1936, named after the radium-based luminous paste made for the Italian Navy: a cushion case with wire lugs and a conical crown.' });

  /* ---------------- Luminor ---------------- */
  var LUM = { shape: 'cushion', bridge: true, bezel: { type: 'smooth' }, sandwich: true, dial: { color: '#121212', finish: 'matte' }, markers: { type: 'panerai' }, hands: { type: 'panerai', metal: 'white' }, smallSeconds9: true, date: true, cyclops: false, lume: '#e9f3e2', bracelet: { type: 'leather', color: '#3b2416', wide: true } };
  set({ collection: 'luminor', name: 'Luminor Marina', ref: 'PAM01312', size: 44, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Brown leather strap', movement: 'Calibre P.9010 (automatic, 3 days)', power: 72, wr: 300, year: 2021, status: 'current', look: L(LUM, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 8300, tags: ['bestseller', 'featured'], note: 'The definitive Luminor: sandwich dial, date at 3 o’clock, small seconds at 9 and the crown-protecting bridge.' });
  w({ ref: 'PAM01313', dial: 'Blue', dialKey: 'blue', price: 8300, look: { dial: { color: '#1e3563', finish: 'sunray' } } });
  w({ ref: 'PAM01314', bracelet: 'Dark green leather strap', dial: 'White', dialKey: 'white', price: 8300, look: { dial: { color: '#efede6' }, lume: '#e8e6dc', bracelet: { color: '#2c3a2a' } } });
  set({ collection: 'luminor', name: 'Luminor Marina Quaranta', ref: 'PAM01270', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Leather strap', movement: 'Calibre P.900 (automatic, 3 days)', power: 72, wr: 100, year: 2021, status: 'current', look: L(LUM, { metal: 'steel' }) });
  w({ dial: 'Blue', dialKey: 'blue', price: 7200, look: { dial: { color: '#1e3563', finish: 'sunray' }, bracelet: { color: '#1c2a4a' } } });
  w({ ref: 'PAM01271', dial: 'White', dialKey: 'white', price: 7200, look: { dial: { color: '#efede6' }, lume: '#e8e6dc', bracelet: { color: '#151515' } } });
  w({ ref: 'PAM01272', dial: 'Black', dialKey: 'black', price: 7200 });
  set({ collection: 'luminor', name: 'Luminor', ref: 'PAM01711', size: 42, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Leather strap', movement: 'Automatic', power: null, wr: 300, year: 2026, status: 'current', tags: ['new'], look: L(LUM, { metal: 'steel', smallSeconds9: false, date: false, dial: { color: '#2f4a34', finish: 'sunray' }, bracelet: { color: '#3b2416' } }) });
  w({ dial: 'Green', dialKey: 'green', price: null, note: 'A 42 mm Luminor with a green dial, introduced at Watches and Wonders 2026. Enquire for availability.' });
  // discontinued
  set({ collection: 'luminor', name: 'Luminor Marina', ref: 'PAM00111', size: 44, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Brown leather strap', movement: 'Calibre OP XI (manual winding)', power: 56, wr: 300, year: 2002, endYear: 2017, status: 'discontinued', look: L(LUM, { metal: 'steel', date: false, lume: '#e9e4c8' }) });
  w({ dial: 'Black', dialKey: 'black', price: 5200, tags: ['bestseller'], note: 'The modern-classic hand-wound Luminor Marina, one of the most recognisable Panerai references.' });
  set({ collection: 'luminor', name: 'Luminor Marina 1950 3 Days Automatic', ref: 'PAM00312', size: 44, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Brown leather strap', movement: 'Calibre P.9000 (automatic, 3 days)', power: 72, wr: 300, year: 2010, endYear: 2018, status: 'discontinued', look: L(LUM, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 6500 });
  set({ collection: 'luminor', name: 'Luminor 1950 3 Days', ref: 'PAM00372', size: 47, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Brown leather strap', movement: 'Calibre P.3000 (manual winding, 3 days)', power: 72, wr: 100, year: 2010, endYear: 2018, status: 'discontinued', look: L(LUM, { metal: 'steel', date: false, lume: '#e7dcb8' }) });
  w({ dial: 'Black', dialKey: 'black', price: 7900, note: 'A 47 mm historic case, plexiglass-style domed crystal and the hand-wound calibre P.3000.' });

  /* ---------------- Submersible ---------------- */
  var SUBM = L(LUM, { bezel: { type: 'diver', color: '#141416', noPip: true }, smallSeconds9: false, bracelet: { type: 'rubber', color: '#141414', wide: true } });
  set({ collection: 'submersible', name: 'Submersible QuarantaQuattro', ref: 'PAM01229', size: 44, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black ceramic, unidirectional', bracelet: 'Black rubber strap', movement: 'Calibre P.900 (automatic, 3 days)', power: 72, wr: 300, year: 2022, status: 'current', look: L(SUBM, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 7400 });
  set({ collection: 'submersible', name: 'Submersible QuarantaQuattro ESteel Blu Profondo', ref: 'PAM01289', size: 44, material: 'ESteel (recycled steel)', metalKey: 'steel', bezel: 'Blue ceramic, unidirectional', bracelet: 'Blue rubber strap', movement: 'Calibre P.900 (automatic, 3 days)', power: 72, wr: 300, year: 2022, status: 'current', look: L(SUBM, { metal: 'steel', bezel: { color: '#1b2e5c' }, dial: { color: '#1d3b78', color2: '#0a1530', finish: 'ombre' }, bracelet: { color: '#1b2a4d' } }) });
  w({ dial: 'Blu Profondo gradient', dialKey: 'blue', price: 8900, note: 'Case in ESteel, a recycled steel alloy, with a gradient blue dial.' });
  set({ collection: 'submersible', name: 'Submersible Bronzo', ref: 'PAM00968', size: 47, material: 'Bronze', metalKey: 'bronze', bezel: 'Brown ceramic insert, unidirectional', bracelet: 'Green rubber strap', movement: 'Calibre P.9010 (automatic, 3 days)', power: 72, wr: 300, year: 2019, status: 'current', look: L(SUBM, gold('bronze'), { bezel: { color: '#4a3121' }, dial: { color: '#5a3b24', finish: 'sunray' }, smallSeconds9: true, markers: { metal: 'bronze' }, hands: { metal: 'bronze' }, lume: '#e3d9b0', bracelet: { color: '#2f3a2a' } }) });
  w({ dial: 'Brown', dialKey: 'brown', price: 15900, tags: ['featured'], note: 'A bronze case that develops a unique patina over time, with a titanium caseback.' });
  set({ collection: 'submersible', name: 'Submersible Bronzo Blu Abisso', ref: 'PAM01074', size: 42, material: 'Bronze', metalKey: 'bronze', bezel: 'Blue ceramic insert, unidirectional', bracelet: 'Blue suede strap', movement: 'Calibre P.900 (automatic, 3 days)', power: 72, wr: 300, year: 2020, status: 'current', look: L(SUBM, gold('bronze'), { bezel: { color: '#1b2e5c' }, dial: { color: '#1d3570', finish: 'sunray' }, markers: { metal: 'bronze' }, hands: { metal: 'bronze' }, lume: '#e3d9b0', bracelet: { type: 'leather', color: '#22365f' } }) });
  w({ dial: 'Blue', dialKey: 'blue', price: 14900 });

  /* ---------------- Radiomir ---------------- */
  set({ collection: 'radiomir', name: 'Radiomir California', ref: 'PAM01349', size: 45, material: 'Stainless steel', metalKey: 'steel', bezel: 'Polished steel', bracelet: 'Brown leather strap', movement: 'Manual winding, 3 days', power: 72, wr: 100, year: 2021, status: 'current', look: { shape: 'cushion', wireLugs: true, metal: 'steel', bezel: { type: 'smooth' }, sandwich: false, dial: { color: '#141414', finish: 'matte' }, markers: { type: 'california' }, hands: { type: 'panerai', metal: 'white' }, noSeconds: true, lume: '#e6dcb4', bracelet: { type: 'leather', color: '#4a2c1b', wide: true } } });
  w({ dial: 'Black “California”', dialKey: 'black', price: 6900, note: 'The “California” dial mixes Roman numerals at the top with Arabic numerals below, as on Panerai’s 1930s prototypes.' });
})(window.CatalogBuilder);

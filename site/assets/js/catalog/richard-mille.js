/*
 * Richard Mille: automatic, chronograph, tourbillon and women's models.
 * Sizes are case width in mm; sizeLabel gives width x length.
 */
(function (B) {
  'use strict';
  var set = B.set, w = B.w, L = B.L, gold = B.gold, C = B.C;

  B.brand({
    slug: 'richard-mille', name: 'Richard Mille', short: 'RM', since: 2001, origin: 'Les Breuleux',
    tagline: 'A racing machine on the wrist.',
    blurb: 'Founded by Richard Mille, whose first watch appeared in 2001, the brand applies racing-car and aerospace engineering to haute horlogerie: tonneau cases in titanium, ceramic and carbon composites, skeletonised movements and remarkable lightness, worn by athletes during competition.'
  });

  B.collection({ slug: 'rm-sport', name: 'Sport Collection', style: 'sport', since: 2005, tag: 'Skeletonised and featherweight.', blurb: 'Skeletonised automatic and hand-wound movements in tonneau cases of titanium, ceramic and carbon composites, from the RM 010 to the extra-flat RM 67 and the athletes\u2019 RM 35 and RM 055.' });
  B.collection({ slug: 'rm-chronograph', name: 'Chronographs', style: 'chronograph', since: 2007, tag: 'Flyback and split-seconds.', blurb: 'Flyback and split-seconds chronographs, from the RM 011 Felipe Massa to the in-house RM 72-01 and RM 65-01.' });
  B.collection({ slug: 'rm-tourbillon', name: 'Tourbillons', style: 'complication', since: 2001, tag: 'Made in tiny numbers.', blurb: 'Tourbillon pieces produced in very small series, many developed with the brand’s partners in sport and motor racing.' });
  B.collection({ slug: 'rm-women', name: 'Women’s Collection', style: 'sport', since: 2015, tag: 'Scaled for the wrist.', blurb: 'Tonneau cases scaled for the wrist, with gem-setting, coloured ceramics and carbon, and the same skeletonised movements as the men’s collection.' });

  var RM = { shape: 'tonneau', dial: { finish: 'skeleton', color: '#2a2c30' }, markers: { type: 'rm', metal: 'white' }, hands: { type: 'rm', metal: 'white' }, bracelet: { type: 'rubber', color: '#141414' }, accent: '#c62f37' };

  /* ---------------- Automatic ---------------- */
  set({ collection: 'rm-sport', name: 'RM 35-02 Rafael Nadal', ref: 'RM 35-02', size: 43.15, sizeLabel: '43.15 × 49.95 mm', material: 'Quartz TPT and Carbon TPT', metalKey: 'carbon', bezel: 'Quartz TPT, spline screws', bracelet: 'Rubber strap', movement: 'Calibre RMUL3 (automatic, skeletonised)', power: null, wr: 50, year: 2017, status: 'discontinued', look: L(RM, gold('carbon'), { accent: '#c62f37', bracelet: { color: '#1b1b1d' } }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', nickname: 'Nadal', price: 295000, tags: ['featured'], note: 'Designed to be worn by Rafael Nadal on court, with a butterfly rotor and a shock-resistant carbon case.' });
  set({ collection: 'rm-sport', name: 'RM 35-03 Rafael Nadal', ref: 'RM 35-03', size: 43.15, sizeLabel: '43.15 × 49.95 mm', material: 'Quartz TPT and Carbon TPT', metalKey: 'carbon', bezel: 'Quartz TPT, spline screws', bracelet: 'Rubber strap', movement: 'Skeletonised automatic with butterfly rotor', power: null, wr: 50, year: 2022, status: 'current', look: L(RM, gold('carbon'), { accent: '#2552b8', bracelet: { color: '#1d2b52' } }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', nickname: 'Nadal', price: null, tags: ['featured'], note: 'The third Nadal automatic, whose rotor geometry can be adjusted by a pusher to suit sport or everyday wear.' });
  set({ collection: 'rm-sport', name: 'RM 055 Bubba Watson', ref: 'RM 055', size: 42.7, sizeLabel: '42.7 × 49.9 mm', material: 'White ATZ ceramic and titanium', metalKey: 'ceramic', bezel: 'White ATZ ceramic, spline screws', bracelet: 'White rubber strap', movement: 'Calibre RMUL2 (manual winding, skeletonised)', power: null, wr: 50, year: 2013, status: 'discontinued', look: L(RM, gold('whiteceramic'), { accent: '#5f6670', markers: { metal: 'black' }, hands: { metal: 'white' }, bracelet: { color: '#ecebe7' } }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', nickname: 'Bubba Watson', price: 420000, note: 'White ATZ ceramic case bands made for golfer Bubba Watson.' });
  set({ collection: 'rm-sport', name: 'RM 67-01 Extra Flat', ref: 'RM 67-01', size: 38.7, sizeLabel: '38.7 × 47.52 mm', material: 'Grade 5 titanium', metalKey: 'titanium', bezel: 'Titanium, spline screws', bracelet: 'Rubber strap', movement: 'Calibre CRMA6 (automatic, skeletonised)', power: 50, wr: 30, year: 2016, status: 'current', look: L(RM, gold('titanium'), { thin: true, accent: '#c62f37' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 195000, tags: ['bestseller'], note: 'Only 7.75 mm thick: the brand’s most wearable everyday automatic.' });
  set({ collection: 'rm-sport', name: 'RM 030 Automatic Declutchable Rotor', ref: 'RM 030', size: 42.7, sizeLabel: '42.7 × 50 mm', material: 'Grade 5 titanium', metalKey: 'titanium', bezel: 'Titanium, spline screws', bracelet: 'Rubber strap', movement: 'Calibre RMAR2 (automatic, declutchable rotor)', power: 55, wr: 50, year: 2011, status: 'discontinued', look: L(RM, gold('titanium'), { accent: '#e3421f' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 175000, note: 'The rotor disengages automatically when the mainspring is fully wound, to protect it from wear.' });
  set({ collection: 'rm-sport', name: 'RM 010 Automatic', ref: 'RM 010', size: 39.3, sizeLabel: '39.3 × 48 mm', material: '18 ct white gold', metalKey: 'white', bezel: 'White gold, spline screws', bracelet: 'Rubber strap', movement: 'Skeletonised automatic', power: null, wr: 50, year: 2005, status: 'discontinued', look: L(RM, gold('white'), { accent: '#c62f37' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 145000 });
  set({ collection: 'rm-sport', name: 'RM 029 Automatic', ref: 'RM 029', size: 42.7, sizeLabel: '42.7 × 50 mm', material: 'Grade 5 titanium', metalKey: 'titanium', bezel: 'Titanium, spline screws', bracelet: 'Rubber strap', movement: 'Skeletonised automatic with oversize date', power: null, wr: 50, year: 2011, status: 'discontinued', look: L(RM, gold('titanium'), { accent: '#e8b31b' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 170000 });
  set({ collection: 'rm-sport', name: 'RM 016 Automatic Extra Flat', ref: 'RM 016', size: 38.3, sizeLabel: '38.3 × 49.8 mm', material: 'Grade 5 titanium', metalKey: 'titanium', bezel: 'Titanium, spline screws', bracelet: 'Rubber strap', movement: 'Skeletonised automatic', power: null, wr: 50, year: 2009, status: 'discontinued', look: L(RM, gold('titanium'), { thin: true, accent: '#5f6670' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 155000 });

  /* ---------------- Chronographs ---------------- */
  set({ collection: 'rm-chronograph', name: 'RM 011 Felipe Massa Flyback Chronograph', ref: 'RM 011', size: 40.1, sizeLabel: '40.1 × 49.94 mm', material: 'Grade 5 titanium', metalKey: 'titanium', bezel: 'Titanium, spline screws', bracelet: 'Rubber strap', movement: 'Calibre RMAC1 (automatic flyback chronograph, annual calendar)', power: 55, wr: 50, year: 2007, status: 'discontinued', look: L(RM, gold('titanium'), { chrono: { layout: 'rm' }, accent: '#e3421f' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', nickname: 'Felipe Massa', price: 210000, tags: ['bestseller', 'featured'], note: 'A flyback chronograph with annual calendar and oversize date, created with Formula 1 driver Felipe Massa.' });
  w({ material: 'Carbon TPT', metalKey: 'carbon', bezel: 'Carbon TPT, spline screws', dial: 'Skeletonised, Carbon TPT case', dialKey: 'skeleton', nickname: 'Felipe Massa', price: null, look: gold('carbon') });
  set({ collection: 'rm-chronograph', name: 'RM 72-01 Lifestyle Flyback Chronograph', ref: 'RM 72-01', size: 38.4, sizeLabel: '38.4 × 47.34 mm', material: '5N red gold', metalKey: 'rose', bezel: 'Red gold, spline screws', bracelet: 'Rubber strap', movement: 'Calibre CRMC1 (in-house automatic flyback chronograph)', power: 50, wr: 30, year: 2021, status: 'current', look: L(RM, gold('rose'), { chrono: { layout: 'rm' }, accent: '#5f6670' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: null, note: 'The brand’s first in-house chronograph calibre, with a double-pinion chronograph in a slimmer, everyday case.' });
  set({ collection: 'rm-chronograph', name: 'RM 65-01 Automatic Split-Seconds Chronograph', ref: 'RM 65-01', size: 44.5, sizeLabel: '44.5 × 49.94 mm', material: 'Carbon TPT', metalKey: 'carbon', bezel: 'Carbon TPT, spline screws', bracelet: 'Rubber strap', movement: 'Calibre RMAC4 (automatic split-seconds chronograph)', power: 60, wr: 50, year: 2021, status: 'current', look: L(RM, gold('carbon'), { chrono: { layout: 'rm' }, accent: '#e8b31b' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: null, tags: ['featured'], note: 'A split-seconds chronograph with a rapid-winding function, the most complex automatic in the collection.' });
  set({ collection: 'rm-chronograph', name: 'RM 50-03 McLaren F1 Tourbillon Split-Seconds Chronograph', ref: 'RM 50-03', size: 44.5, sizeLabel: '44.5 × 49.65 mm', material: 'Graph TPT and titanium', metalKey: 'carbon', bezel: 'Graph TPT, spline screws', bracelet: 'Rubber strap', movement: 'Manual-winding tourbillon split-seconds chronograph', power: 70, wr: 50, year: 2017, status: 'discontinued', style: 'complication', look: L(RM, gold('carbon'), { chrono: { layout: 'rm' }, accent: '#ef8a24' }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', nickname: 'McLaren', price: null, note: 'Limited to 75 pieces. At around 40 grams, one of the lightest mechanical chronographs ever made.' });

  /* ---------------- Tourbillons ---------------- */
  set({ collection: 'rm-tourbillon', name: 'RM 27-04 Tourbillon Rafael Nadal', ref: 'RM 27-04', size: 38.4, sizeLabel: '38.4 × 47.77 mm', material: 'Titanium and Carbon TPT', metalKey: 'titanium', bezel: 'Carbon TPT, spline screws', bracelet: 'Rubber strap', movement: 'Manual-winding tourbillon', power: 48, wr: 50, year: 2020, status: 'discontinued', look: L(RM, gold('titanium'), { tourbillon: true, accent: '#c4ff3d' }) });
  w({ dial: 'Cable-suspended movement', dialKey: 'skeleton', nickname: 'Nadal', price: null, note: 'Limited to 50 pieces. The movement is suspended on a woven steel cable net, built to withstand the shocks of tennis.' });

  /* ---------------- Women ---------------- */
  set({ collection: 'rm-women', name: 'RM 07-01 Automatic', ref: 'RM 07-01', size: 31.4, sizeLabel: '31.4 × 45.66 mm', material: '5N red gold, diamond-set', metalKey: 'rose', bezel: 'Diamond-set, 5N red gold', bracelet: 'Rubber strap', movement: 'Skeletonised automatic', power: 50, wr: 50, year: 2015, status: 'current', look: L(RM, gold('rose'), { gems: true, accent: '#d4a373', bracelet: { color: '#e7e1da' } }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: null });
  set({ collection: 'rm-women', name: 'RM 037 Automatic', ref: 'RM 037', size: 34.4, sizeLabel: '34.4 × 52.2 mm', material: '18 ct white gold, diamond-set', metalKey: 'white', bezel: 'Diamond-set, 18 ct white gold', bracelet: 'Rubber strap', movement: 'Skeletonised automatic', power: 50, wr: 50, year: 2013, status: 'discontinued', look: L(RM, gold('white'), { gems: true, accent: '#b8955c', bracelet: { color: '#f1f0ec' } }) });
  w({ dial: 'Skeletonised', dialKey: 'skeleton', price: 165000 });
})(window.CatalogBuilder);

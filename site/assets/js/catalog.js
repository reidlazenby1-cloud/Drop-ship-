/*
 * Catalog
 * ------------------------------------------------------------------
 * Every watch the store lists. Each entry has display fields (name,
 * reference, specs, price) and a `look` used to draw its illustration.
 *
 * PRICES ARE PLACEHOLDER ESTIMATES of late-2026 secondary-market
 * values in USD. Replace them with your supplier's real numbers before
 * taking orders. `price: null` shows "Price on request".
 *
 * To use a real photo for a watch, add `image: 'assets/img/your.jpg'`.
 */
(function (global) {
  'use strict';

  /* ---------------- collections ---------------- */
  var COLLECTIONS = [
    { slug: 'oyster-perpetual', name: 'Oyster Perpetual', cat: 'Classic', since: 1931, tag: 'The essence of the waterproof, self-winding wristwatch.', blurb: 'The purest expression of the Oyster concept: a waterproof case, a self-winding Perpetual movement and nothing superfluous. Offered in five sizes and a palette of lacquer and sunray dials, from silver to the joyful Celebration motif.' },
    { slug: 'datejust', name: 'Datejust', cat: 'Classic', since: 1945, tag: 'The archetype of the classic watch.', blurb: 'The first self-winding waterproof chronometer wristwatch to display the date in a window, magnified by the Cyclops lens since 1953. A vast range of sizes, metals, dials, bezels and bracelets makes it the most personal of classics.' },
    { slug: 'day-date', name: 'Day-Date', cat: 'Classic', since: 1956, tag: 'The ultimate watch of prestige.', blurb: 'Crafted exclusively in 18 ct gold or 950 platinum, the Day-Date was the first wristwatch to spell out the day of the week in full. Worn on the President bracelet, it remains the emblem of achievement.' },
    { slug: 'sky-dweller', name: 'Sky-Dweller', cat: 'Classic', since: 2012, tag: 'The watch for global travellers.', blurb: 'An annual calendar and a second time zone on an off-centre 24-hour disc, set through the rotatable Ring Command bezel. Ingenious, legible and built for life between time zones.' },
    { slug: 'land-dweller', name: 'Land-Dweller', cat: 'Classic', since: 2025, tag: 'A new chapter in modern watchmaking.', blurb: 'Introduced in 2025, the Land-Dweller pairs a flat, integrated case and Flat Jubilee bracelet with a honeycomb-motif dial and the high-frequency calibre 7135 and its Dynapulse escapement.' },
    { slug: '1908', name: '1908', cat: 'Classic', since: 2023, tag: 'Classical elegance, reimagined.', blurb: 'A slim, refined dress watch named for the year the brand was registered. A domed and fluted bezel, open-worked calibre 7140 visible through a sapphire caseback and an alligator strap.' },
    { slug: 'submariner', name: 'Submariner', cat: 'Professional', since: 1953, tag: 'The reference among divers’ watches.', blurb: 'Waterproof to 300 metres with a unidirectional rotatable bezel and Cerachrom insert, the Submariner set the standard for the divers’ watch and became an icon far beyond the sea.' },
    { slug: 'sea-dweller', name: 'Sea-Dweller', cat: 'Professional', since: 1967, tag: 'Built for saturation diving.', blurb: 'Engineered with a helium escape valve for professional deep-sea divers, the Sea-Dweller is waterproof to 1,220 metres and carries the red name line that recalls the original.' },
    { slug: 'deepsea', name: 'Deepsea', cat: 'Professional', since: 2008, tag: 'The conquest of the abyss.', blurb: 'The Ringlock system lets the Deepsea withstand pressure at 3,900 metres. The Deepsea Challenge goes to 11,000 metres in a 50 mm RLX titanium case.' },
    { slug: 'gmt-master-ii', name: 'GMT-Master II', cat: 'Professional', since: 1955, tag: 'The cosmopolitan watch.', blurb: 'Designed for airline pilots, the GMT-Master shows two time zones at once with a 24-hour hand and a two-colour bezel separating day from night. Pepsi, Batman, Sprite and Root Beer are part of watch folklore.' },
    { slug: 'cosmograph-daytona', name: 'Cosmograph Daytona', cat: 'Professional', since: 1963, tag: 'Born to race.', blurb: 'The chronograph made for endurance racing, with a tachymetric bezel to measure average speeds. The most sought-after chronograph in the world, from the Paul Newman to today’s calibre 4131.' },
    { slug: 'yacht-master', name: 'Yacht-Master', cat: 'Professional', since: 1992, tag: 'Nautical elegance.', blurb: 'A sailing watch with a bidirectional rotatable bezel, raised numerals and luxurious materials, from Rolesium to Everose gold on the Oysterflex bracelet and lightweight RLX titanium.' },
    { slug: 'yacht-master-ii', name: 'Yacht-Master II', cat: 'Professional', since: 2007, tag: 'The regatta chronograph.', blurb: 'A programmable countdown built for the start of a regatta. The 2026 generation is redesigned around the new calibre 4162 with a simpler, more legible display.' },
    { slug: 'explorer', name: 'Explorer', cat: 'Professional', since: 1953, tag: 'Made for the summits.', blurb: 'Born from the first ascent of Everest, the Explorer is defined by its 3, 6 and 9 numerals, robust Oyster case and supreme legibility.' },
    { slug: 'explorer-ii', name: 'Explorer II', cat: 'Professional', since: 1971, tag: 'For cave explorers and polar expeditions.', blurb: 'A fixed 24-hour bezel and orange 24-hour hand distinguish day from night where there is no daylight. Offered with the white "Polar" dial or black.' },
    { slug: 'air-king', name: 'Air-King', cat: 'Professional', since: 1945, tag: 'A tribute to the pioneers of flight.', blurb: 'A distinctive black dial combining large 3, 6 and 9 numerals with a prominent minute scale for navigational time readings, honouring the pilots of the Battle of Britain.' },
    { slug: 'milgauss', name: 'Milgauss', cat: 'Professional', since: 1956, tag: 'For scientists, resisting 1,000 gauss.', blurb: 'Designed for engineers and scientists exposed to magnetic fields, with the iconic lightning-bolt seconds hand and the green-tinted crystal of the GV models. Discontinued in 2023.' },
    { slug: 'cellini', name: 'Cellini', cat: 'Classic', since: 1968, tag: 'Classical dress watches.', blurb: 'The former dress line, with double bezels, lacquer dials and leather straps. Includes the Moonphase, Time, Date and Dual Time. Discontinued in 2022 and succeeded by the 1908.' },
    { slug: 'pearlmaster', name: 'Pearlmaster', cat: 'Classic', since: 1992, tag: 'Gem-set jewellery watches.', blurb: 'A jewellery line in precious metals with gem-set bezels, crafted dials and the rounded five-piece Pearlmaster bracelet.' },
    { slug: 'oysterquartz', name: 'Oysterquartz', cat: 'Classic', since: 1977, tag: 'The quartz era, done the Rolex way.', blurb: 'Angular cases, integrated bracelets and the in-house calibres 5035 and 5055. A cult collectable from the quartz era, produced until 2001.' }
  ];

  /* ---------------- builder helpers ---------------- */
  var CATALOG = [];
  var ctxDefaults = {};

  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function merge(a, b) {
    var out = {};
    var k;
    for (k in a) out[k] = isObj(a[k]) ? merge(a[k], {}) : a[k];
    for (k in b) {
      if (isObj(b[k]) && isObj(out[k])) out[k] = merge(out[k], b[k]);
      else out[k] = isObj(b[k]) ? merge(b[k], {}) : b[k];
    }
    return out;
  }
  function slug(s) {
    return String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function set(d) { ctxDefaults = d; }
  var used = {};
  function w(o) {
    var e = merge(ctxDefaults, o);
    e.look = merge(e.look || {}, {});
    e.look.size = e.look.size || e.size;
    var base = slug(e.name + ' ' + e.ref + ' ' + (e.dial || ''));
    var id = base, n = 2;
    while (used[id]) id = base + '-' + (n++);
    used[id] = 1;
    e.id = id;
    if (!e.condition) e.condition = e.status === 'current' ? 'Unworn' : (e.status === 'vintage' ? 'Vintage' : 'Pre-owned');
    CATALOG.push(e);
  }

  // metal presets for the illustrations
  function rolesor(g) {
    return { metal: 'steel', bezelMetal: g, crownMetal: g, markers: { metal: g }, hands: { metal: g }, bracelet: { metal: 'steel', center: g } };
  }
  function gold(g) {
    return { metal: g, bezelMetal: g, crownMetal: g, markers: { metal: g === 'white' || g === 'platinum' ? 'white' : g }, hands: { metal: g === 'white' || g === 'platinum' ? 'white' : g }, bracelet: { metal: g, center: g } };
  }
  function L() { // merge any number of look fragments
    var out = {};
    for (var i = 0; i < arguments.length; i++) out = merge(out, arguments[i]);
    return out;
  }

  // dial colours
  var C = {
    black: '#0c0c0d', blue: '#1d3f8f', brightBlue: '#2766c0', green: '#0f5a3a', olive: '#5e6b3c', mint: '#9cc8b8',
    slate: '#5d6269', champagne: '#cdb07a', silver: '#d6d7d8', white: '#f3f2ee', chocolate: '#4a2a1c', sundust: '#e0b39c',
    ice: '#cfe4ee', pink: '#e8b3bf', coral: '#d4473c', yellow: '#efc63a', turquoise: '#2ab3b3', aubergine: '#4c2a47',
    azzurro: '#5b8fd8', lavender: '#b6a5d9', pistachio: '#c5d8a3', beige: '#e2d2b4', grey: '#7a7e84', dblue: '#1c55aa'
  };
  var GEMS = ['#c4142f', '#e0472b', '#ef8a24', '#f2c12e', '#8fc33e', '#2f9a52', '#1f8fb0', '#2552b8', '#5a35b0', '#a23aa6', '#d23a7c'];

  /* =================================================================
   * OYSTER PERPETUAL
   * ================================================================= */
  var OP = { bezel: { type: 'domed' }, markers: { type: 'index-lume', lume: true }, hands: { type: 'baton' }, bracelet: { type: 'oyster', polishedCenter: false } };
  set({ collection: 'oyster-perpetual', name: 'Oyster Perpetual 41', ref: '124300', size: 41, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 100, year: 2020, status: 'current', look: L(OP, { metal: 'steel' }) });
  w({ dial: 'Silver', dialKey: 'silver', price: 7650, look: { dial: { color: C.silver } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 8450, look: { dial: { color: C.black, finish: 'lacquer' } } });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 8250, tags: ['bestseller'], look: { dial: { color: C.brightBlue } } });
  w({ dial: 'Green', dialKey: 'green', price: 8950, look: { dial: { color: '#2f7d4f' } } });
  w({ dial: 'Yellow', dialKey: 'yellow', price: 11800, note: 'One of the vivid lacquer dials introduced with the 41 mm Oyster Perpetual in 2020.', look: { dial: { color: C.yellow, finish: 'lacquer' } } });
  w({ dial: 'Coral red', dialKey: 'red', price: 11400, look: { dial: { color: C.coral, finish: 'lacquer' } } });
  w({ dial: 'Turquoise blue', dialKey: 'turquoise', nickname: 'Tiffany', price: 14900, tags: ['featured'], note: 'The turquoise lacquer dial is among the most sought-after modern Oyster Perpetual configurations.', look: { dial: { color: C.turquoise, finish: 'lacquer' } } });
  w({ dial: 'Celebration', dialKey: 'multi', nickname: 'Bubbles', year: 2023, price: 14200, note: 'Multicoloured bubbles on a turquoise lacquer dial, introduced in 2023.', look: { dial: { color: C.turquoise, finish: 'celebration' } } });
  w({ dial: 'Lavender', dialKey: 'purple', year: 2025, price: 8900, tags: ['new'], note: 'Part of the pastel dial palette added to the Oyster Perpetual in 2025.', look: { dial: { color: C.lavender, finish: 'lacquer' } } });
  w({ name: 'Oyster Perpetual 41 “100 Years”', ref: '134303', dial: 'Centenary', dialKey: 'champagne', material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', year: 2026, price: null, tags: ['new', 'featured'], note: 'A tribute to 100 years of the Oyster case, unveiled at Watches & Wonders 2026. Allocation pieces only: enquire for availability.', look: L(rolesor('yellow'), { dial: { color: '#d9c18a' } }) });

  set({ collection: 'oyster-perpetual', name: 'Oyster Perpetual 36', ref: '126000', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 100, year: 2020, status: 'current', look: L(OP, { metal: 'steel' }) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 7350, look: { dial: { color: C.brightBlue } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 6950, look: { dial: { color: C.silver } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 7400, look: { dial: { color: C.black, finish: 'lacquer' } } });
  w({ dial: 'Turquoise blue', dialKey: 'turquoise', nickname: 'Tiffany', price: 13600, tags: ['featured'], look: { dial: { color: C.turquoise, finish: 'lacquer' } } });
  w({ dial: 'Coral red', dialKey: 'red', price: 10900, look: { dial: { color: C.coral, finish: 'lacquer' } } });
  w({ dial: 'Candy pink', dialKey: 'pink', price: 9800, look: { dial: { color: '#ee9db2', finish: 'lacquer' } } });
  w({ dial: 'Yellow', dialKey: 'yellow', price: 10400, look: { dial: { color: C.yellow, finish: 'lacquer' } } });
  w({ dial: 'Green', dialKey: 'green', price: 8200, look: { dial: { color: '#2f7d4f' } } });
  w({ dial: 'Celebration', dialKey: 'multi', nickname: 'Bubbles', year: 2023, price: 13400, look: { dial: { color: C.turquoise, finish: 'celebration' } } });
  w({ dial: 'Pistachio', dialKey: 'green', year: 2025, price: 8600, tags: ['new'], look: { dial: { color: C.pistachio, finish: 'lacquer' } } });

  set({ collection: 'oyster-perpetual', name: 'Oyster Perpetual 34', ref: '124200', size: 34, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 2232', power: 55, wr: 100, year: 2020, status: 'current', look: L(OP, { metal: 'steel' }) });
  w({ dial: 'Silver', dialKey: 'silver', price: 6300, look: { dial: { color: C.silver } } });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 6600, look: { dial: { color: C.brightBlue } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 6700, look: { dial: { color: C.black, finish: 'lacquer' } } });
  w({ dial: 'Beige', dialKey: 'beige', year: 2025, price: 7100, tags: ['new'], look: { dial: { color: C.beige, finish: 'lacquer' } } });

  set({ collection: 'oyster-perpetual', name: 'Oyster Perpetual 31', ref: '277200', size: 31, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 2232', power: 55, wr: 100, year: 2020, status: 'current', look: L(OP, { metal: 'steel' }) });
  w({ dial: 'Candy pink', dialKey: 'pink', price: 7900, look: { dial: { color: '#ee9db2', finish: 'lacquer' } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 6200, look: { dial: { color: C.silver } } });
  w({ dial: 'Turquoise blue', dialKey: 'turquoise', price: 11200, look: { dial: { color: C.turquoise, finish: 'lacquer' } } });
  w({ dial: 'Green', dialKey: 'green', price: 7300, look: { dial: { color: '#2f7d4f' } } });
  w({ dial: 'Celebration', dialKey: 'multi', year: 2023, price: 11800, look: { dial: { color: C.turquoise, finish: 'celebration' } } });

  set({ collection: 'oyster-perpetual', name: 'Oyster Perpetual 28', ref: '276200', size: 28, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 2232', power: 55, wr: 100, year: 2020, status: 'current', look: L(OP, { metal: 'steel' }) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 5950, look: { dial: { color: C.brightBlue } } });
  w({ dial: 'Coral red', dialKey: 'red', price: 8400, look: { dial: { color: C.coral, finish: 'lacquer' } } });
  w({ dial: 'Candy pink', dialKey: 'pink', price: 7200, look: { dial: { color: '#ee9db2', finish: 'lacquer' } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 5800, look: { dial: { color: C.silver } } });

  /* =================================================================
   * DATEJUST
   * ================================================================= */
  var DJ = { bezel: { type: 'fluted' }, markers: { type: 'index', lume: true }, hands: { type: 'baton' }, date: true, bracelet: { type: 'jubilee' } };
  var WR = L(rolesor('white'), { bezelMetal: 'white', markers: { metal: 'white' }, hands: { metal: 'white' }, bracelet: { metal: 'steel', center: 'steel' } });

  set({ collection: 'datejust', name: 'Datejust 41', ref: '126334', size: 41, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2017, status: 'current', look: L(DJ, WR) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 12900, tags: ['bestseller'], look: { dial: { color: C.blue } } });
  w({ dial: 'Slate, green Roman numerals', dialKey: 'grey', nickname: 'Wimbledon', bracelet: 'Oyster', price: 13600, tags: ['featured'], note: 'Slate dial with green-outlined Roman numerals, a nod to the brand’s long association with tennis.', look: { dial: { color: C.slate }, markers: { type: 'roman', outline: '#2f8a4b' }, bracelet: { type: 'oyster' } } });
  w({ dial: 'Mint green', dialKey: 'green', price: 13900, look: { dial: { color: C.mint } } });
  w({ dial: 'Silver', dialKey: 'silver', bracelet: 'Oyster', price: 12100, look: { dial: { color: C.silver }, bracelet: { type: 'oyster' } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 12400, look: { dial: { color: C.black } } });
  w({ dial: 'Azzurro blue, fluted motif', dialKey: 'blue', year: 2022, price: 13400, look: { dial: { color: C.azzurro, finish: 'fluted' } } });

  set({ collection: 'datejust', name: 'Datejust 41', ref: '126300', size: 41, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 100, year: 2017, status: 'current', look: L(DJ, { metal: 'steel', bezel: { type: 'domed' }, bracelet: { type: 'oyster' } }) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 10600, look: { dial: { color: C.blue } } });
  w({ dial: 'Green', dialKey: 'green', price: 11300, look: { dial: { color: C.green } } });
  w({ dial: 'Slate, green Roman numerals', dialKey: 'grey', nickname: 'Wimbledon', bracelet: 'Jubilee', price: 11600, look: { dial: { color: C.slate }, markers: { type: 'roman', outline: '#2f8a4b' }, bracelet: { type: 'jubilee' } } });

  set({ collection: 'datejust', name: 'Datejust 41', ref: '126331', size: 41, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Fluted, 18 ct Everose gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2017, status: 'current', look: L(DJ, rolesor('everose')) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 18600, look: { dial: { color: C.chocolate } } });
  w({ dial: 'Slate, green Roman numerals', dialKey: 'grey', nickname: 'Wimbledon', price: 18200, look: { dial: { color: C.slate }, markers: { type: 'roman', outline: '#2f8a4b' } } });

  set({ collection: 'datejust', name: 'Datejust 41', ref: '126333', size: 41, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Fluted, 18 ct yellow gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2017, status: 'current', look: L(DJ, rolesor('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 16700, look: { dial: { color: C.champagne } } });
  w({ dial: 'Slate', dialKey: 'grey', price: 16200, look: { dial: { color: C.slate } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126234', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, WR) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 11100, look: { dial: { color: C.blue } } });
  w({ dial: 'Mint green', dialKey: 'green', price: 12600, look: { dial: { color: C.mint } } });
  w({ dial: 'Azzurro blue', dialKey: 'blue', price: 12100, look: { dial: { color: C.azzurro } } });
  w({ dial: 'Green, palm motif', dialKey: 'green', year: 2021, price: 13200, note: 'An engraved palm-leaf motif on an olive green dial, introduced in 2021.', look: { dial: { color: '#556b3c', finish: 'palm' }, markers: { type: 'none' } } });
  w({ dial: 'Silver, fluted motif', dialKey: 'silver', year: 2022, price: 12000, look: { dial: { color: C.silver, finish: 'fluted' } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126200', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, { metal: 'steel', bezel: { type: 'domed' }, bracelet: { type: 'oyster' } }) });
  w({ dial: 'Silver', dialKey: 'silver', price: 8600, look: { dial: { color: C.silver } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 8900, look: { dial: { color: C.black } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126231', size: 36, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Fluted, 18 ct Everose gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, rolesor('everose')) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 14600, look: { dial: { color: C.chocolate } } });
  w({ dial: 'Pink, diamond-set', dialKey: 'pink', price: 16900, look: { dial: { color: C.pink }, markers: { type: 'diamond' } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126233', size: 36, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Fluted, 18 ct yellow gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, rolesor('yellow')) });
  w({ dial: 'Champagne, diamond-set', dialKey: 'champagne', price: 15400, look: { dial: { color: C.champagne }, markers: { type: 'diamond' } } });
  w({ dial: 'Slate', dialKey: 'grey', price: 13600, look: { dial: { color: C.slate } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126281RBR', size: 36, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Diamond-set, 18 ct Everose gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, rolesor('everose'), { bezel: { type: 'gem' } }) });
  w({ dial: 'Chocolate, diamond-set', dialKey: 'brown', price: 22400, look: { dial: { color: C.chocolate }, markers: { type: 'diamond' } } });

  set({ collection: 'datejust', name: 'Datejust 36', ref: '126284RBR', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Diamond-set, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 3235', power: 70, wr: 100, year: 2018, status: 'current', look: L(DJ, WR, { bezel: { type: 'gem' } }) });
  w({ dial: 'Bright blue, diamond-set', dialKey: 'blue', price: 17900, look: { dial: { color: C.blue }, markers: { type: 'diamond' } } });

  set({ collection: 'datejust', name: 'Datejust 31', ref: '278274', size: 31, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2018, status: 'current', look: L(DJ, WR) });
  w({ dial: 'Aubergine, diamond-set', dialKey: 'purple', price: 11900, look: { dial: { color: C.aubergine }, markers: { type: 'diamond', roman69: true } } });
  w({ dial: 'Mint green', dialKey: 'green', price: 12200, look: { dial: { color: C.mint } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 9800, look: { dial: { color: C.silver } } });

  set({ collection: 'datejust', name: 'Datejust 31', ref: '278271', size: 31, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Domed, 18 ct Everose gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2018, status: 'current', look: L(DJ, rolesor('everose'), { bezel: { type: 'domed' } }) });
  w({ dial: 'Chocolate, diamond-set', dialKey: 'brown', price: 15700, look: { dial: { color: C.chocolate }, markers: { type: 'diamond' } } });

  set({ collection: 'datejust', name: 'Datejust 31', ref: '278273', size: 31, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Fluted, 18 ct yellow gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2018, status: 'current', look: L(DJ, rolesor('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 13900, look: { dial: { color: C.champagne } } });

  set({ collection: 'datejust', name: 'Datejust 31', ref: '278384RBR', size: 31, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Diamond-set, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2018, status: 'current', look: L(DJ, WR, { bezel: { type: 'gem' } }) });
  w({ dial: 'Olive green, diamond-set', dialKey: 'green', price: 17600, look: { dial: { color: C.olive }, markers: { type: 'diamond' } } });
  w({ dial: 'Aubergine, diamond-set', dialKey: 'purple', price: 17200, look: { dial: { color: C.aubergine }, markers: { type: 'diamond' } } });

  set({ collection: 'datejust', name: 'Lady-Datejust', ref: '279174', size: 28, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2015, status: 'current', look: L(DJ, WR) });
  w({ dial: 'Pink', dialKey: 'pink', price: 9900, look: { dial: { color: C.pink } } });
  w({ dial: 'Silver', dialKey: 'silver', price: 9400, look: { dial: { color: C.silver } } });
  set({ collection: 'datejust', name: 'Lady-Datejust', ref: '279173', size: 28, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Fluted, 18 ct yellow gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2015, status: 'current', look: L(DJ, rolesor('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 11600, look: { dial: { color: C.champagne } } });
  set({ collection: 'datejust', name: 'Lady-Datejust', ref: '279171', size: 28, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Fluted, 18 ct Everose gold', bracelet: 'Jubilee', movement: 'Calibre 2236', power: 55, wr: 100, year: 2015, status: 'current', look: L(DJ, rolesor('everose')) });
  w({ dial: 'Pink, diamond-set', dialKey: 'pink', price: 13200, look: { dial: { color: C.pink }, markers: { type: 'diamond' } } });
  set({ collection: 'datejust', name: 'Lady-Datejust', ref: '279175', size: 28, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 2236', power: 55, wr: 100, year: 2015, status: 'current', look: L(DJ, gold('everose'), { bracelet: { type: 'president' } }) });
  w({ dial: 'Sundust, diamond-set', dialKey: 'pink', price: 31800, look: { dial: { color: C.sundust }, markers: { type: 'diamond' } } });
  set({ collection: 'datejust', name: 'Lady-Datejust', ref: '279178', size: 28, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 2236', power: 55, wr: 100, year: 2015, status: 'current', look: L(DJ, gold('yellow'), { bracelet: { type: 'president' } }) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 30900, look: { dial: { color: C.champagne } } });

  /* =================================================================
   * DAY-DATE
   * ================================================================= */
  var DD = { bezel: { type: 'fluted' }, markers: { type: 'index' }, hands: { type: 'baton' }, date: true, day: true, bracelet: { type: 'president' } };
  set({ collection: 'day-date', name: 'Day-Date 40', ref: '228238', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2015, status: 'current', look: L(DD, gold('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 44200, tags: ['bestseller'], nickname: 'President', look: { dial: { color: C.champagne } } });
  w({ dial: 'White, Roman numerals', dialKey: 'white', price: 43100, look: { dial: { color: C.white, finish: 'lacquer' }, markers: { type: 'roman' } } });
  w({ dial: 'Green', dialKey: 'green', price: 52400, tags: ['featured'], look: { dial: { color: C.green } } });
  w({ dial: 'Black', dialKey: 'black', price: 45200, look: { dial: { color: C.black } } });
  set({ collection: 'day-date', name: 'Day-Date 40', ref: '228235', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2015, status: 'current', look: L(DD, gold('everose')) });
  w({ dial: 'Sundust, Roman numerals', dialKey: 'pink', price: 46300, look: { dial: { color: C.sundust }, markers: { type: 'roman' } } });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 46800, look: { dial: { color: C.chocolate } } });
  w({ dial: 'Olive green', dialKey: 'green', price: 49500, nickname: 'Olive', look: { dial: { color: C.olive } } });
  w({ dial: 'Green aventurine, baguette diamonds', dialKey: 'green', material: '18 ct gold', year: 2026, price: null, tags: ['new', 'featured'], note: 'Unveiled at Watches & Wonders 2026: a light green aventurine stone dial with eleven baguette-cut diamond hour markers. Off-catalogue: enquire for availability.', look: { dial: { color: '#7fb08d', finish: 'aventurine', sparkle: '#f7f0d4' }, markers: { type: 'baguette' } } });
  set({ collection: 'day-date', name: 'Day-Date 40', ref: '228239', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2015, status: 'current', look: L(DD, gold('white')) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 47300, look: { dial: { color: C.blue } } });
  w({ dial: 'Slate, Roman numerals', dialKey: 'grey', price: 45400, look: { dial: { color: C.slate }, markers: { type: 'roman' } } });
  set({ collection: 'day-date', name: 'Day-Date 40', ref: '228206', size: 40, material: '950 platinum', metalKey: 'platinum', bezel: 'Domed', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2015, status: 'current', look: L(DD, gold('platinum'), { bezel: { type: 'domed' } }) });
  w({ dial: 'Ice blue', dialKey: 'ice', price: 78500, tags: ['featured'], note: 'Ice blue is reserved for platinum models. A connoisseur’s Day-Date.', look: { dial: { color: C.ice } } });

  set({ collection: 'day-date', name: 'Day-Date 36', ref: '128238', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2019, status: 'current', look: L(DD, gold('yellow')) });
  w({ dial: 'Champagne, diamond-set', dialKey: 'champagne', price: 38600, look: { dial: { color: C.champagne }, markers: { type: 'diamond' } } });
  w({ dial: 'Green ombré', dialKey: 'green', price: 47200, look: { dial: { color: '#2f7a4c', finish: 'ombre' } } });
  w({ dial: 'White, Roman numerals', dialKey: 'white', price: 36900, look: { dial: { color: C.white, finish: 'lacquer' }, markers: { type: 'roman' } } });
  set({ collection: 'day-date', name: 'Day-Date 36', ref: '128235', size: 36, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2019, status: 'current', look: L(DD, gold('everose')) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 40300, look: { dial: { color: C.chocolate } } });
  set({ collection: 'day-date', name: 'Day-Date 36', ref: '128239', size: 36, material: '18 ct white gold', metalKey: 'white', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2019, status: 'current', look: L(DD, gold('white')) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 41600, look: { dial: { color: C.blue } } });
  set({ collection: 'day-date', name: 'Day-Date 36', ref: '128236', size: 36, material: '950 platinum', metalKey: 'platinum', bezel: 'Domed', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2019, status: 'current', look: L(DD, gold('platinum'), { bezel: { type: 'domed' } }) });
  w({ dial: 'Ice blue, diamond-set', dialKey: 'ice', price: 72400, look: { dial: { color: C.ice }, markers: { type: 'diamond' } } });
  set({ collection: 'day-date', name: 'Day-Date 36', ref: '128348RBR', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Diamond-set', bracelet: 'President', movement: 'Calibre 3255', power: 70, wr: 100, year: 2019, status: 'current', look: L(DD, gold('yellow'), { bezel: { type: 'gem' } }) });
  w({ dial: 'Champagne, diamond-set', dialKey: 'champagne', price: 62500, look: { dial: { color: C.champagne }, markers: { type: 'diamond' } } });

  /* =================================================================
   * SKY-DWELLER
   * ================================================================= */
  var SKY = { bezel: { type: 'ringcommand' }, markers: { type: 'index', lume: true }, hands: { type: 'baton' }, date: true, sky: true, bracelet: { type: 'oyster' } };
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336934', size: 42, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Ring Command, fluted 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, WR, { bracelet: { type: 'jubilee' } }) });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 19900, tags: ['bestseller'], look: { dial: { color: C.blue } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 18900, look: { dial: { color: C.black } } });
  w({ dial: 'Mint green', dialKey: 'green', price: 21600, look: { dial: { color: C.mint } } });
  w({ dial: 'Intense white', dialKey: 'white', bracelet: 'Oyster', price: 18600, look: { dial: { color: C.white, finish: 'lacquer' }, bracelet: { type: 'oyster' } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336933', size: 42, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Ring Command, fluted 18 ct yellow gold', bracelet: 'Oyster', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, rolesor('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 22600, look: { dial: { color: C.champagne } } });
  w({ dial: 'Bright black', dialKey: 'black', price: 22100, look: { dial: { color: C.black } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336935', size: 42, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Ring Command, fluted', bracelet: 'Oyster', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, gold('everose')) });
  w({ dial: 'Sundust', dialKey: 'pink', price: 52200, look: { dial: { color: C.sundust } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336938', size: 42, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Ring Command, fluted', bracelet: 'Oyster', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, gold('yellow')) });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 50100, look: { dial: { color: C.champagne } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336235', size: 42, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Ring Command, fluted', bracelet: 'Oysterflex', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, gold('everose'), { bracelet: { type: 'oysterflex', metal: 'everose' } }) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 44100, look: { dial: { color: C.chocolate } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336238', size: 42, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Ring Command, fluted', bracelet: 'Oysterflex', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, gold('yellow'), { bracelet: { type: 'oysterflex', metal: 'yellow' } }) });
  w({ dial: 'Bright black', dialKey: 'black', price: 44600, look: { dial: { color: C.black } } });
  set({ collection: 'sky-dweller', name: 'Sky-Dweller', ref: '336239', size: 42, material: '18 ct white gold', metalKey: 'white', bezel: 'Ring Command, fluted', bracelet: 'Oysterflex', movement: 'Calibre 9002', power: 72, wr: 100, year: 2023, status: 'current', look: L(SKY, gold('white'), { bracelet: { type: 'oysterflex', metal: 'white' } }) });
  w({ dial: 'Slate', dialKey: 'grey', price: 46100, look: { dial: { color: C.slate } } });

  /* =================================================================
   * LAND-DWELLER (2025)
   * ================================================================= */
  var LD = { bezel: { type: 'fluted' }, markers: { type: 'index' }, hands: { type: 'baton' }, bracelet: { type: 'integrated' }, dial: { finish: 'honeycomb' } };
  set({ collection: 'land-dweller', name: 'Land-Dweller 40', ref: '127334', size: 40, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, WR, { bracelet: { type: 'integrated' } }) });
  w({ dial: 'White, honeycomb motif', dialKey: 'white', price: 23400, tags: ['new', 'featured'], note: 'The first entirely new collection since 2012, with a 5 Hz calibre and the Dynapulse escapement.', look: { dial: { color: '#f1f0ec' } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 36', ref: '127234', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, WR, { bracelet: { type: 'integrated' } }) });
  w({ dial: 'White, honeycomb motif', dialKey: 'white', price: 18600, look: { dial: { color: '#f1f0ec' } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 40', ref: '127335', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Fluted', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('everose'), { bracelet: { type: 'integrated' } }) });
  w({ dial: 'White, honeycomb motif', dialKey: 'white', price: 58000, look: { dial: { color: '#f3efe8' } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 36', ref: '127235', size: 36, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Fluted', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('everose'), { bracelet: { type: 'integrated' } }) });
  w({ dial: 'White, honeycomb motif', dialKey: 'white', price: 47900, look: { dial: { color: '#f3efe8' } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 40', ref: '127336', size: 40, material: '950 platinum', metalKey: 'platinum', bezel: 'Fluted', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('platinum'), { bracelet: { type: 'integrated' } }) });
  w({ dial: 'Ice blue, honeycomb motif', dialKey: 'ice', price: 79500, look: { dial: { color: C.ice } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 36', ref: '127236', size: 36, material: '950 platinum', metalKey: 'platinum', bezel: 'Fluted', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('platinum'), { bracelet: { type: 'integrated' } }) });
  w({ dial: 'Ice blue, honeycomb motif', dialKey: 'ice', price: 71500, look: { dial: { color: C.ice } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 40', ref: '127386TBR', size: 40, material: '950 platinum and diamonds', metalKey: 'platinum', bezel: 'Diamond-set', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('platinum'), { bezel: { type: 'baguette' }, bracelet: { type: 'integrated' } }) });
  w({ dial: 'Ice blue, diamond-set honeycomb', dialKey: 'ice', price: null, look: { dial: { color: C.ice }, markers: { type: 'diamond' } } });
  set({ collection: 'land-dweller', name: 'Land-Dweller 40', ref: '127385TBR', size: 40, material: '18 ct Everose gold and diamonds', metalKey: 'everose', bezel: 'Diamond-set', bracelet: 'Flat Jubilee (integrated)', movement: 'Calibre 7135 (Dynapulse)', power: 66, wr: 100, year: 2025, status: 'current', tags: ['new'], look: L(LD, gold('everose'), { bezel: { type: 'baguette' }, bracelet: { type: 'integrated' } }) });
  w({ dial: 'White, diamond-set honeycomb', dialKey: 'white', price: null, look: { dial: { color: '#f3efe8' }, markers: { type: 'diamond' } } });

  /* =================================================================
   * 1908
   * ================================================================= */
  var P1908 = { bezel: { type: 'thin' }, markers: { type: '1908' }, hands: { type: 'leaf' }, smallSeconds: true, noTrack: true, dress: true, thin: true, bracelet: { type: 'alligator', color: '#4a2c1b' } };
  set({ collection: '1908', name: '1908', ref: '52508', size: 39, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Domed and fluted', bracelet: 'Brown alligator leather', movement: 'Calibre 7140', power: 66, wr: 50, year: 2023, status: 'current', look: L(P1908, gold('yellow')) });
  w({ dial: 'White', dialKey: 'white', price: 24600, look: { dial: { color: '#f5f3ed', finish: 'lacquer' } } });
  w({ dial: 'Black', dialKey: 'black', price: 25200, look: { dial: { color: C.black, finish: 'lacquer' }, bracelet: { color: '#141414' } } });
  set({ collection: '1908', name: '1908', ref: '52509', size: 39, material: '18 ct white gold', metalKey: 'white', bezel: 'Domed and fluted', bracelet: 'Black alligator leather', movement: 'Calibre 7140', power: 66, wr: 50, year: 2023, status: 'current', look: L(P1908, gold('white'), { bracelet: { color: '#141414' } }) });
  w({ dial: 'Black', dialKey: 'black', price: 25100, look: { dial: { color: C.black, finish: 'lacquer' } } });
  w({ dial: 'White', dialKey: 'white', price: 24400, look: { dial: { color: '#f5f3ed', finish: 'lacquer' } } });
  set({ collection: '1908', name: '1908', ref: '52506', size: 39, material: '950 platinum', metalKey: 'platinum', bezel: 'Domed and fluted', bracelet: 'Brown alligator leather', movement: 'Calibre 7140', power: 66, wr: 50, year: 2024, status: 'current', look: L(P1908, gold('platinum')) });
  w({ dial: 'Ice blue, rice-grain guilloché', dialKey: 'ice', price: 68400, tags: ['featured'], note: 'A guilloché rice-grain dial in ice blue, reserved for platinum.', look: { dial: { color: C.ice, finish: 'grain' } } });

  /* =================================================================
   * SUBMARINER
   * ================================================================= */
  var SUB = { bezel: { type: 'diver', color: '#111113' }, dial: { color: C.black, finish: 'lacquer' }, markers: { type: 'sub' }, hands: { type: 'mercedes' }, date: true, bracelet: { type: 'oyster' } };
  set({ collection: 'submariner', name: 'Submariner Date', ref: '126610LN', size: 41, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 300, year: 2020, status: 'current', look: L(SUB, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 13400, tags: ['bestseller', 'featured'], note: 'The definitive modern Submariner Date in a 41 mm case with calibre 3235.' });
  w({ ref: '126610LV', dial: 'Black', dialKey: 'black', bezel: 'Green Cerachrom, unidirectional', nickname: 'Starbucks', price: 15700, tags: ['bestseller'], look: { bezel: { color: '#0f4a2c' } } });
  set({ collection: 'submariner', name: 'Submariner', ref: '124060', size: 41, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 300, year: 2020, status: 'current', look: L(SUB, { metal: 'steel', date: false }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'No-Date', price: 11300, tags: ['bestseller'], note: 'The purist’s Submariner: symmetrical dial, no date, no Cyclops.' });
  set({ collection: 'submariner', name: 'Submariner Date', ref: '126613LB', size: 41, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 300, year: 2020, status: 'current', look: L(SUB, rolesor('yellow'), { bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) });
  w({ dial: 'Royal blue', dialKey: 'blue', nickname: 'Bluesy', price: 16900 });
  w({ ref: '126613LN', dial: 'Black', dialKey: 'black', bezel: 'Black Cerachrom, unidirectional', price: 15900, look: { bezel: { color: '#111113' }, dial: { color: C.black, finish: 'lacquer' } } });
  set({ collection: 'submariner', name: 'Submariner Date', ref: '126618LB', size: 41, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 300, year: 2020, status: 'current', look: L(SUB, gold('yellow'), { bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) });
  w({ dial: 'Royal blue', dialKey: 'blue', price: 44800 });
  w({ ref: '126618LN', dial: 'Black', dialKey: 'black', bezel: 'Black Cerachrom, unidirectional', price: 43200, look: { bezel: { color: '#111113' }, dial: { color: C.black, finish: 'lacquer' } } });
  set({ collection: 'submariner', name: 'Submariner Date', ref: '126619LB', size: 41, material: '18 ct white gold', metalKey: 'white', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 300, year: 2020, status: 'current', look: L(SUB, gold('white'), { bezel: { color: '#1b2f6b' } }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Cookie Monster', price: 45600 });

  /* =================================================================
   * SEA-DWELLER & DEEPSEA
   * ================================================================= */
  set({ collection: 'sea-dweller', name: 'Sea-Dweller', ref: '126600', size: 43, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 1220, year: 2017, status: 'current', look: L(SUB, { metal: 'steel' }) });
  w({ dial: 'Black, red name line', dialKey: 'black', nickname: 'Single Red', price: 13900, note: 'The 50th-anniversary Sea-Dweller with the red name line and helium escape valve.' });
  set({ collection: 'sea-dweller', name: 'Sea-Dweller', ref: '126603', size: 43, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 1220, year: 2019, status: 'current', look: L(SUB, rolesor('yellow')) });
  w({ dial: 'Black', dialKey: 'black', price: 17600 });

  var DS = L(SUB, { bezel: { type: 'deepsea', color: '#111113' }, cyclops: false });
  set({ collection: 'deepsea', name: 'Deepsea', ref: '136660', size: 44, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 3900, year: 2022, status: 'current', look: L(DS, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 14300 });
  w({ dial: 'D-blue', dialKey: 'blue', nickname: 'James Cameron', price: 15600, tags: ['featured'], note: 'The gradient D-blue dial commemorates the 2012 solo dive to the bottom of the Mariana Trench.', look: { dial: { color: C.dblue, color2: '#020305', finish: 'ombre' } } });
  set({ collection: 'deepsea', name: 'Deepsea', ref: '136668LB', size: 44, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 3900, year: 2024, status: 'current', look: L(DS, gold('yellow'), { bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) });
  w({ dial: 'Blue', dialKey: 'blue', price: 58900, note: 'The first Deepsea in solid 18 ct yellow gold, introduced in 2024.' });
  set({ collection: 'deepsea', name: 'Deepsea Challenge', ref: '126067', size: 50, material: 'RLX titanium', metalKey: 'titanium', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster, RLX titanium', movement: 'Calibre 3230', power: 70, wr: 11000, year: 2022, status: 'current', look: L(DS, gold('titanium'), { date: false, markers: { metal: 'white' }, hands: { metal: 'white' } }) });
  w({ dial: 'Black', dialKey: 'black', price: 26800, note: 'Waterproof to 11,000 metres: the commercial version of the watch taken to the Challenger Deep.' });

  /* =================================================================
   * GMT-MASTER II
   * ================================================================= */
  var GMT = { bezel: { type: 'gmt' }, dial: { color: C.black, finish: 'lacquer' }, markers: { type: 'sub' }, hands: { type: 'mercedes' }, date: true, bracelet: { type: 'jubilee' } };
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126710BLRO', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Blue and red Cerachrom, 24-hour', bracelet: 'Jubilee', movement: 'Calibre 3285', power: 70, wr: 100, year: 2018, status: 'current', look: L(GMT, { metal: 'steel', bezel: { color: '#1d2f70', color2: '#b5222f' }, gmt: '#b5222f' }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Pepsi', price: 22600, tags: ['bestseller', 'featured'], note: 'The red-and-blue bezel that defined the GMT-Master since 1955, in ceramic.' });
  w({ ref: '126710BLNR', dial: 'Black', dialKey: 'black', nickname: 'Batman', bezel: 'Black and blue Cerachrom, 24-hour', price: 19900, tags: ['bestseller'], look: { bezel: { color: '#141416', color2: '#1f3f88' }, gmt: '#2a4fa8' } });
  w({ ref: '126710GRNR', dial: 'Black', dialKey: 'black', nickname: 'Bruce Wayne', bezel: 'Grey and black Cerachrom, 24-hour', bracelet: 'Oyster', year: 2024, price: 18700, look: { bezel: { color: '#141416', color2: '#6f7276' }, gmt: '#2f8a4b', bracelet: { type: 'oyster' } } });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126720VTNR', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Green and black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2022, status: 'current', look: L(GMT, { metal: 'steel', bezel: { color: '#141416', color2: '#1d6a3e' }, gmt: '#2f9a52', leftCrown: true, bracelet: { type: 'oyster' } }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Sprite', price: 19600, note: 'Left-handed configuration: crown at 9 o’clock, date at 9.' });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126711CHNR', size: 40, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: 'Brown and black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2018, status: 'current', look: L(GMT, rolesor('everose'), { bezel: { color: '#141416', color2: '#5a3323' }, gmt: '#c98a70', bracelet: { type: 'oyster' } }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Root Beer', price: 21800 });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126713GRNR', size: 40, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Grey and black Cerachrom, 24-hour', bracelet: 'Jubilee', movement: 'Calibre 3285', power: 70, wr: 100, year: 2023, status: 'current', look: L(GMT, rolesor('yellow'), { bezel: { color: '#141416', color2: '#6f7276' }, gmt: '#d8b25a' }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Guinness', price: 23700 });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126715CHNR', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Brown and black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2018, status: 'current', look: L(GMT, gold('everose'), { bezel: { color: '#141416', color2: '#5a3323' }, gmt: '#c98a70', bracelet: { type: 'oyster' } }) });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Root Beer', price: 47300 });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126718GRNR', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Grey and black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2023, status: 'current', look: L(GMT, gold('yellow'), { bezel: { color: '#141416', color2: '#6f7276' }, gmt: '#d8b25a', dial: { color: '#6d4a1d', finish: 'tiger' }, markers: { type: 'diamond' }, bracelet: { type: 'oyster' } }) });
  w({ dial: 'Tiger iron, diamond-set', dialKey: 'brown', price: 55400, tags: ['featured'], note: 'A tiger iron stone dial with diamond hour markers: no two dials are alike.' });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126719BLRO', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Blue and red Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2018, status: 'current', look: L(GMT, gold('white'), { bezel: { color: '#1d2f70', color2: '#b5222f' }, gmt: '#b5222f', bracelet: { type: 'oyster' } }) });
  w({ dial: 'Meteorite', dialKey: 'grey', nickname: 'Pepsi', year: 2021, price: 52300, tags: ['featured'], look: { dial: { color: '#8e9194', finish: 'meteorite' } } });
  w({ dial: 'Midnight blue', dialKey: 'blue', nickname: 'Pepsi', price: 44900, look: { dial: { color: '#1a2c5a', finish: 'sunray' } } });
  set({ collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '126729VTNR', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Green and black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2025, status: 'current', look: L(GMT, gold('white'), { bezel: { color: '#141416', color2: '#1d6a3e' }, gmt: '#2f9a52', dial: { color: '#1f5a3c', finish: 'lacquer' }, bracelet: { type: 'oyster' } }) });
  w({ dial: 'Green ceramic', dialKey: 'green', price: 53800, tags: ['new', 'featured'], note: 'Introduced in 2025 with the brand’s first ceramic dial, matched to the green and black bezel.' });

  /* =================================================================
   * COSMOGRAPH DAYTONA
   * ================================================================= */
  var DAY = { bezel: { type: 'tachy', color: '#111113' }, markers: { type: 'index', lume: true }, hands: { type: 'baton' }, chrono: { sub: '#111113' }, bracelet: { type: 'oyster' } };
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126500LN', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, { metal: 'steel' }) });
  w({ dial: 'White, black counters', dialKey: 'white', nickname: 'Panda', price: 29800, tags: ['bestseller', 'featured'], note: 'The steel Daytona on calibre 4131: the most requested chronograph in the world.', look: { dial: { color: '#f4f4f1', finish: 'lacquer' }, chrono: { sub: '#121214', ring: '#b9bdc2' } } });
  w({ dial: 'Black', dialKey: 'black', price: 27100, tags: ['bestseller'], look: { dial: { color: C.black, finish: 'lacquer' }, chrono: { sub: '#0c0c0d', ring: '#c5c9ce' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126503', size: 40, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: '18 ct yellow gold, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, rolesor('yellow'), { bezel: { color: 'yellow' } }) });
  w({ dial: 'Golden, black counters', dialKey: 'champagne', price: 32300, look: { dial: { color: '#d7bd84' }, chrono: { sub: '#121214', ring: '#d8b25a' } } });
  w({ dial: 'Black, golden counters', dialKey: 'black', price: 31600, look: { dial: { color: C.black }, chrono: { sub: '#d7bd84', ring: '#d8b25a' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126508', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: '18 ct yellow gold, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('yellow'), { bezel: { color: 'yellow' } }) });
  w({ dial: 'Bright green', dialKey: 'green', nickname: 'John Mayer', price: 72500, tags: ['featured'], look: { dial: { color: '#1f6b3d' }, chrono: { sub: '#1f6b3d', ring: '#d8b25a' } } });
  w({ dial: 'Champagne', dialKey: 'champagne', price: 55900, look: { dial: { color: C.champagne }, chrono: { sub: '#cdb07a', ring: '#d8b25a' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126505', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: '18 ct Everose gold, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('everose'), { bezel: { color: 'everose' } }) });
  w({ dial: 'Sundust, black counters', dialKey: 'pink', price: 58300, look: { dial: { color: C.sundust }, chrono: { sub: '#121214', ring: '#c98a70' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126509', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: '18 ct white gold, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('white'), { bezel: { color: 'white' } }) });
  w({ dial: 'Silver, black counters', dialKey: 'silver', price: 56400, look: { dial: { color: C.silver }, chrono: { sub: '#121214', ring: '#c5c9ce' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126515LN', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oysterflex', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('everose'), { bracelet: { type: 'oysterflex', metal: 'everose' } }) });
  w({ dial: 'Sundust, black counters', dialKey: 'pink', price: 44300, look: { dial: { color: C.sundust }, chrono: { sub: '#121214', ring: '#c98a70' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126518LN', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oysterflex', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('yellow'), { bracelet: { type: 'oysterflex', metal: 'yellow' } }) });
  w({ dial: 'Black, golden counters', dialKey: 'black', price: 44200, look: { dial: { color: C.black }, chrono: { sub: '#d7bd84', ring: '#d8b25a' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126519LN', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oysterflex', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('white'), { bracelet: { type: 'oysterflex', metal: 'white' } }) });
  w({ dial: 'Steel grey, black counters', dialKey: 'grey', price: 42100, look: { dial: { color: '#8b9096' }, chrono: { sub: '#121214', ring: '#c5c9ce' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126506', size: 40, material: '950 platinum', metalKey: 'platinum', bezel: 'Chestnut brown Cerachrom, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('platinum'), { bezel: { color: '#4b2a1d' } }) });
  w({ dial: 'Ice blue', dialKey: 'ice', price: 146000, tags: ['featured'], note: 'Platinum, ice blue and chestnut brown, now with a sapphire caseback revealing calibre 4131.', look: { dial: { color: C.ice }, chrono: { sub: '#bcd6e3', ring: '#9aa3ad' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '125602', size: 40, material: 'Rolesium (Oystersteel and platinum)', metalKey: 'steel', bezel: 'Anthracite Cerachrom, monobloc', bracelet: 'Oyster', movement: 'Chronograph calibre', power: 72, wr: 100, year: 2026, status: 'current', look: L(DAY, { metal: 'steel', bezel: { color: '#2e3034' } }) });
  w({ dial: 'White enamel', dialKey: 'white', price: null, tags: ['new', 'featured'], note: 'Watches & Wonders 2026 novelty: a white enamelled dial and anthracite ceramic bezel. Reference as reported at launch.', look: { dial: { color: '#f8f7f3', finish: 'enamel' }, chrono: { sub: '#f8f7f3', ring: '#2e3034' } } });
  set({ collection: 'cosmograph-daytona', name: 'Cosmograph Daytona Rainbow', ref: '126595RBOW', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Gem-set, 36 baguette sapphires', bracelet: 'Oyster', movement: 'Calibre 4131', power: 72, wr: 100, year: 2023, status: 'current', look: L(DAY, gold('everose'), { bezel: { type: 'baguette', stones: GEMS } }) });
  w({ dial: 'Black, sapphire hour markers', dialKey: 'black', nickname: 'Rainbow', price: null, tags: ['featured'], note: 'Graduated rainbow sapphires on the bezel and dial. Sourced to order: enquire for current availability.', look: { dial: { color: C.black }, chrono: { sub: '#121214', ring: '#c98a70' }, markers: { type: 'baguette', stone: '#e0472b' } } });

  /* =================================================================
   * YACHT-MASTER / YACHT-MASTER II
   * ================================================================= */
  var YM = { bezel: { type: 'yacht', color: 'platinum' }, markers: { type: 'sub' }, hands: { type: 'mercedes' }, date: true, bracelet: { type: 'oyster' } };
  set({ collection: 'yacht-master', name: 'Yacht-Master 40', ref: '126622', size: 40, material: 'Rolesium', metalKey: 'steel', bezel: '950 platinum, raised numerals, bidirectional', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 100, year: 2019, status: 'current', look: L(YM, { metal: 'steel', bezelMetal: 'platinum' }) });
  w({ dial: 'Slate', dialKey: 'grey', price: 13600, look: { dial: { color: '#4f555c' }, hands: { seconds: '#2b5fbf' } } });
  w({ dial: 'Bright blue', dialKey: 'blue', price: 14100, look: { dial: { color: '#244fa6' } } });
  set({ collection: 'yacht-master', name: 'Yacht-Master 40', ref: '126655', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Black Cerachrom, raised numerals', bracelet: 'Oysterflex', movement: 'Calibre 3235', power: 70, wr: 100, year: 2019, status: 'current', look: L(YM, gold('everose'), { bezel: { color: '#1a1a1c', textMetal: 'everose' }, dial: { color: C.black }, bracelet: { type: 'oysterflex', metal: 'everose' } }) });
  w({ dial: 'Black', dialKey: 'black', price: 27600 });
  set({ collection: 'yacht-master', name: 'Yacht-Master 40', ref: '126621', size: 40, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: '18 ct Everose gold, raised numerals', bracelet: 'Oyster', movement: 'Calibre 3235', power: 70, wr: 100, year: 2019, status: 'current', look: L(YM, rolesor('everose'), { bezel: { color: 'everose' } }) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 18700, look: { dial: { color: C.chocolate } } });
  set({ collection: 'yacht-master', name: 'Yacht-Master 37', ref: '268622', size: 37, material: 'Rolesium', metalKey: 'steel', bezel: '950 platinum, raised numerals, bidirectional', bracelet: 'Oyster', movement: 'Calibre 2236', power: 55, wr: 100, year: 2019, status: 'current', look: L(YM, { metal: 'steel', bezelMetal: 'platinum' }) });
  w({ dial: 'Slate', dialKey: 'grey', price: 12900, look: { dial: { color: '#4f555c' } } });
  set({ collection: 'yacht-master', name: 'Yacht-Master 37', ref: '268655', size: 37, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Black Cerachrom, raised numerals', bracelet: 'Oysterflex', movement: 'Calibre 2236', power: 55, wr: 100, year: 2019, status: 'current', look: L(YM, gold('everose'), { bezel: { color: '#1a1a1c', textMetal: 'everose' }, bracelet: { type: 'oysterflex', metal: 'everose' } }) });
  w({ dial: 'Chocolate', dialKey: 'brown', price: 24200, look: { dial: { color: C.chocolate } } });
  set({ collection: 'yacht-master', name: 'Yacht-Master 42', ref: '226659', size: 42, material: '18 ct white gold', metalKey: 'white', bezel: 'Black Cerachrom, raised numerals', bracelet: 'Oysterflex', movement: 'Calibre 3235', power: 70, wr: 100, year: 2019, status: 'current', look: L(YM, gold('white'), { bezel: { color: '#1a1a1c', textMetal: 'white' }, dial: { color: C.black }, bracelet: { type: 'oysterflex', metal: 'white' } }) });
  w({ dial: 'Intense black', dialKey: 'black', price: 29200 });
  set({ collection: 'yacht-master', name: 'Yacht-Master 42', ref: '226658', size: 42, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Black Cerachrom, raised numerals', bracelet: 'Oysterflex', movement: 'Calibre 3235', power: 70, wr: 100, year: 2023, status: 'current', look: L(YM, gold('yellow'), { bezel: { color: '#1a1a1c', textMetal: 'yellow' }, dial: { color: C.black }, bracelet: { type: 'oysterflex', metal: 'yellow' } }) });
  w({ dial: 'Intense black', dialKey: 'black', price: 38700 });
  set({ collection: 'yacht-master', name: 'Yacht-Master 42', ref: '226627', size: 42, material: 'RLX titanium', metalKey: 'titanium', bezel: 'Black Cerachrom, matt', bracelet: 'Oyster, RLX titanium', movement: 'Calibre 3235', power: 70, wr: 100, year: 2023, status: 'current', look: L(YM, gold('titanium'), { bezel: { color: '#1a1a1c', textMetal: 'white' }, dial: { color: '#16171a', finish: 'matte' }, markers: { metal: 'white' }, hands: { metal: 'white' } }) });
  w({ dial: 'Intense black, matt', dialKey: 'black', price: 15700, note: 'Lightweight RLX titanium, developed from the Deepsea Challenge and proven on the racing yacht.' });

  var YM2 = { bezel: { type: 'yacht2', color: '#1d3f8f' }, markers: { type: 'index', lume: true }, hands: { type: 'mercedes' }, regatta: true, bracelet: { type: 'oyster' }, dial: { color: '#f2f2ef', finish: 'lacquer' } };
  set({ collection: 'yacht-master-ii', name: 'Yacht-Master II', ref: '126680', size: 44, material: 'Oystersteel', metalKey: 'steel', bezel: 'Blue Cerachrom, Ring Command', bracelet: 'Oyster', movement: 'Calibre 4162', power: null, wr: 100, year: 2026, status: 'current', tags: ['new'], look: L(YM2, { metal: 'steel' }) });
  w({ dial: 'White', dialKey: 'white', price: 23900, tags: ['new', 'featured'], note: 'The redesigned regatta chronograph of 2026, programmed through the lower pusher and driven by the new calibre 4162.' });
  set({ collection: 'yacht-master-ii', name: 'Yacht-Master II', ref: '126688', size: 44, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Blue Cerachrom, Ring Command', bracelet: 'Oyster', movement: 'Calibre 4162', power: null, wr: 100, year: 2026, status: 'current', tags: ['new'], look: L(YM2, gold('yellow')) });
  w({ dial: 'White', dialKey: 'white', price: 63500, tags: ['new'] });

  /* =================================================================
   * EXPLORER / EXPLORER II / AIR-KING
   * ================================================================= */
  var EXP = { bezel: { type: 'domed' }, dial: { color: C.black, finish: 'lacquer' }, markers: { type: 'explorer' }, hands: { type: 'mercedes' }, bracelet: { type: 'oyster' } };
  set({ collection: 'explorer', name: 'Explorer 40', ref: '224270', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 100, year: 2023, status: 'current', look: L(EXP, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 8700, tags: ['bestseller'] });
  set({ collection: 'explorer', name: 'Explorer 36', ref: '124270', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 100, year: 2021, status: 'current', look: L(EXP, { metal: 'steel' }) });
  w({ dial: 'Black', dialKey: 'black', price: 7700, note: 'A return to the original 36 mm Explorer proportions.' });
  w({ ref: '124273', dial: 'Black', dialKey: 'black', material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', price: 11600, note: 'The first Explorer in Rolesor, with a yellow gold bezel, crown and centre links.', look: rolesor('yellow') });

  set({ collection: 'explorer-ii', name: 'Explorer II', ref: '226570', size: 42, material: 'Oystersteel', metalKey: 'steel', bezel: 'Fixed, engraved 24-hour graduation', bracelet: 'Oyster', movement: 'Calibre 3285', power: 70, wr: 100, year: 2021, status: 'current', look: { metal: 'steel', bezel: { type: 'exp2' }, markers: { type: 'sub', metal: 'white' }, hands: { type: 'mercedes' }, date: true, gmt: '#e8641b', bracelet: { type: 'oyster' } } });
  w({ dial: 'White', dialKey: 'white', nickname: 'Polar', price: 11000, tags: ['featured'], look: { dial: { color: '#f3f3f0', finish: 'lacquer' }, lume: '#f3f4ee', markers: { metal: 'black' }, hands: { metal: 'black' } } });
  w({ dial: 'Black', dialKey: 'black', price: 10500, look: { dial: { color: C.black, finish: 'lacquer' } } });

  set({ collection: 'air-king', name: 'Air-King', ref: '126900', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3230', power: 70, wr: 100, year: 2022, status: 'current', look: { metal: 'steel', bezel: { type: 'domed' }, guards: true, dial: { color: '#0d0d0e', finish: 'lacquer' }, markers: { type: 'airking' }, hands: { type: 'mercedes', seconds: '#3aa64c' }, bracelet: { type: 'oyster' } } });
  w({ dial: 'Black', dialKey: 'black', price: 8300, note: 'Crown guards and a "0" before the 5 on the minute scale distinguish the 2022 generation.' });

  /* =================================================================
   * DISCONTINUED MODERN REFERENCES
   * ================================================================= */
  var PO = { status: 'discontinued' };
  // Submariner
  set(merge(PO, { collection: 'submariner', name: 'Submariner Date', ref: '116610LN', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 300, year: 2010, endYear: 2020, look: L(SUB, { metal: 'steel', size: 40 }) }));
  w({ dial: 'Black', dialKey: 'black', price: 11700, note: 'The first Submariner with a Cerachrom bezel and Maxi dial.' });
  w({ ref: '116610LV', dial: 'Green', dialKey: 'green', nickname: 'Hulk', bezel: 'Green Cerachrom, unidirectional', price: 17900, tags: ['featured'], note: 'Green dial, green bezel. Discontinued in 2020 and now a modern collectable.', look: { bezel: { color: '#0f4a2c' }, dial: { color: '#14663a', finish: 'sunray' } } });
  set(merge(PO, { collection: 'submariner', name: 'Submariner', ref: '114060', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3130', power: 48, wr: 300, year: 2012, endYear: 2020, look: L(SUB, { metal: 'steel', size: 40, date: false }) }));
  w({ dial: 'Black', dialKey: 'black', price: 10300 });
  set(merge(PO, { collection: 'submariner', name: 'Submariner Date', ref: '116613LB', size: 40, material: 'Yellow Rolesor', metalKey: 'rolesor-yellow', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 300, year: 2009, endYear: 2020, look: L(SUB, rolesor('yellow'), { size: 40, bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) }));
  w({ dial: 'Royal blue', dialKey: 'blue', nickname: 'Bluesy', price: 14600 });
  set(merge(PO, { collection: 'submariner', name: 'Submariner Date', ref: '116619LB', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 300, year: 2008, endYear: 2020, look: L(SUB, gold('white'), { size: 40, bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) }));
  w({ dial: 'Blue', dialKey: 'blue', nickname: 'Smurf', price: 38500 });
  set(merge(PO, { collection: 'submariner', name: 'Submariner Date', ref: '116618LB', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Blue Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 300, year: 2008, endYear: 2020, look: L(SUB, gold('yellow'), { size: 40, bezel: { color: '#1b2f6b' }, dial: { color: '#1f3f8c', finish: 'sunray' } }) }));
  w({ dial: 'Royal blue', dialKey: 'blue', price: 36400 });
  set(merge(PO, { collection: 'submariner', name: 'Submariner Date', ref: '16610', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black aluminium, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 300, year: 1988, endYear: 2010, look: L(SUB, { metal: 'steel', size: 40, bezel: { color: '#18181b' }, dial: { finish: 'matte' }, lume: '#efe6c8' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 9300 });
  w({ ref: '16610LV', dial: 'Black', dialKey: 'black', nickname: 'Kermit', bezel: 'Green aluminium, unidirectional', price: 14700, note: 'The 50th-anniversary Submariner of 2003 with a green aluminium insert.', look: { bezel: { color: '#2f7a3f' } } });
  set(merge(PO, { collection: 'submariner', name: 'Submariner', ref: '14060M', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black aluminium, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3130', power: 50, wr: 300, year: 1999, endYear: 2012, look: L(SUB, { metal: 'steel', size: 40, date: false, bezel: { color: '#18181b' }, dial: { finish: 'matte' } }) }));
  w({ dial: 'Black', dialKey: 'black', price: 8900 });

  // GMT
  set(merge(PO, { collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '116710LN', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3186', power: 48, wr: 100, year: 2007, endYear: 2019, look: L(GMT, { metal: 'steel', bezel: { color: '#141416', color2: '#141416' }, gmt: '#2f8a4b', bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Black', dialKey: 'black', price: 13900 });
  w({ ref: '116710BLNR', dial: 'Black', dialKey: 'black', nickname: 'Batman', bezel: 'Black and blue Cerachrom, 24-hour', price: 17600, note: 'The first two-colour ceramic bezel, on the Oyster bracelet.', look: { bezel: { color: '#141416', color2: '#1f3f88' }, gmt: '#2a4fa8' } });
  set(merge(PO, { collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '116719BLRO', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Blue and red Cerachrom, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3186', power: 48, wr: 100, year: 2014, endYear: 2018, look: L(GMT, gold('white'), { bezel: { color: '#1d2f70', color2: '#b5222f' }, gmt: '#b5222f', bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'Pepsi', price: 36200 });
  set(merge(PO, { collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '16710', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Aluminium, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3185 / 3186', power: 50, wr: 100, year: 1989, endYear: 2007, look: L(GMT, { metal: 'steel', dial: { finish: 'matte' }, lume: '#efe6c8', bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'Coke', bezel: 'Black and red aluminium, 24-hour', price: 14200, look: { bezel: { color: '#1a1a1d', color2: '#b0303a' }, gmt: '#b0303a' } });
  w({ dial: 'Black', dialKey: 'black', nickname: 'Pepsi', bezel: 'Blue and red aluminium, 24-hour', price: 14800, look: { bezel: { color: '#283f86', color2: '#b0303a' }, gmt: '#b0303a' } });

  // Daytona
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '116500LN', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4130', power: 72, wr: 100, year: 2016, endYear: 2023, look: L(DAY, { metal: 'steel' }) }));
  w({ dial: 'White, black counters', dialKey: 'white', nickname: 'Panda', price: 27900, tags: ['featured'], look: { dial: { color: '#f4f4f1', finish: 'lacquer' }, chrono: { sub: '#121214', ring: '#121214' } } });
  w({ dial: 'Black', dialKey: 'black', price: 25600, look: { dial: { color: C.black, finish: 'lacquer' }, chrono: { sub: '#0c0c0d', ring: '#c5c9ce' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '116520', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Steel, engraved tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4130', power: 72, wr: 100, year: 2000, endYear: 2016, look: L(DAY, { metal: 'steel', bezel: { color: 'steel' } }) }));
  w({ dial: 'White, black counters', dialKey: 'white', price: 19800, look: { dial: { color: '#f2f2ef', finish: 'lacquer' }, chrono: { sub: '#f2f2ef', ring: '#121214' } } });
  w({ dial: 'Black', dialKey: 'black', price: 19200, look: { dial: { color: C.black }, chrono: { sub: '#0c0c0d', ring: '#c5c9ce' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '16520', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Steel, engraved tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4030 (Zenith base)', power: 54, wr: 100, year: 1988, endYear: 2000, look: L(DAY, { metal: 'steel', bezel: { color: 'steel' }, lume: '#efe6c8' }) }));
  w({ dial: 'White, black counters', dialKey: 'white', nickname: 'Zenith', price: 26400, note: 'The first automatic Daytona, built on a Zenith El Primero base.', look: { dial: { color: '#f2f2ef', finish: 'lacquer' }, chrono: { sub: '#f2f2ef', ring: '#121214' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '116508', size: 40, material: '18 ct yellow gold', metalKey: 'yellow', bezel: '18 ct yellow gold, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4130', power: 72, wr: 100, year: 2016, endYear: 2023, look: L(DAY, gold('yellow'), { bezel: { color: 'yellow' } }) }));
  w({ dial: 'Green', dialKey: 'green', nickname: 'John Mayer', price: 68900, tags: ['featured'], look: { dial: { color: '#1f6b3d' }, chrono: { sub: '#1f6b3d', ring: '#d8b25a' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '116506', size: 40, material: '950 platinum', metalKey: 'platinum', bezel: 'Chestnut brown Cerachrom, tachymetric scale', bracelet: 'Oyster', movement: 'Calibre 4130', power: 72, wr: 100, year: 2013, endYear: 2023, look: L(DAY, gold('platinum'), { bezel: { color: '#4b2a1d' } }) }));
  w({ dial: 'Ice blue', dialKey: 'ice', price: 96000, note: 'The 50th-anniversary Daytona of 2013, the first in platinum.', look: { dial: { color: C.ice }, chrono: { sub: '#bcd6e3', ring: '#9aa3ad' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '116515LN', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Black Cerachrom, tachymetric scale', bracelet: 'Oysterflex', movement: 'Calibre 4130', power: 72, wr: 100, year: 2017, endYear: 2023, look: L(DAY, gold('everose'), { bracelet: { type: 'oysterflex', metal: 'everose' } }) }));
  w({ dial: 'Chocolate', dialKey: 'brown', price: 38200, look: { dial: { color: C.chocolate }, chrono: { sub: '#3d2217', ring: '#c98a70' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '126529LN', size: 40, material: '18 ct white gold', metalKey: 'white', bezel: 'Black Cerachrom, red “100”', bracelet: 'Oyster', movement: 'Calibre 4132', power: 72, wr: 100, year: 2023, endYear: 2024, look: L(DAY, gold('white'), { hands: { redTip: true } }) }));
  w({ dial: 'Black, white counters', dialKey: 'black', nickname: 'Le Mans', price: 112000, tags: ['featured'], note: 'Celebrating 100 years of the 24 Hours of Le Mans, with a 24-hour counter. Produced for a single year.', look: { dial: { color: C.black, finish: 'lacquer' }, chrono: { sub: '#f2f2ef', ring: '#0c0c0d' } } });
  set(merge(PO, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona Rainbow', ref: '116595RBOW', size: 40, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Gem-set, 36 baguette sapphires', bracelet: 'Oyster', movement: 'Calibre 4130', power: 72, wr: 100, year: 2018, endYear: 2023, look: L(DAY, gold('everose'), { bezel: { type: 'baguette', stones: GEMS } }) }));
  w({ dial: 'Black, sapphire hour markers', dialKey: 'black', nickname: 'Rainbow', price: null, look: { dial: { color: C.black }, chrono: { sub: '#121214', ring: '#c98a70' }, markers: { type: 'baguette', stone: '#e0472b' } } });

  // Explorer, Explorer II, Air-King, Milgauss
  set(merge(PO, { collection: 'explorer', name: 'Explorer', ref: '214270', size: 39, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3132', power: 48, wr: 100, year: 2010, endYear: 2021, look: L(EXP, { metal: 'steel' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 7700 });
  set(merge(PO, { collection: 'explorer', name: 'Explorer', ref: '114270', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3130', power: 50, wr: 100, year: 2001, endYear: 2010, look: L(EXP, { metal: 'steel' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 7000 });
  set(merge(PO, { collection: 'explorer', name: 'Explorer', ref: '14270', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3000', power: 42, wr: 100, year: 1989, endYear: 2001, look: L(EXP, { metal: 'steel', lume: '#eadfbd' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 7400 });
  set(merge(PO, { collection: 'explorer-ii', name: 'Explorer II', ref: '216570', size: 42, material: 'Oystersteel', metalKey: 'steel', bezel: 'Fixed, engraved 24-hour graduation', bracelet: 'Oyster', movement: 'Calibre 3187', power: 48, wr: 100, year: 2011, endYear: 2021, look: { metal: 'steel', bezel: { type: 'exp2' }, markers: { type: 'sub', metal: 'white' }, hands: { type: 'mercedes' }, date: true, gmt: '#e8641b', bracelet: { type: 'oyster' } } }));
  w({ dial: 'White', dialKey: 'white', nickname: 'Polar', price: 10400, look: { dial: { color: '#f3f3f0', finish: 'lacquer' }, markers: { metal: 'black' }, hands: { metal: 'black' } } });
  w({ dial: 'Black', dialKey: 'black', price: 9900, look: { dial: { color: C.black, finish: 'lacquer' } } });
  set(merge(PO, { collection: 'explorer-ii', name: 'Explorer II', ref: '16570', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Fixed, engraved 24-hour graduation', bracelet: 'Oyster', movement: 'Calibre 3185 / 3187', power: 50, wr: 100, year: 1989, endYear: 2011, look: { metal: 'steel', bezel: { type: 'exp2' }, markers: { type: 'sub', metal: 'black' }, hands: { type: 'mercedes', metal: 'black' }, date: true, gmt: '#c9302c', lume: '#efe6c8', bracelet: { type: 'oyster' }, dial: { color: '#f1f0ea', finish: 'matte' } } }));
  w({ dial: 'White', dialKey: 'white', nickname: 'Polar', price: 9900 });
  set(merge(PO, { collection: 'air-king', name: 'Air-King', ref: '116900', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3131', power: 48, wr: 100, year: 2016, endYear: 2022, look: { metal: 'steel', bezel: { type: 'domed' }, guards: false, dial: { color: '#0d0d0e', finish: 'lacquer' }, markers: { type: 'airking' }, hands: { type: 'mercedes', seconds: '#3aa64c' }, bracelet: { type: 'oyster' } } }));
  w({ dial: 'Black', dialKey: 'black', price: 8200 });
  set(merge(PO, { collection: 'air-king', name: 'Air-King', ref: '114200', size: 34, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3130', power: 50, wr: 100, year: 2007, endYear: 2014, look: L(OP, { metal: 'steel' }) }));
  w({ dial: 'Blue', dialKey: 'blue', price: 5900, look: { dial: { color: C.blue } } });
  set(merge(PO, { collection: 'milgauss', name: 'Milgauss', ref: '116400GV', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 3131', power: 48, wr: 100, year: 2007, endYear: 2023, look: { metal: 'steel', bezel: { type: 'domed' }, markers: { type: 'index', lume: true }, hands: { type: 'baton', milgauss: true, seconds: '#f07c1c' }, crystalTint: '#2fbf5f', bracelet: { type: 'oyster' } } }));
  w({ dial: 'Z-blue', dialKey: 'blue', nickname: 'Z-Blue', price: 11700, tags: ['featured'], note: 'Electric Z-blue dial under the green-tinted Glace Verte crystal, with the lightning-bolt seconds hand.', look: { dial: { color: '#2c72c9' } } });
  w({ dial: 'Black', dialKey: 'black', price: 10900, look: { dial: { color: C.black } } });
  w({ ref: '116400', dial: 'White', dialKey: 'white', price: 9900, look: { dial: { color: '#f2f2ef', finish: 'lacquer' }, crystalTint: null } });

  // Sea-Dweller / Deepsea
  set(merge(PO, { collection: 'sea-dweller', name: 'Sea-Dweller 4000', ref: '116600', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 1220, year: 2014, endYear: 2017, look: L(SUB, { metal: 'steel', cyclops: false }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'SD4K', price: 11900, note: 'A three-year production run made it the shortest-lived modern Sea-Dweller.' });
  set(merge(PO, { collection: 'sea-dweller', name: 'Sea-Dweller', ref: '16600', size: 40, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black aluminium, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 1220, year: 1989, endYear: 2009, look: L(SUB, { metal: 'steel', cyclops: false, bezel: { color: '#18181b' }, dial: { finish: 'matte' }, lume: '#efe6c8' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 9900 });
  set(merge(PO, { collection: 'deepsea', name: 'Deepsea', ref: '116660', size: 44, material: 'Oystersteel', metalKey: 'steel', bezel: 'Black Cerachrom, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 3900, year: 2008, endYear: 2018, look: L(DS, { metal: 'steel' }) }));
  w({ dial: 'Black', dialKey: 'black', price: 10900 });
  w({ dial: 'D-blue', dialKey: 'blue', nickname: 'James Cameron', price: 12600, look: { dial: { color: C.dblue, color2: '#020305', finish: 'ombre' } } });

  // Yacht-Master II, Yacht-Master
  set(merge(PO, { collection: 'yacht-master-ii', name: 'Yacht-Master II', ref: '116680', size: 44, material: 'Oystersteel', metalKey: 'steel', bezel: 'Blue Cerachrom, Ring Command', bracelet: 'Oyster', movement: 'Calibre 4161', power: 72, wr: 100, year: 2013, endYear: 2026, look: L(YM2, { metal: 'steel' }) }));
  w({ dial: 'White', dialKey: 'white', price: 16600, note: 'The first-generation steel regatta chronograph, succeeded in 2026.' });
  set(merge(PO, { collection: 'yacht-master-ii', name: 'Yacht-Master II', ref: '116681', size: 44, material: 'Everose Rolesor', metalKey: 'rolesor-everose', bezel: '18 ct Everose gold, Ring Command', bracelet: 'Oyster', movement: 'Calibre 4161', power: 72, wr: 100, year: 2017, endYear: 2026, look: L(YM2, rolesor('everose'), { bezel: { color: '#1d3f8f' } }) }));
  w({ dial: 'White', dialKey: 'white', price: 19300 });
  set(merge(PO, { collection: 'yacht-master-ii', name: 'Yacht-Master II', ref: '116688', size: 44, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Blue Cerachrom, Ring Command', bracelet: 'Oyster', movement: 'Calibre 4161', power: 72, wr: 100, year: 2007, endYear: 2026, look: L(YM2, gold('yellow')) }));
  w({ dial: 'White', dialKey: 'white', price: 32800 });
  set(merge(PO, { collection: 'yacht-master', name: 'Yacht-Master 40', ref: '116622', size: 40, material: 'Rolesium', metalKey: 'steel', bezel: '950 platinum, raised numerals', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 100, year: 2012, endYear: 2019, look: L(YM, { metal: 'steel', bezelMetal: 'platinum' }) }));
  w({ dial: 'Royal blue', dialKey: 'blue', price: 11800, look: { dial: { color: '#244fa6' } } });
  set(merge(PO, { collection: 'yacht-master', name: 'Yacht-Master', ref: '16622', size: 40, material: 'Rolesium', metalKey: 'steel', bezel: '950 platinum, raised numerals', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 100, year: 1999, endYear: 2012, look: L(YM, { metal: 'steel', bezelMetal: 'platinum' }) }));
  w({ dial: 'Platinum', dialKey: 'silver', price: 9200, look: { dial: { color: '#c9ccd0' } } });

  // Sky-Dweller first generation
  set(merge(PO, { collection: 'sky-dweller', name: 'Sky-Dweller', ref: '326934', size: 42, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Ring Command, fluted 18 ct white gold', bracelet: 'Oyster', movement: 'Calibre 9001', power: 72, wr: 100, year: 2017, endYear: 2023, look: L(SKY, WR, { bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Blue', dialKey: 'blue', price: 18100, look: { dial: { color: C.blue } } });
  w({ dial: 'White', dialKey: 'white', price: 17400, look: { dial: { color: C.white, finish: 'lacquer' } } });
  set(merge(PO, { collection: 'sky-dweller', name: 'Sky-Dweller', ref: '326938', size: 42, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Ring Command, fluted', bracelet: 'Oyster', movement: 'Calibre 9001', power: 72, wr: 100, year: 2012, endYear: 2023, look: L(SKY, gold('yellow')) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 44200, look: { dial: { color: C.champagne } } });

  // Datejust / Day-Date / OP prior generations
  set(merge(PO, { collection: 'datejust', name: 'Datejust II', ref: '116334', size: 41, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Oyster', movement: 'Calibre 3136', power: 48, wr: 100, year: 2009, endYear: 2016, look: L(DJ, WR, { bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Blue', dialKey: 'blue', price: 9600, look: { dial: { color: C.blue } } });
  set(merge(PO, { collection: 'datejust', name: 'Datejust', ref: '116234', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 3135', power: 48, wr: 100, year: 2005, endYear: 2018, look: L(DJ, WR) }));
  w({ dial: 'Silver', dialKey: 'silver', price: 8400, look: { dial: { color: C.silver } } });
  w({ dial: 'Black', dialKey: 'black', price: 8600, look: { dial: { color: C.black } } });
  set(merge(PO, { collection: 'datejust', name: 'Datejust', ref: '16234', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 3135', power: 48, wr: 100, year: 1988, endYear: 2004, look: L(DJ, WR, { lume: '#efe6c8' }) }));
  w({ dial: 'Silver', dialKey: 'silver', price: 6900, look: { dial: { color: C.silver } } });
  set(merge(PO, { collection: 'datejust', name: 'Datejust Turn-O-Graph', ref: '116264', size: 36, material: 'White Rolesor', metalKey: 'rolesor-white', bezel: 'Rotatable fluted, 18 ct white gold', bracelet: 'Oyster', movement: 'Calibre 3135', power: 48, wr: 100, year: 2004, endYear: 2011, look: L(DJ, WR, { bracelet: { type: 'oyster' }, hands: { redTip: true, seconds: '#c62f37' } }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'Thunderbird', price: 7600, look: { dial: { color: C.black } } });
  set(merge(PO, { collection: 'day-date', name: 'Day-Date II', ref: '218238', size: 41, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3156', power: 48, wr: 100, year: 2008, endYear: 2015, look: L(DD, gold('yellow')) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 32400, look: { dial: { color: C.champagne } } });
  set(merge(PO, { collection: 'day-date', name: 'Day-Date', ref: '118238', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3155', power: 48, wr: 100, year: 2000, endYear: 2019, look: L(DD, gold('yellow')) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 27400, look: { dial: { color: C.champagne } } });
  set(merge(PO, { collection: 'day-date', name: 'Day-Date', ref: '118206', size: 36, material: '950 platinum', metalKey: 'platinum', bezel: 'Domed', bracelet: 'President', movement: 'Calibre 3155', power: 48, wr: 100, year: 2000, endYear: 2019, look: L(DD, gold('platinum'), { bezel: { type: 'domed' } }) }));
  w({ dial: 'Ice blue', dialKey: 'ice', price: 55600, look: { dial: { color: C.ice } } });
  set(merge(PO, { collection: 'day-date', name: 'Day-Date', ref: '18038', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 3055', power: 42, wr: 100, year: 1978, endYear: 1988, look: L(DD, gold('yellow')) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 19700, look: { dial: { color: '#d6be86' } } });
  set(merge(PO, { collection: 'oyster-perpetual', name: 'Oyster Perpetual 39', ref: '114300', size: 39, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 3132', power: 48, wr: 100, year: 2015, endYear: 2020, look: L(OP, { metal: 'steel' }) }));
  w({ dial: 'Dark rhodium', dialKey: 'grey', price: 7900, look: { dial: { color: '#4e5257' } } });
  w({ dial: 'Red grape', dialKey: 'purple', price: 8800, look: { dial: { color: '#6b2738' } } });
  set(merge(PO, { collection: 'oyster-perpetual', name: 'Oyster Perpetual 36', ref: '116000', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Domed', bracelet: 'Oyster', movement: 'Calibre 3130', power: 48, wr: 100, year: 2007, endYear: 2020, look: L(OP, { metal: 'steel' }) }));
  w({ dial: 'Blue', dialKey: 'blue', price: 6300, look: { dial: { color: C.blue } } });

  // Cellini, Pearlmaster, Oysterquartz
  var CEL = { bezel: { type: 'thin' }, markers: { type: 'stick' }, hands: { type: 'leaf' }, noTrack: true, dress: true, thin: true, bracelet: { type: 'alligator', color: '#141414' } };
  set(merge(PO, { collection: 'cellini', name: 'Cellini Moonphase', ref: '50535', size: 39, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Domed and fluted', bracelet: 'Brown alligator leather', movement: 'Calibre 3195', power: 48, wr: 50, year: 2017, endYear: 2022, look: L(CEL, gold('everose'), { smallSeconds: true, bracelet: { color: '#4a2c1b' } }) }));
  w({ dial: 'White lacquer, blue moonphase', dialKey: 'white', price: 28400, look: { dial: { color: '#f6f4ee', finish: 'lacquer' } } });
  set(merge(PO, { collection: 'cellini', name: 'Cellini Time', ref: '50509', size: 39, material: '18 ct white gold', metalKey: 'white', bezel: 'Domed and fluted', bracelet: 'Black alligator leather', movement: 'Calibre 3132', power: 48, wr: 50, year: 2014, endYear: 2022, look: L(CEL, gold('white')) }));
  w({ dial: 'Black lacquer', dialKey: 'black', price: 13200, look: { dial: { color: C.black, finish: 'lacquer' } } });
  set(merge(PO, { collection: 'cellini', name: 'Cellini Date', ref: '50519', size: 39, material: '18 ct white gold', metalKey: 'white', bezel: 'Domed and fluted', bracelet: 'Black alligator leather', movement: 'Calibre 3165', power: 48, wr: 50, year: 2017, endYear: 2022, look: L(CEL, gold('white'), { smallSeconds: true }) }));
  w({ dial: 'Blue guilloché', dialKey: 'blue', price: 15800, look: { dial: { color: '#23427f', finish: 'grain' } } });
  set(merge(PO, { collection: 'cellini', name: 'Cellini Dual Time', ref: '50525', size: 39, material: '18 ct Everose gold', metalKey: 'everose', bezel: 'Domed and fluted', bracelet: 'Brown alligator leather', movement: 'Calibre 3180', power: 48, wr: 50, year: 2015, endYear: 2022, look: L(CEL, gold('everose'), { smallSeconds: true, bracelet: { color: '#4a2c1b' } }) }));
  w({ dial: 'Brown guilloché', dialKey: 'brown', price: 17100, look: { dial: { color: '#5a3424', finish: 'grain' } } });
  set(merge(PO, { collection: 'pearlmaster', name: 'Pearlmaster', ref: '80318', size: 29, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Diamond-set', bracelet: 'Pearlmaster', movement: 'Calibre 2235', power: 48, wr: 100, year: 1992, endYear: 2015, look: L(DJ, gold('yellow'), { bezel: { type: 'gem' }, bracelet: { type: 'pearlmaster' } }) }));
  w({ dial: 'Champagne, diamond-set', dialKey: 'champagne', price: 17300, look: { dial: { color: C.champagne }, markers: { type: 'diamond' } } });
  set(merge(PO, { collection: 'oysterquartz', name: 'Oysterquartz Datejust', ref: '17000', size: 36, material: 'Oystersteel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Integrated Oyster', movement: 'Calibre 5035 (quartz)', power: null, wr: 100, year: 1977, endYear: 2001, look: L(DJ, { metal: 'steel', bezel: { type: 'domed' }, bracelet: { type: 'integrated' } }) }));
  w({ dial: 'Blue', dialKey: 'blue', price: 9700, look: { dial: { color: '#244a8f' } } });
  set(merge(PO, { collection: 'oysterquartz', name: 'Oysterquartz Day-Date', ref: '19018', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'Integrated President', movement: 'Calibre 5055 (quartz)', power: null, wr: 100, year: 1977, endYear: 2001, look: L(DD, gold('yellow'), { bracelet: { type: 'integrated' } }) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 24600, look: { dial: { color: C.champagne } } });

  /* =================================================================
   * VINTAGE
   * ================================================================= */
  var V = { status: 'vintage' };
  var VSUB = L(SUB, { vintage: true, dial: { finish: 'matte', color: '#111112' }, lume: '#e6cd96', bezel: { color: '#1b1b1f', noPip: false }, bracelet: { type: 'rivet' } });
  var GILT = { print: '#d8bd76', markers: { metal: 'yellow' }, hands: { metal: 'yellow' } };
  set(merge(V, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '6239', size: 37, material: 'Stainless steel', metalKey: 'steel', bezel: 'Steel, engraved tachymetric scale', bracelet: 'Oyster', movement: 'Valjoux 72B (manual)', power: 45, wr: 50, year: 1963, endYear: 1969, look: L(DAY, { metal: 'steel', vintage: true, guards: false, bezel: { color: 'steel' }, lume: '#e6cd96', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Exotic, white with black counters', dialKey: 'white', nickname: 'Paul Newman', price: null, tags: ['featured'], note: 'The most celebrated chronograph in collecting: art-deco counters and a contrasting outer track. Sourced on request with full provenance.', look: { dial: { color: '#efece2', finish: 'matte' }, chrono: { sub: '#121214', ring: '#121214' } } });
  set(merge(V, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '6263', size: 37, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black acrylic insert, tachymetric scale', bracelet: 'Oyster', movement: 'Valjoux 727 (manual)', power: 45, wr: 50, year: 1969, endYear: 1987, look: L(DAY, { metal: 'steel', vintage: true, bezel: { color: '#141416' }, lume: '#e6cd96', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Black, silver counters', dialKey: 'black', nickname: 'Big Red', price: 148000, look: { dial: { color: '#0e0e0f', finish: 'matte' }, chrono: { sub: '#d6d7d8', ring: '#d6d7d8' } } });
  set(merge(V, { collection: 'cosmograph-daytona', name: 'Cosmograph Daytona', ref: '6265', size: 37, material: 'Stainless steel', metalKey: 'steel', bezel: 'Steel, engraved tachymetric scale', bracelet: 'Oyster', movement: 'Valjoux 727 (manual)', power: 45, wr: 50, year: 1969, endYear: 1987, look: L(DAY, { metal: 'steel', vintage: true, bezel: { color: 'steel' }, lume: '#e6cd96', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Silver, black counters', dialKey: 'silver', price: 112000, look: { dial: { color: '#d8d8d4', finish: 'matte' }, chrono: { sub: '#121214', ring: '#121214' } } });

  set(merge(V, { collection: 'submariner', name: 'Submariner', ref: '6538', size: 38, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black, unidirectional', bracelet: 'Riveted Oyster', movement: 'Calibre 1030', power: 40, wr: 200, year: 1955, endYear: 1959, look: L(VSUB, GILT, { guards: false, date: false }) }));
  w({ dial: 'Glossy black, gilt', dialKey: 'black', nickname: 'Big Crown · James Bond', price: null, tags: ['featured'], note: 'The big-crown Submariner worn on screen in the first Bond films. Sourced on request.' });
  set(merge(V, { collection: 'submariner', name: 'Submariner', ref: '5512', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black, unidirectional', bracelet: 'Riveted Oyster', movement: 'Calibre 1560 / 1570 (chronometer)', power: 48, wr: 200, year: 1959, endYear: 1978, look: L(VSUB, { date: false }) }));
  w({ dial: 'Matte black', dialKey: 'black', price: 46500 });
  set(merge(V, { collection: 'submariner', name: 'Submariner', ref: '5513', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black, unidirectional', bracelet: 'Oyster', movement: 'Calibre 1520 / 1530', power: 42, wr: 200, year: 1962, endYear: 1989, look: L(VSUB, { date: false }) }));
  w({ dial: 'Matte black', dialKey: 'black', price: 32800, tags: ['bestseller'] });
  set(merge(V, { collection: 'submariner', name: 'Submariner Date', ref: '1680', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black, unidirectional', bracelet: 'Oyster', movement: 'Calibre 1575', power: 42, wr: 200, year: 1969, endYear: 1980, look: VSUB }));
  w({ dial: 'Matte black, red name line', dialKey: 'black', nickname: 'Red Sub', price: 38600, note: 'The first Submariner with a date, with its name printed in red on early dials.' });
  set(merge(V, { collection: 'submariner', name: 'Submariner Date', ref: '16800', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black aluminium, unidirectional', bracelet: 'Oyster', movement: 'Calibre 3035', power: 42, wr: 300, year: 1979, endYear: 1988, look: L(VSUB, { dial: { finish: 'lacquer' } }) }));
  w({ dial: 'Black', dialKey: 'black', price: 12800 });

  set(merge(V, { collection: 'sea-dweller', name: 'Sea-Dweller', ref: '1665', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black, unidirectional', bracelet: 'Oyster', movement: 'Calibre 1575', power: 42, wr: 610, year: 1967, endYear: 1983, look: L(VSUB, { cyclops: false }) }));
  w({ dial: 'Matte black, two red lines', dialKey: 'black', nickname: 'Double Red', price: 96000, tags: ['featured'] });
  w({ dial: 'Matte black', dialKey: 'black', nickname: 'Great White', price: 38900 });

  set(merge(V, { collection: 'gmt-master-ii', name: 'GMT-Master', ref: '6542', size: 38, material: 'Stainless steel', metalKey: 'steel', bezel: 'Bakelite, 24-hour', bracelet: 'Riveted Oyster', movement: 'Calibre 1036', power: 40, wr: 50, year: 1954, endYear: 1959, look: L(GMT, GILT, { metal: 'steel', vintage: true, guards: false, dial: { color: '#121212', finish: 'lacquer' }, lume: '#e6cd96', bezel: { color: '#2d4588', color2: '#b8434b' }, gmt: '#b8434b', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Glossy black, gilt', dialKey: 'black', nickname: 'Bakelite', price: null, note: 'The first GMT-Master, created for Pan Am pilots, with its rare Bakelite bezel.' });
  set(merge(V, { collection: 'gmt-master-ii', name: 'GMT-Master', ref: '1675', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Aluminium, 24-hour', bracelet: 'Oyster', movement: 'Calibre 1565 / 1575', power: 42, wr: 50, year: 1959, endYear: 1980, look: L(GMT, { metal: 'steel', vintage: true, dial: { color: '#111112', finish: 'matte' }, lume: '#e6cd96', bezel: { color: '#3c5498', color2: '#bf5560' }, gmt: '#bf5560', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Matte black', dialKey: 'black', nickname: 'Pepsi', price: 26400, tags: ['bestseller'] });
  set(merge(V, { collection: 'gmt-master-ii', name: 'GMT-Master', ref: '16750', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Aluminium, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3075', power: 42, wr: 100, year: 1981, endYear: 1988, look: L(GMT, { metal: 'steel', vintage: true, dial: { color: '#111112', finish: 'lacquer' }, lume: '#e6cd96', bezel: { color: '#2f4689', color2: '#b8434b' }, gmt: '#b8434b', bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'Pepsi', price: 16800 });
  set(merge(V, { collection: 'gmt-master-ii', name: 'GMT-Master II', ref: '16760', size: 40, material: 'Stainless steel', metalKey: 'steel', bezel: 'Black and red aluminium, 24-hour', bracelet: 'Oyster', movement: 'Calibre 3085', power: 42, wr: 100, year: 1983, endYear: 1988, look: L(GMT, { metal: 'steel', vintage: true, dial: { color: '#111112', finish: 'lacquer' }, lume: '#e6cd96', bezel: { color: '#1a1a1d', color2: '#b0303a' }, gmt: '#b0303a', bracelet: { type: 'oyster' } }) }));
  w({ dial: 'Black', dialKey: 'black', nickname: 'Fat Lady · Coke', price: 19800, note: 'The first GMT-Master II, with an independently adjustable hour hand and a thicker case.' });

  set(merge(V, { collection: 'explorer', name: 'Explorer', ref: '1016', size: 36, material: 'Stainless steel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Riveted Oyster', movement: 'Calibre 1560 / 1570', power: 42, wr: 100, year: 1963, endYear: 1989, look: L(EXP, { metal: 'steel', vintage: true, dial: { finish: 'matte', color: '#111112' }, lume: '#e6cd96', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Matte black', dialKey: 'black', price: 22300 });
  set(merge(V, { collection: 'explorer-ii', name: 'Explorer II', ref: '1655', size: 39, material: 'Stainless steel', metalKey: 'steel', bezel: 'Fixed, engraved 24-hour graduation', bracelet: 'Oyster', movement: 'Calibre 1575', power: 42, wr: 100, year: 1971, endYear: 1985, look: { metal: 'steel', vintage: true, bezel: { type: 'exp2' }, markers: { type: 'sub' }, hands: { type: 'baton' }, date: true, gmt: '#e8641b', lume: '#e6cd96', dial: { color: '#111112', finish: 'matte' }, bracelet: { type: 'oyster' } } }));
  w({ dial: 'Matte black', dialKey: 'black', nickname: 'Freccione · Steve McQueen', price: 32600, tags: ['featured'], note: 'The first Explorer II, named for its large orange arrow 24-hour hand.' });
  set(merge(V, { collection: 'milgauss', name: 'Milgauss', ref: '1019', size: 38, material: 'Stainless steel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 1580', power: 42, wr: 50, year: 1960, endYear: 1988, look: { metal: 'steel', vintage: true, bezel: { type: 'domed' }, markers: { type: 'index', lume: true }, hands: { type: 'baton', redTip: true }, lume: '#e6cd96', dial: { color: '#d4d4cf', finish: 'matte' }, bracelet: { type: 'oyster' } } }));
  w({ dial: 'Silver', dialKey: 'silver', price: 26800 });

  set(merge(V, { collection: 'day-date', name: 'Day-Date', ref: '1803', size: 36, material: '18 ct yellow gold', metalKey: 'yellow', bezel: 'Fluted', bracelet: 'President', movement: 'Calibre 1555 / 1556', power: 42, wr: 50, year: 1960, endYear: 1978, look: L(DD, gold('yellow'), { vintage: true }) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 16900, look: { dial: { color: '#d6be86' } } });
  set(merge(V, { collection: 'datejust', name: 'Datejust', ref: '1601', size: 36, material: 'Steel and white gold', metalKey: 'rolesor-white', bezel: 'Fluted, 18 ct white gold', bracelet: 'Jubilee', movement: 'Calibre 1570', power: 42, wr: 50, year: 1959, endYear: 1977, look: L(DJ, WR, { vintage: true, lume: '#e6cd96' }) }));
  w({ dial: 'Silver', dialKey: 'silver', price: 7900, look: { dial: { color: '#d8d6cf' } } });
  w({ dial: 'Blue', dialKey: 'blue', price: 8600, look: { dial: { color: '#284a87' } } });
  set(merge(V, { collection: 'datejust', name: 'Datejust Thunderbird', ref: '1625', size: 36, material: 'Steel and yellow gold', metalKey: 'rolesor-yellow', bezel: 'Rotatable fluted, 14 ct yellow gold', bracelet: 'Jubilee', movement: 'Calibre 1570', power: 42, wr: 50, year: 1959, endYear: 1977, look: L(DJ, rolesor('yellow'), { vintage: true, lume: '#e6cd96' }) }));
  w({ dial: 'Champagne', dialKey: 'champagne', price: 8700, look: { dial: { color: '#d6be86' } } });
  set(merge(V, { collection: 'air-king', name: 'Air-King', ref: '5500', size: 34, material: 'Stainless steel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Riveted Oyster', movement: 'Calibre 1520', power: 42, wr: 50, year: 1957, endYear: 1989, look: L(OP, { metal: 'steel', vintage: true, lume: '#e6cd96', bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Silver', dialKey: 'silver', price: 6300, look: { dial: { color: '#d8d6cf' } } });
  set(merge(V, { collection: 'oyster-perpetual', name: 'Oyster Perpetual “Bubbleback”', ref: '3131', size: 32, material: 'Stainless steel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Brown leather', movement: 'Calibre NA 620', power: 36, wr: 30, year: 1940, endYear: 1950, look: { metal: 'steel', vintage: true, bezel: { type: 'domed' }, markers: { type: 'arabic', metal: 'yellow' }, hands: { type: 'leaf', metal: 'yellow' }, lume: '#e6cd96', dress: true, bracelet: { type: 'leather', color: '#6b4126' }, dial: { color: '#ece3cf', finish: 'matte' }, print: '#3d2e1a' } }));
  w({ dial: 'Cream, Arabic numerals', dialKey: 'beige', price: 9600, note: 'Named for its domed caseback, the Bubbleback housed one of the first Perpetual rotors.' });
  set(merge(V, { collection: 'oyster-perpetual', name: 'Oyster Perpetual', ref: '1002', size: 34, material: 'Stainless steel', metalKey: 'steel', bezel: 'Smooth', bracelet: 'Oyster', movement: 'Calibre 1570', power: 42, wr: 50, year: 1959, endYear: 1980, look: L(OP, { metal: 'steel', vintage: true, lume: '#e6cd96' }) }));
  w({ dial: 'Silver', dialKey: 'silver', price: 5900, look: { dial: { color: '#d8d6cf' } } });
  set(merge(V, { collection: 'datejust', name: 'Turn-O-Graph', ref: '6202', size: 36, material: 'Stainless steel', metalKey: 'steel', bezel: 'Steel, rotatable 60-minute', bracelet: 'Riveted Oyster', movement: 'Calibre A296', power: 40, wr: 50, year: 1953, endYear: 1955, look: L(GILT, { metal: 'steel', vintage: true, bezel: { type: 'yacht', color: 'steel', text: '#1a1a1c' }, markers: { type: 'index', lume: true }, hands: { type: 'baton' }, lume: '#e6cd96', dial: { color: '#111112', finish: 'lacquer' }, bracelet: { type: 'rivet' } }) }));
  w({ dial: 'Glossy black, gilt', dialKey: 'black', price: 28600, note: 'The forerunner of the Submariner and GMT-Master, and the first watch with a rotatable bezel in the range.' });

  /* ---------------- derived helpers ---------------- */
  var byId = {};
  CATALOG.forEach(function (e) { byId[e.id] = e; });

  var MATERIAL_LABELS = {
    'steel': 'Oystersteel', 'rolesor-white': 'White Rolesor', 'rolesor-yellow': 'Yellow Rolesor', 'rolesor-everose': 'Everose Rolesor',
    'yellow': 'Yellow gold', 'everose': 'Everose gold', 'white': 'White gold', 'platinum': 'Platinum', 'titanium': 'RLX titanium'
  };
  var DIAL_LABELS = {
    black: 'Black', blue: 'Blue', green: 'Green', white: 'White', silver: 'Silver', grey: 'Grey / Slate', champagne: 'Champagne / Gold',
    brown: 'Brown / Chocolate', pink: 'Pink / Sundust', red: 'Red', yellow: 'Yellow', turquoise: 'Turquoise', purple: 'Purple',
    ice: 'Ice blue', beige: 'Beige / Cream', multi: 'Multicolour'
  };
  var DIAL_SWATCH = {
    black: '#111', blue: '#1d3f8f', green: '#1f6b3d', white: '#f3f2ee', silver: '#cfd1d4', grey: '#5d6269', champagne: '#cdb07a',
    brown: '#4a2a1c', pink: '#e8b3bf', red: '#d4473c', yellow: '#efc63a', turquoise: '#2ab3b3', purple: '#6b4a8a', ice: '#cfe4ee',
    beige: '#e2d2b4', multi: 'conic-gradient(#f5d547,#ef8ab5,#d83a3f,#3fae7b,#2d6fd2,#f5d547)'
  };

  global.Catalog = {
    all: CATALOG,
    byId: byId,
    collections: COLLECTIONS,
    collection: function (slug) { return COLLECTIONS.filter(function (c) { return c.slug === slug; })[0]; },
    materialLabels: MATERIAL_LABELS,
    dialLabels: DIAL_LABELS,
    dialSwatch: DIAL_SWATCH
  };
})(window);

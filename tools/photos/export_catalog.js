// Dumps the site catalog to JSON for the photo tools.
// Usage: node tools/photos/export_catalog.js > tools/photos/cache/catalog.json
const path = require('path');
global.window = global;
const js = path.join(__dirname, '..', '..', 'site', 'assets', 'js', 'catalog');
['core', 'rolex', 'audemars-piguet', 'richard-mille', 'omega', 'panerai', 'tag-heuer', 'finalize']
  .forEach((f) => require(path.join(js, f + '.js')));
const out = window.Catalog.all.map((w) => ({
  id: w.id, brand: w.brand, brandName: w.brandName, collection: w.collection, collectionName: w.collectionName,
  name: w.name, ref: w.ref, nickname: w.nickname || '', dial: w.dial, dialKey: w.dialKey,
  material: w.material, bezel: w.bezel || '', bracelet: w.bracelet || w.strap || '', size: w.sizeLabel || (w.size + ' mm'), status: w.status, year: w.year
}));
process.stdout.write(JSON.stringify(out, null, 1));

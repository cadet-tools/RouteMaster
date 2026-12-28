// Quick, offline build checks: no browser or full activity flow.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.resolve(process.argv[2] || path.join(root, 'dist'));
const names = ['RouteMaster','RouteCards','RouteWrite','RouteCheck','RouteGo','RouteMap','RouteLab'];
// RouteTools and RouteDemo: their marks are always checked, their pages only in a build that has them (ROUTE_TOOLS_DEMO=1).
const modules = ['RouteTools','RouteDemo'], all = [...names, ...modules];
const built = modules.filter(n => fs.existsSync(path.join(dist, n.toLowerCase(), 'index.html')));
const targets = { '': 'RouteMaster', 'routecards': 'RouteCards', 'routewrite': 'RouteWrite', 'routecheck': 'RouteCheck', 'test-instructor': 'RouteMaster' };
const assets = ['logo.svg','glyph.svg','maskable.svg','favicon.ico','icon-16.png','icon-32.png','icon-48.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
const src = (name, file) => fs.readFileSync(path.join(root,'apps/family/brand-assets',name.toLowerCase(),file));
const expected = name => src(name,'logo.svg').toString().trim().replace('role="img" aria-label="'+name+'"','aria-hidden="true"').replace('<svg ','<svg data-route-brand="'+name+'" ');
const version = fs.readFileSync(path.join(root,'scripts/build-test-site.mjs'),'utf8').match(/const release = '([^']+)'/)[1];
assert.equal(new Set(all.map(n => src(n,'logo.svg').toString())).size,9);
for (const name of all) {
  for (const asset of assets) assert.ok(src(name,asset).length, name + '/' + asset);
  for (const size of [16,32,48,180,192,512]) {
    const png = src(name,'icon-'+size+'.png');
    assert.equal(png.readUInt32BE(16),size); assert.equal(png.readUInt32BE(20),size);
  }
  const mask = src(name,'icon-maskable-512.png');
  assert.equal(mask.readUInt32BE(16),512); assert.equal(mask.readUInt32BE(20),512);
}
for (const name of built) targets[name.toLowerCase()] = name;
for (const [dir,name] of Object.entries(targets)) {
  const module = built.includes(name);
  const page = path.join(dist,dir);
  for (const asset of assets) assert.deepEqual(fs.readFileSync(path.join(page,'assets',asset)),src(name,asset),dir+'/'+asset);
  assert.deepEqual(fs.readFileSync(path.join(page,'assets/home-icon.svg')),src(name,'maskable.svg'));
  const manifest = JSON.parse(fs.readFileSync(path.join(page,'manifest.webmanifest')));
  assert.equal(manifest.name,name);
  assert.deepEqual(manifest.icons.map(i=>[i.sizes,i.purpose]),[['192x192','any'],['512x512','any'],['512x512','maskable']]);
  for (const icon of manifest.icons) {
    assert.ok(icon.src.endsWith('?v='+version));
    assert.ok(fs.existsSync(path.join(page,icon.src.split('?')[0])));
  }
  const html = fs.readFileSync(path.join(page,'index.html'),'utf8');
  for (const link of ['assets/logo.svg','assets/icon-180.png','manifest.webmanifest']) assert.ok(html.includes(link+'?v='+version),link);
  const sw = dir && fs.readFileSync(path.join(page,'sw.js'),'utf8');
  if (dir) for (const icon of manifest.icons) assert.ok(sw.includes(icon.src));
  // A module page takes only the footer from family.js; its own mark is in the header.
  if (module) { assert.ok(html.includes('<img src="assets/logo.svg?v='+version+'"')); continue; }
  const family = fs.readFileSync(path.join(page,dir?'js/ui/route-family.js':'family.js'),'utf8');
  for (const n of names) assert.ok(family.includes(JSON.stringify(expected(n))),n+' missing in '+dir);
  for (const n of modules) assert.equal(family.includes("['"+n+"',"), built.length > 0, n+' is in the tool list only next to its page');
}
assert.ok(!fs.existsSync(path.join(dist,'apps/family/design-archive')));
console.log('Branding OK: 9 distinct marks, ' + Object.keys(targets).length + ' generated entry points, asset sizes, manifests, versions, precache, archive isolation.');

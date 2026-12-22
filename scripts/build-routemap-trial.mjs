// RouteMap izmēģinājums vienā HTML datnē, ko atver ar dubultklikšķi, bez servera un bez RouteMaster datiem.
// node scripts/build-routemap-trial.mjs <engine.js> <izvade.html>
// Izvadē ir privātais dzinējs, tāpēc to nedrīkst ievietot šajā repozitorijā.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const [engine, out] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
if (!engine || !out) { console.error('Lietošana: node scripts/build-routemap-trial.mjs <engine.js> <izvade.html>'); process.exit(1); }
if (!path.relative(root, path.resolve(out)).startsWith('..')) { console.error('Izvadei jābūt ārpus repozitorija: tajā ir privātais dzinējs.'); process.exit(1); }
const read = f => readFileSync(path.join(root, f), 'utf8'), base64 = f => readFileSync(path.join(root, f)).toString('base64');
const script = code => '<script>' + code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--') + '</script>';
const css = read('css/main.css').replace(/url\(\.\.\/(assets\/[^)]+)\)/g, (_, f) => 'url(data:' + (f.endsWith('.png') ? 'image/png' : 'font/woff2') + ';base64,' + base64(f) + ')');
const logo = 'data:image/svg+xml;base64,' + base64('apps/family/brand-assets/routemap/logo.svg');
const html = read('apps/map/index.html')
    .replace('<script src="../../theme.js"></script>', () => script(read('theme.js')) + script("window.routeMapTrial = { layerId: 'topo50' };"))
    .replace('<link rel="stylesheet" href="../../css/main.css">', () => '<style>' + css + '</style>')
    .replace('<link rel="stylesheet" href="map.css">', () => '<style>' + read('apps/map/map.css') + '</style>')
    .replaceAll('../family/brand-assets/routemap/logo.svg', () => logo)
    .replace('Izstrādes priekšskatījums ar izdomātiem datiem. Aizverot cilni, izmaiņas pazūd.', 'Izmēģinājums. Kartes saglabājas tikai šajā pārlūkā, un ar RouteMaster tās nav saistītas.')
    .replace('<title>RouteMap priekšskatījums</title>', '<title>RouteMap izmēģinājums</title>')
    .replace(/<script src="(\w+\.js)"><\/script>/g, (_, f) => script(f === 'engine.js' ? readFileSync(engine, 'utf8') : read('apps/map/' + f)));
const left = html.replace(/<script>[\s\S]*?<\/script>/g, '').match(/(?:src|href)="(?!data:|#)[^"]+"/g);
if (left) { console.error('Palika ārējas saites:', left); process.exit(1); }
writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');

'use strict';
// RouteWrite ar interaktīvo karti vienā HTML datnē, ko atver ar dubultklikšķi: sagatavots parauga uzdevums, bez servera.
// node scripts/build-routewrite-trial.cjs <būve ar ROUTE_MAP=1 un dzinēju> <izvade.html>
// Izvadē ir privātais dzinējs, tāpēc to nedrīkst ievietot šajā repozitorijā.
const fs = require('node:fs'), path = require('node:path');
const { BASE, serve, ready, launch } = require('../tests/write-map-lib.cjs');
const [site, out] = process.argv.slice(2), root = path.join(__dirname, '..');
if (!site || !out) { console.error('Lietošana: node scripts/build-routewrite-trial.cjs <būve> <izvade.html>'); process.exit(1); }
if (!path.relative(root, path.resolve(out)).startsWith('..')) { console.error('Izvadei jābūt ārpus repozitorija: tajā ir privātais dzinējs.'); process.exit(1); }

// Uzdevumu publicē īstais RouteCards no RouteMap parauga maršruta.
async function sampleTask() {
    const browser = await launch();
    try {
        const { context } = await serve(browser, site), page = await context.newPage();
        await page.goto(BASE + 'routecards/'); await ready(page);
        const map = structuredClone(require('../docs/routemap/examples/published-instructor.json'));
        map.snapshot.source.layerId = map.snapshot.layers[0].id = 'topo50';
        return await page.evaluate(async ([published, handoff]) => {
            const card = routeMapHandoff.toCard(routeMapHandoff.check(handoff));
            routeSuite.write('map-pub:' + published.id, published);
            title = card.title; refs = card.refs; Object.assign(given, card.given); Object.assign(cfg, card.cfg, { limit: 0, strict: false });
            Object.assign(activeRecord(), { mapLink: { ...card.mapLink, publishedMapId: published.id },
                mapUse: { mode: 'digital', tools: ['compass', 'coordinateScale', 'ruler', 'protractor'], controls: { zoom: true, pan: true, grid: true, layers: true }, show: { points: true, names: true, route: false, grid: true } } });
            saveWorkspace(); await publish(true);
            return { id: publicTask.id, hash: new URL(link('task', await packObj(publicTask))).hash };
        }, [map, require('../docs/routemap/examples/handoff.json')]);
    } finally { await browser.close(); }
}
sampleTask().then(task => {
    const dir = path.join(site, 'routewrite'), read = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const type = f => ({ '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' })[path.extname(f)];
    const data = f => 'data:' + type(f) + ';base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
    const script = code => '<script>' + code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--') + '</script>';
    const css = f => '<style>' + read(f).replace(/url\(["']?([^)"']+?)["']?\)/g, (all, u) => u.startsWith('data:') || u.startsWith('#') ? all : 'url(' + data(path.join(path.dirname(f), u.split('?')[0])) + ')') + '</style>';
    // Jauna cilne sāk paraugu no jauna; pārlādēta cilne turpina iesākto.
    const start = `if (!sessionStorage.getItem('rwm-trial')) { for (const k of Object.keys(localStorage)) if ((k + localStorage.getItem(k)).includes(${JSON.stringify(task.id)})) localStorage.removeItem(k); sessionStorage.setItem('rwm-trial', '1'); }
if (!location.hash) history.replaceState(null, '', ${JSON.stringify(task.hash)});`;
    const html = read('index.html')
        .replace(/<link rel="(?:preload|manifest|apple-touch-icon)"[^>]*>/g, '')
        .replace(/<link rel="icon"[^>]*href="([^"?]+)[^"]*"[^>]*>/g, (_, f) => '<link rel="icon" href="' + data(f) + '">')
        .replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g, (_, f) => css(f))
        .replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (_, f) => script(read(f)))
        .replace(/<script>/, () => script(start) + script(read('js/vendor/map-engine.js')) + '<script>');
    fs.writeFileSync(out, html);
    console.log(out, Math.round(html.length / 1024) + ' KB');
}).catch(error => { console.error(error); process.exit(1); });

'use strict';
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs');

// Layout of the instructor and participant screens at browser zoom 67–200 % on three laptop screens, on tablets and on phones
// (upright and on their side). Browser zoom only changes the window size in CSS pixels, so each zoom is a window size here.
// Run: node tests/layout-zoom.cjs <site>   (ordinary build, or ROUTE_MAP=1). RouteMap has its own tests; with ROUTE_MAP=1 only the pages of a card's published map are checked here.
const sizes = {};
for (const [w, h] of [[1366, 650], [1536, 730], [1920, 950]]) for (const zoom of [67, 80, 90, 100, 125, 150, 200]) sizes[`${w} px ${zoom} %`] = [Math.round(w * 100 / zoom), Math.round(h * 100 / zoom)];
for (const [w, h] of [[360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [820, 1180]]) { sizes[`${w}×${h}`] = [w, h]; sizes[`${h}×${w}`] = [h, w]; }

const measure = () => {
    const out = [], seen = el => el.getClientRects().length && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.')) + ' «' + (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '»';
    const skip = 'dialog:not([open]), [hidden], svg, .sr-only, .visually-hidden, .leaflet-container, .route-toast';
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page ${document.documentElement.scrollWidth} > ${innerWidth}`);
    const main = document.querySelector('#main');
    if (main && getComputedStyle(main).overflowX !== 'visible' && main.scrollWidth > main.clientWidth + 2) out.push(`#main ${main.scrollWidth} > ${main.clientWidth}`);
    for (const el of document.querySelectorAll('button, a.button, .btn, .gtag, .chip, th, td, .card, summary, .map-title')) {
        if (!seen(el) || el.closest(skip)) continue;
        const box = el.getBoundingClientRect(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        if (box.width < 3) continue;
        if (el.matches('button:not(.sty), a.button') && box.height > 110 && el.innerText.trim().length < 40) out.push(`tall ${Math.round(box.height)} px ${name(el)}`);
        if (getComputedStyle(el).overflowX !== 'visible') continue;
        // Text painted outside its own button, cell or card, unless something in between scrolls or clips it.
        for (let node; (node = walk.nextNode());) {
            if (!node.textContent.trim() || !seen(node.parentElement) || node.parentElement.closest(skip + ', option')) continue;
            let own = true;
            for (let p = node.parentElement; p && p !== el; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflowX !== 'visible' && cs.display !== 'inline' || cs.position === 'absolute') own = false; }
            if (!own) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            if ([...range.getClientRects()].some(r => r.width > 1 && (r.right > box.right + 2 || r.left < box.left - 2))) { out.push('text outside ' + name(el)); break; }
        }
    }
    // Text broken into single letters or syllables.
    for (const el of document.querySelectorAll('strong, b, small, span, p, td, th, h1, h2, h3, button, a')) {
        if (!seen(el) || el.closest(skip)) continue;
        for (const node of el.childNodes) {
            const text = node.nodeType === 3 ? node.textContent.trim() : ''; if (text.length < 4) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            const lines = new Set([...range.getClientRects()].map(r => Math.round(r.top))).size;
            if (lines >= 3 && lines > text.split(/\s+/).length + 1) out.push(`broken into ${lines} lines ${name(el)}`);
        }
    }
    // Control point circles stay round.
    for (const el of document.querySelectorAll('.course .kp:not(.start)')) if (seen(el)) { const r = el.getBoundingClientRect(); if (Math.abs(r.width - r.height) > 2) { out.push('flattened circle ' + name(el)); break; } }
    // The incident heading once showed its own HTML.
    if (/<\/?(span|b|div)\b/.test(main?.innerText || '')) out.push('HTML shown as text');
    return [...new Set(out)];
};

module.exports = async ({ browser, site }) => {
    const long = 'Topogrāfijas un orientēšanās apvidū noslēguma pārbaude Grīziņkalna parkā', errors = [];
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const ready = (p = page) => p.waitForFunction(async () => { if (typeof appReady !== 'undefined') await appReady; return !!document.querySelector('#main')?.children.length; });
    await page.goto(site + 'routecards/'); await ready();
    const answers = await page.evaluate(async name => { await createTask(false, true); title = name; refs = sampleRefs(8).slice(0, 6); saveWorkspace();
        return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); }, long);
    const given = await page.evaluate(() => Object.keys(given).filter(k => given[k]));
    let work;
    const task = await grade({ browser, page, site, errors, ready }, long, 'Jaunsargu 101. nodaļa, vecākā grupa', answers, given, {
        working: async learner => { work = { url: learner.url(), state: await learner.context().storageState({ indexedDB: true }) }; }
    });
    // The card gets a published map, so that the map links and the version pages are drawn too.
    await page.goto(site + 'routecards/'); await ready();
    const map = await page.evaluate(map => {
        if (typeof ROUTE_MAP === 'undefined') return '';
        const mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id };
        routeSuite.write('map-pub:' + map.id, map); captureActive();
        for (const task of Object.values(workspace.tasks)) task.mapLink = mapLink;
        saveWorkspace(); return map.id;
    }, require('../docs/routemap/examples/published-instructor.json'));
    const card = await page.evaluate(() => Object.keys(workspace.tasks).find(id => workspace.tasks[id].cardTemplate));
    const state = await teacher.storageState({ indexedDB: true });
    await teacher.close();

    const q = `activity=${task.context.activity}&group=${task.context.group}&task=${task.id}`, draw = name => `page = '${name}'; render()`;
    const screens = [
        ...['overview', 'activities', 'activities/' + task.context.activity, 'assignments', 'inbox', 'results', 'incidents', 'simulations', 'groups', 'people', 'data', 'settings', 'about', 'tools'].map(h => [site + '#' + h]),
        ...['home', 'qr', 'tasks', 'editor', 'settings', 'move', 'data', 'prefs', 'about'].map(p => [`${site}routecards/?${q}&view=qr`, draw(p)]),
        // Giving the card to a group, and the links to its map.
        [`${site}routecards/?view=qr`, `activate('${card}').then(() => { page = 'qr'; render(); })`],
        [`${site}#activities/${task.context.activity}/${task.context.group}`, "document.querySelectorAll('.map-links').forEach(d => { d.open = true; })"],
        ...(map ? ['', '/participant'].map(p => [`${site}routemap/#version/${map}${p}`]) : []),
        ...['home', 'transfer', 'review', 'prefs'].map(p => [`${site}routecheck/?${q}&view=review`, (p === 'review' ? 'active = 0; ' : '') + draw(p)]),
        [site + 'routewrite/', '', null], [task.link, '', null], [work.url, '', work.state], [work.url, "fillMode = 'table'; render()", work.state]
    ];
    const found = [], queue = screens.slice();
    await Promise.all([1, 2, 3, 4].map(async () => {
        for (let next; (next = queue.shift());) {
            const [url, script, storageState = state] = next;
            const context = await browser.newContext({ viewport: { width: 1366, height: 650 }, ...(storageState && { storageState }) });
            try {
                const p = await context.newPage();
                p.on('pageerror', e => errors.push(e.message));
                await p.goto(url); await ready(p);
                await p.waitForTimeout(300);
                await p.evaluate(() => { document.querySelector('#startup')?.remove(); document.body.classList.remove('starting'); });
                if (script) await p.evaluate(script);
                for (const [size, [width, height]] of Object.entries(sizes)) {
                    await p.setViewportSize({ width, height });
                    await p.waitForTimeout(120);
                    for (const what of await p.evaluate(measure)) found.push(`${url.slice(site.length).replace(/[?#](activity|task)=.*/, '')} ${script || ''} @ ${size}: ${what}`);
                }
            } finally { await context.close(); }
        }
    }));
    assert.deepEqual(found, [], 'layout:\n' + found.join('\n'));
    assert.deepEqual(errors, []);
    console.log(`layout-zoom: OK (${screens.length} screens × ${Object.keys(sizes).length} window sizes)`);
};

if (require.main === module) run(module.exports);

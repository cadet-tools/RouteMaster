const assert = require('node:assert/strict');

// V5.9.4 visual quality regression (synthetic data, long realistic names): not only sideways scroll, but also
// squeezed text (words broken per letter), overlapping controls and too small touch targets on phones.
const LONG = 'Topogrāfijas un orientēšanās apvidū noslēguma pārbaude ar ļoti garu nosaukumu Grīziņkalna parkā';
const check = () => {
    const W = innerWidth, out = [];
    const vis = el => el.getClientRects().length && el.checkVisibility?.({checkOpacity: true, checkVisibilityCSS: true});
    const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' «' + (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '»';
    const fixed = el => { for (let e = el; e; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
    if (document.documentElement.scrollWidth > W + 1) out.push(['sideways', 'page ' + document.documentElement.scrollWidth + '>' + W]);
    for (const el of document.querySelectorAll('body *')) {
        if (!vis(el) || el.closest('dialog:not([open]), [hidden], svg, .sc-ov:not(.on), .sr-only, .visually-hidden') || (el.getBoundingClientRect().width <= 2 && el.getBoundingClientRect().height <= 2)) continue;
        for (const node of el.childNodes) {
            if (node.nodeType !== 3) continue;
            const text = node.textContent.trim(); if (text.length < 4) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            const tops = new Set([...range.getClientRects()].map(r => Math.round(r.top)));
            const words = text.split(/\s+/).length, box = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize);
            // Words broken per letter, or a text box collapsed to (almost) nothing.
            if ((tops.size >= 3 && tops.size > words + 1) || (box.height > fs && box.width < Math.min(fs * 1.5, text.length * fs * 0.3))) out.push(['squeezed', name(el) + ' ' + Math.round(el.getBoundingClientRect().width) + 'px ' + tops.size + ' rindas']);
        }
        const cs = getComputedStyle(el);
        if (cs.overflow.includes('hidden') && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 3 && el.children.length === 0 && el.textContent.trim() && !el.matches('input,select,textarea')) out.push(['clipped', name(el)]);
    }
    const controls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')].filter(el => vis(el) && !el.closest('dialog:not([open]), [hidden]'));
    if (W < 700) for (const el of controls) {
        if (el.matches('input[type=checkbox], input[type=radio], input[type=range]') || el.closest('p, li, .hint, .muted, small, footer, .foot, .route-foot')) continue;
        const r = el.getBoundingClientRect();
        if (r.height < 30 || r.width < 30) out.push(['tiny', name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)]);
    }
    // Visible part only: clip by every scrolling/clipping ancestor and the viewport.
    const visible = el => {
        let r = el.getBoundingClientRect(), x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
        for (let e = el.parentElement; e; e = e.parentElement) {
            const cs = getComputedStyle(e);
            if (cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const c = e.getBoundingClientRect(); x1 = Math.max(x1, c.left); y1 = Math.max(y1, c.top); x2 = Math.min(x2, c.right); y2 = Math.min(y2, c.bottom); }
        }
        x1 = Math.max(x1, 0); y1 = Math.max(y1, 0); x2 = Math.min(x2, innerWidth); y2 = Math.min(y2, innerHeight);
        return {left: x1, top: y1, right: x2, bottom: y2, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1)};
    };
    const boxes = controls.map(el => [el, visible(el), fixed(el)]).filter(([, r]) => r.width > 2 && r.height > 2);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const [a, ra, fa] = boxes[i], [b, rb, fb] = boxes[j];
        if (fa !== fb || a.contains(b) || b.contains(a) || a.closest('label') === b.closest('label') && a.closest('label')) continue;
        const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (w > 4 && h > 4 && w * h > 0.2 * Math.min(ra.width * ra.height, rb.width * rb.height)) out.push(['overlap', name(a) + ' × ' + name(b)]);
    }
    return out;
};

module.exports = async ({browser, site}) => {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}, hasTouch: true});
    context.setDefaultTimeout(15000);
    const errors = [];
    try {
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill(LONG);
        await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        const activity = page.url().split('#activities/')[1];
        await page.locator('#assign [name=newGroup]').fill('Jaunsargu nodaļa ' + LONG.slice(0, 40));
        await page.locator('#assign button[type=submit]').click();
        await Promise.all([page.waitForURL(/routecards\//), page.locator('#give-card a.button').click()]);
        await page.waitForFunction(() => typeof page === 'string' && page === 'editor');
        await page.evaluate(long => { title = long; refs = sampleRefs(coordinateDigits(cfg.coordDigits)); saveWorkspace(); }, LONG);
        await page.locator('[data-a=showQr]').first().click();
        await page.waitForFunction(() => !!publicTask && !!assignmentLink);
        await page.waitForFunction(() => routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        const pages = ['#overview', '#activities', '#activities/' + activity, '#assignments', '#results', '#groups', '#data',
            'routecards/?view=tasks', 'routecards/?view=editor', 'routecards/?view=qr', 'routecheck/?view=review', 'routewrite/'];
        const found = [];
        for (const width of [320, 390, 1440]) {
            await page.setViewportSize({width, height: width < 700 ? 844 : 900});
            for (const url of pages) {
                await page.goto(site + url);
                // Wait until the loading screen is gone and the page has rendered (never measure the splash).
                await page.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !!document.querySelector('#main')?.children.length, null, {timeout: 25000});
                // …and until the page stops changing (tools add selection boxes and notices after rendering).
                await page.evaluate(() => new Promise(done => { let t; const end = () => { mo.disconnect(); done(); }; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(end, 400); }); mo.observe(document.body, {subtree: true, childList: true, attributes: true}); t = setTimeout(end, 400); setTimeout(end, 5000); }));
                for (const [kind, what] of await page.evaluate(check)) found.push(`${kind} ${url} @${width}: ${what}`);
            }
        }
        assert.deepEqual(found, [], 'visual quality:\n' + found.join('\n'));
        assert.deepEqual(errors, []);
        console.log('Passed: visual quality with long names at 320/390/1440 px — no squeezed text, overlapping controls, tiny touch targets or sideways scroll.');
    } finally { await context.close(); }
};

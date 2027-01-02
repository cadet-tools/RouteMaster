'use strict';
// A browser that is killed right after the server was told «received»: localStorage loses its last writes, IndexedDB does not.
// before(page) — remember localStorage as the disk still has it; after(page, site) — put it back, as after a start.
const blank = async (page, site) => { await page.route('**/crash-blank', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' })); await page.goto(new URL('crash-blank', site).href); };
module.exports = {
    blank,
    before: page => page.evaluate(() => JSON.stringify(Object.entries(localStorage))),
    async after(page, site, kept) { await blank(page, site); await page.evaluate(all => { localStorage.clear(); for (const [k, v] of JSON.parse(all)) localStorage.setItem(k, v); }, kept); }
};

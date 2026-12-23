'use strict';
// The whole remote path (tests/remote-submit.cjs with the real Code.gs in memory) for a card with renamed, removed, added and partly given columns.
// node tests/card-columns-remote.cjs [site]   Synthetic data only.
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');
module.exports = ({ browser, site }) => require('./remote-submit.cjs')({ browser, site, async card(page) {
    const refused = await page.evaluate(async () => {
        commitColumns([{ id: 'from' }, { id: 'to' }, { id: 'angle', label: 'Azimuts' }, { id: 'distance' }, { id: 'cstep', label: 'Solu skaits', type: 'number', tol: 5 }, { id: 'cwhen', label: 'Laiks', type: 'time', tol: 3 }, { id: 'legend' }]);
        refs.forEach((r, i) => { r.cstep = String(100 + i); r.cwhen = '10:0' + i; r.legend = i === 1 ? 'Purva mala' : ''; });
        given.legend = true; saveWorkspace();
        // The deployed V10 would refuse such a card: the leader hears it before anyone gets a link.
        const version = routeShortcode.version;
        routeShortcode.version = async () => 10;
        try { await publish(true); return publicTask ? 'published' : notice; } catch (e) { return e.message; } finally { routeShortcode.version = version; }
    });
    assert.match(refused, /V11/);
    assert.equal(await page.evaluate(() => publicTask), null);
} });
if (require.main === module) run(module.exports);

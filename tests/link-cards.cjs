const assert = require('node:assert/strict');

// Cards restored directly into RouteCards (not via the migration) have submissions but no Master link.
// Synthetic data only: one published card and one card whose publication was later withdrawn.
module.exports = async ({browser,site,record,work}) => {
    const context = await browser.newContext();
    context.setDefaultTimeout(15000);
    const errors = [];
    try {
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const published = structuredClone(record);
        published.subs = [work];
        published.group = 'Testa grupa A';
        delete published.routeContext; delete published.routeReviewRevision;
        const withdrawn = {...structuredClone(published), id:'withdrawn-card-1', title:'Atsaukta kartīte', published:null, group:'Testa grupa B',
            subs:[{...structuredClone(work), id:'withdrawn-work-1'}]};
        await page.goto(site+'routecards/?view=data');
        await page.locator('#legacy-file').waitFor();
        // Simulate a plain RouteCards file restore: records land in the Cards workspace without routeContext.
        await page.evaluate(([a,b]) => {
            const key = 'routemaster:routecards:v1:v4:workspace', ws = JSON.parse(localStorage.getItem(key));
            ws.tasks[a.id] = a; ws.tasks[b.id] = b;
            localStorage.setItem(key, JSON.stringify(ws));
        }, [published, withdrawn]);
        await page.goto(site+'#results');
        await page.locator('#main .notice.warn').getByText(/2 kartītes ar 2 darbiem/).waitFor();
        await page.locator('#main .notice.warn a').click();
        await page.locator('#link-cards-run').waitFor();
        let question = '';
        page.once('dialog', d => { question = d.message(); d.accept(); });
        await page.locator('#link-cards-run').click();
        await page.waitForURL(/#results$/);
        assert.match(question,/sasaistīt 2 esošās kartītes ar 2 iesniegumiem/);
        await page.locator('#main h1').getByText('Rezultāti').waitFor();
        assert.equal(await page.locator('#main .notice.warn').count(),0);
        assert.match(await page.locator('.res-summary').textContent(),/2 darbi/);
        assert.equal(await page.locator('tr.res-row').count(), 2);
        // Results table (V5.9.5): search finds a part of a name without diacritics; legs open in place.
        await page.locator('[data-res-view=table]').click();
        // Stage B: select all shown, approve the selection, download CSV.
        await page.locator('[data-res-pick-all]').check();
        await page.locator('.res-pickbar').getByText('Atzīmēti: 2').waitFor();
        await page.locator('#res-approve-picked').click();
        await page.locator('tr.res-row .chip.ok').nth(1).waitFor();
        const download = page.waitForEvent('download');
        await page.locator('#res-csv-picked').click();
        const csv = require('node:fs').readFileSync(await (await download).path(), 'utf8');
        assert.match(csv, /^\ufeffVārds;Grupa;Skola;Aktivitāte;Uzdevums;Punkti;Maksimums;%;Līmenis;Laiks;Iesniegts;Pārkāpumi;Statuss/);
        assert.equal(csv.trim().split(/\r\n/).length, 3);
        await page.locator('#res-pick-clear').click();
        const firstName = (await page.locator('tr.res-row a.row-link').first().textContent()).trim();
        await page.locator('[data-res=q]').fill(firstName.slice(1, 4).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
        assert.ok(await page.locator('tr.res-row').count() >= 1);
        await page.locator('[data-res=q]').fill('');
        await page.locator('[data-res-view=tasks]').click();
        assert.equal(await page.locator('.res-task').count(), 2);
        await page.locator('[data-res-view=table]').click();
        const info = await page.evaluate(() => {
            const m = routeSuite.read('master'), act = m.activities.at(-1);
            const rows = act.groups.flatMap(g => routeSuite.assignments({activity:act.id,group:g}).map(a => ({a, d:routeSuite.read('results:'+act.id+':'+g+':'+a.task)})));
            return {groups:act.groups.map(g => m.groups.find(x => x.id === g).name).sort(), pct:rows.map(r => r.d.results[0].percent),
                inactive:rows.filter(r => r.a.inactive).length, learner:rows.filter(r => r.a.learner).length};
        });
        assert.deepEqual(info,{groups:['Testa grupa A','Testa grupa B'],pct:[100,100],inactive:1,learner:1});
        // Every result row opens that participant's work in the RouteCheck detailed review; phone tables stay on screen.
        await page.goto(site+'#people');
        const link = page.locator('#main table.results td a.row-link').first();
        const who = (await link.textContent()).trim();
        await link.click();
        await page.waitForURL(/routecheck\/.*view=review.*work=/);
        await page.locator('#subDetail').getByText(who).first().waitFor();
        // RouteCheck overview: recent results open the work in the review.
        const receive = await page.evaluate(() => {
            const act = routeSuite.read('master').activities.at(-1);
            for (const group of act.groups) for (const a of routeSuite.assignments({activity:act.id,group})) if (a.learner)
                return 'routecheck/?' + new URLSearchParams({activity:act.id,group,task:a.task}).toString();
        });
        await page.goto(site + receive);
        await page.locator('[data-a="page"][data-v="home"]').first().click();
        await page.locator('#main a.session-link').first().click();
        await page.waitForURL(/view=review.*work=|work=.*view=review/);
        await page.locator('#subDetail').waitFor();
        // Previous/next after scrolling to the bottom shows the next work from its top.
        await page.locator('#main').evaluate(m => { m.scrollTop = m.scrollHeight; });
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        const next = page.locator('#subDetail .rs-detail-actions [data-a="pick"]').last();
        if (await next.isEnabled()) {
            await next.click();
            await page.waitForTimeout(300);
            const top = await page.evaluate(() => document.getElementById('subDetail').getBoundingClientRect().top);
            assert(top >= 0 && top < 200, 'detail top ' + top);
        }
        await page.setViewportSize({width:390,height:844});
        await page.goto(site+'#people');
        await page.locator('#main table.results').waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        await page.setViewportSize({width:1280,height:800});
        // Running again links nothing twice.
        await page.goto(site+'routecards/?view=data');
        await page.locator('#legacy-file').waitFor();
        assert.equal(await page.locator('#link-cards-run').count(),0);
        assert.deepEqual(errors,[]);
        console.log('Passed: cards restored into RouteCards linked to Master with groups, published and withdrawn cards, 100% results shown in Results, no duplicate link.');
    } finally { await context.close(); }
};

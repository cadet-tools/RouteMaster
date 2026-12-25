'use strict';
// Card columns (docs/CARD-COLUMNS.md): statuses per column and per row, the column editor, templates and versions in RouteCards,
// then the issued task in RouteWrite, the grade in RouteCheck and the result in RouteMaster.
// node tests/card-columns.cjs <build> [folder for screenshots]   Synthetic data only.
const assert = require('node:assert/strict');
const path = require('node:path');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');

const sent = async page => {
    await page.locator('[data-a=preview]:visible').first().click();
    await page.locator('[data-a=submit]:visible').first().click();
    await page.waitForFunction(() => submitAsk || !!packetLink);
    if (await page.evaluate(() => submitAsk)) await page.locator('.slide-knob').press('End');
    await page.waitForFunction(() => !!packetLink);
    return page.evaluate(() => packetLink);
};
// No status chip may reach out of its own heading or cover another one.
const chipsApart = page => page.evaluate(() => {
    const heads = [...document.querySelectorAll('table.editor thead th')].filter(th => th.checkVisibility()), bad = [];
    const boxes = heads.map(th => [th, th.querySelector('.gtag'), th.querySelector('.eh-l')]).filter(([, chip]) => chip);
    for (const [th, chip, text] of boxes) {
        const a = th.getBoundingClientRect(), b = chip.getBoundingClientRect(), t = text.getBoundingClientRect(), label = chip.querySelector('.gtx');
        if (b.left < a.left - 1 || b.right > a.right + 1 || b.bottom > a.bottom + 1) bad.push('out: ' + th.innerText);
        if (b.left < t.right - 1 && t.left < b.right - 1 && b.top < t.bottom - 1 && t.top < b.bottom - 1) bad.push('covers the name: ' + th.innerText);
        if (label.scrollWidth > label.clientWidth + 1) bad.push('cut: ' + th.innerText);
    }
    return bad;
});

async function main(dir, shots) {
    const browser = await launch(), errors = [];
    const shot = async (page, name, target) => { if (shots) await (target ? page.locator(target).first() : page).screenshot({ path: path.join(shots, name + '.png') }); };
    try {
        // 0. The fault of the trial: a task issued before this change says that the legend is given, but holds no legend.
        // The column must be there and accept entries, on a phone and on a computer.
        const old = await publishTask(browser, dir, { patch: { given: { from: false, to: false, angle: false, distance: false, legend: true, notes: false, mark: false } } });
        for (const options of [{ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }, { viewport: { width: 1280, height: 900 } }]) {
            const { context: ctx } = await serve(browser, dir, options), learner = await ctx.newPage();
            learner.on('pageerror', e => errors.push('old task: ' + e.stack));
            await learner.goto(old.link); await ready(learner); await finishTutorial(learner); await fillPerson(learner);
            await learner.evaluate(() => { fillMode = 'card'; render(); });
            assert.deepEqual(await learner.locator('[id^="c-legend-"]').evaluateAll(all => all.map(e => e.readOnly)), Array(5).fill(false), 'the legend can be filled in');
            assert.equal(await learner.evaluate(() => 'cols' in publicTask), false);
            await ctx.close();
        }

        const { context } = await serve(browser, dir, { viewport: { width: 1280, height: 900 } });
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.stack));
        await page.goto(BASE + 'routecards/'); await ready(page);
        await page.evaluate(async () => { await createTask(false, true); title = 'Kolonnu tests'; refs = sampleRefs(8).slice(0, 3).map(r => ({ ...r, legend: '', notes: '', mark: '' })); page = 'editor'; saveWorkspace(); showAnswers = true; render(); });
        const chip = k => page.locator(`table.editor [data-col-mode="${k}"]`), menu = page.locator('.col-menu');
        const mode = k => page.evaluate(k => columnMode(k), k), names = () => page.evaluate(() => fields.map(([, l]) => l));
        const pick = async (k, to) => { await chip(k).click(); await menu.locator(`[data-col-set="${to}"]`).click(); };

        // 1. «Given» is refused while the column is empty, with the reason; nothing changes.
        await pick('legend', 'given');
        assert.match(await menu.locator('.col-menu-error').innerText(), /Leģenda.*nav nevienas vērtības/);
        await shot(page, 'menu-refused');
        assert.equal(await mode('legend'), 'grade');
        await page.keyboard.press('Escape');
        assert.equal(await menu.count(), 0);
        // Every change of status works, by mouse and by keyboard.
        await page.locator('input[data-ref="1"][data-k="legend"]').fill('Purva mala');
        for (const to of ['given', 'off', 'given', 'grade', 'off', 'grade', 'given']) { await pick('legend', to); assert.equal(await mode('legend'), to); }
        await chip('notes').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
        assert.equal(await mode('notes'), 'off');
        // The value is removed again: the chip warns and publishing explains the reason.
        await page.locator('input[data-ref="1"][data-k="legend"]').fill('');
        await page.locator('input[data-ref="1"][data-k="legend"]').blur();
        assert.ok(await chip('legend').evaluate(e => e.classList.contains('bad')));
        assert.match(await page.evaluate(() => { try { validateColumns(); return ''; } catch (e) { return e.message; } }), /Leģenda.*dots.*nav nevienas vērtības/);
        await page.locator('input[data-ref="1"][data-k="legend"]').fill('Purva mala');

        // 2. The column editor: rename, remove, restore, add, order, kind, tolerance.
        await page.locator('#columnPanel > summary').click();
        const row = k => page.locator(`[data-col-row="${k}"]`), act = (k, a) => row(k).locator(`[data-col-act="${a}"]`).click();
        const label = async (k, text) => { await row(k).locator('[data-col-label]').fill(text); await row(k).locator('[data-col-label]').blur(); await page.waitForFunction(([k, t]) => fields.find(([id]) => id === k)?.[1] === t && document.querySelector(`[data-col-label="${k}"]`)?.value === t, [k, text]); await page.waitForTimeout(200); };
        const before = await page.evaluate(() => JSON.stringify([refs, given, cfg.points]));
        await label('angle', 'Azimuts kartē');
        assert.equal(await page.evaluate(() => JSON.stringify([refs, given, cfg.points])), before, 'renaming changes only the name');
        await act('mark', 'remove');
        assert.ok(!(await names()).includes('Marķējums punktā'));
        const own = {};
        for (const [name, type] of [['Solu skaits', 'number'], ['Ierašanās laiks', 'time'], ['Tilta koordinātes', 'coord'], ['Stāvuma leņķis', 'angle'], ['Upes platums', 'distance'], ['Apraksts', 'text']]) {
            await page.locator('[data-col-act="add"]').click();
            const k = own[type] = await page.evaluate(() => fields.at(-1)[0]);
            await label(k, name);
            await page.evaluate(([k, type]) => { const e = document.querySelector(`[data-col-type="${k}"]`); e.value = type; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, type]);
            await page.waitForFunction(([k, type]) => columnKind(k) === type, [k, type]);
            await page.waitForTimeout(50);
        }
        for (const [type, tol] of [['number', '3'], ['time', '5'], ['coord', '2'], ['angle', '4'], ['distance', '10']]) {
            await row(own[type]).locator('[data-col-tol]').fill(tol); await row(own[type]).locator('[data-col-tol]').blur();
            await page.waitForFunction(([k, tol]) => columnDef(k)?.tol === +tol, [own[type], tol]); await page.waitForTimeout(200);
        }
        // A second column of the same name is refused.
        await row(own.text).locator('[data-col-label]').fill('Solu skaits'); await row(own.text).locator('[data-col-label]').blur(); await page.waitForTimeout(250);
        assert.equal((await names()).filter(n => n === 'Solu skaits').length, 1);
        await act(own.number, 'up');
        const order = await page.evaluate(() => fields.map(([k]) => k));
        assert.ok(order.indexOf(own.number) === order.indexOf('notes') - 1, order.join());
        // Correct answers of the added columns; one of them has given values in two rows only.
        const right = { number: ['120', '-', '90'], time: ['10:15', '10:40', '11:05'], coord: ['02318901', '02428913', '02508926'], angle: ['5', '358', '12'], distance: ['20', '25', '30'], text: ['tilts', '', 'grava'] };
        right.number[1] = '';
        for (const [type, values] of Object.entries(right)) for (const [i, v] of values.entries()) if (v) await page.locator(`input[data-ref="${i}"][data-k="${own[type]}"]`).fill(v);
        await pick(own.text, 'given');
        await page.evaluate(() => { cfg.nearCredit = 100; saveWorkspace(); render(); });
        await shot(page, 'panel', '#columnPanel'); await shot(page, 'table', '.editor-scroll');
        assert.deepEqual(await chipsApart(page), []);

        // 3. A template keeps the columns, statuses and tolerances, not the answers.
        await page.locator('#colTemplateName').fill('Mana veidne'); await page.locator('[data-col-save] button').click();
        await page.waitForFunction(() => cardTemplates().length === 1);
        assert.ok(!/Purva mala|02318901/.test(await page.evaluate(() => localStorage.getItem('route-suite:v1:card-templates'))));
        const columns = await page.evaluate(() => JSON.stringify(cfg.columns)), cardId = await page.evaluate(() => workspace.activeId);
        await page.locator('.col-template-list [data-col-act="create"]').click();
        await page.waitForFunction(id => workspace.activeId !== id, cardId);
        assert.equal(await page.evaluate(() => JSON.stringify(cfg.columns)), columns);
        assert.match(await page.evaluate(() => notice), /dots.*Leģenda|Leģenda/);
        await page.evaluate(() => { title = 'No veidnes'; saveWorkspace(); });
        await page.locator('[data-col-act="standard"]').click();
        await page.waitForFunction(() => !cfg.columns && fields.length === 7);
        await page.evaluate(async id => { await activate(id); page = 'editor'; render(); }, cardId);
        assert.equal(await page.evaluate(() => JSON.stringify(cfg.columns)), columns, 'the first card is unchanged');

        // 4. Issue the card to a group in RouteMaster.
        const cardTitle = 'Kolonnu tests';
        await page.goto(BASE + '#activities');
        await page.locator('#activity [name=name]').fill('Kolonnu aktivitāte'); await page.locator('#activity button[type=submit]').click(); await page.waitForURL(/#activities\//);
        await page.locator('#assign [name=newGroup]').fill('A grupa'); await page.locator('#assign button[type=submit]').click();
        await page.locator('#give-card select').selectOption(await page.locator('#give-card select option', { hasText: cardTitle }).getAttribute('value'));
        await page.locator('#give-card button[type=submit]').click(); await page.locator('.chosen-card').waitFor();
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await ready(page);
        // Before publishing the status can still change in the session, the structure cannot.
        await page.evaluate(() => { page = 'editor'; columnPanelOpen = true; render(); });
        assert.ok(await page.locator('[data-col-act="add"]').isDisabled());
        await pick(own.time, 'off'); assert.equal(await mode(own.time), 'off'); await pick(own.time, 'grade');
        assert.match(await page.evaluate(async () => { given.notes = true; try { await publish(true); } catch (e) { return e.message; } finally { given.notes = false; } return publicTask ? 'published' : notice; }), /Piezīmes.*nav nevienas vērtības/);
        const task = await page.evaluate(async () => { await publish(true); return { link: assignmentLink, public: structuredClone(publicTask), id: activeRecord().id, context: toolContext }; });
        const text = JSON.stringify(task.public);
        assert.ok(!/"tol"|10:15|02428913/.test(text), 'no tolerance and no answer in the task');
        assert.ok(text.includes('grava') && text.includes('Purva mala'));
        // Published: locked with an explanation, and a new version leaves it as it was.
        await page.evaluate(() => { page = 'editor'; columnPanelOpen = true; render(); });
        assert.ok(await chip('legend').isDisabled());
        assert.match(await page.evaluate(k => setColumnMode(k, 'grade'), 'legend'), /publicēts/);
        await shot(page, 'published', '#columnPanel');
        await page.locator('[data-col-act="version"]').click();
        await page.waitForFunction(id => activeRecord().id !== id, task.id);
        const version = await page.evaluate(id => ({ title, task: publicTask, old: JSON.stringify(workspace.tasks[id].published ?? workspace.tasks[id].publicTask), template: activeRecord().cardTemplate, columns: JSON.stringify(cfg.columns), refs: refs.length }), task.id);
        assert.match(version.title, / · v2$/); assert.deepEqual([version.task, version.template, version.columns, version.refs], [null, true, columns, 3]);
        await pick('legend', 'grade'); assert.equal(await mode('legend'), 'grade');
        assert.equal(await page.evaluate(id => JSON.stringify(workspace.tasks[id].published ?? workspace.tasks[id].publicTask), task.id), version.old);

        // 5. RouteWrite, first on a phone, then the same answers on a computer.
        const submit = {};
        for (const [where, options] of Object.entries({ phone: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1280, height: 900 } } })) {
            const { context: ctx } = await serve(browser, dir, options), learner = await ctx.newPage();
            learner.on('pageerror', e => errors.push(where + ': ' + e.stack));
            await learner.goto(task.link); await ready(learner); await finishTutorial(learner);
            await learner.evaluate(n => { name = n; studentGroup = 'A grupa'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); }, where === 'phone' ? 'Anna Testa' : 'Jānis Testa');
            // The faulty case: a given column with a value in one row stays visible, the other rows accept an entry.
            const cells = await learner.evaluate(k => fields.map(([id]) => id).includes(k) && answers.map((_, i) => cellGiven(publicTask, k, i)), 'legend');
            assert.deepEqual(cells, [false, true, false]);
            const form = await learner.evaluate(() => { const f = fillMode; return f; });
            for (const wanted of ['card', 'legs']) {
                await learner.evaluate(m => { fillMode = m; step = 0; colIdx = 0; render(); }, wanted);
                if (wanted === 'card') {
                    assert.equal(await learner.locator('#c-legend-0').count(), 1);
                    assert.equal(await learner.locator('#c-legend-0').getAttribute('readonly'), null);
                    assert.ok((await learner.locator('.cf').innerText()).includes('Azimuts') || where === 'desktop');
                    if (where === 'phone') assert.equal(await learner.locator('#c-legend-1').getAttribute('readonly'), '');
                    else assert.equal(await learner.locator('.cell-given', { hasText: 'Purva mala' }).count(), 1);
                } else assert.equal(await learner.locator('#f-legend').getAttribute('readonly'), null);
                await shot(learner, where + '-' + wanted);
                assert.ok(await learner.evaluate(() => document.documentElement.scrollWidth <= innerWidth), where + ' ' + wanted + ': the page does not scroll sideways');
            }
            await learner.evaluate(f => { fillMode = f; render(); }, form);
            // Real typing leg by leg. The computer enters values at the edge of the tolerance and one outside it.
            const typed = await page.evaluate(() => refs.map(r => ({ ...r })));
            await learner.evaluate(() => { fillMode = 'legs'; step = 0; render(); });
            for (let i = 0; i < 3; i++) {
                await learner.evaluate(i => { step = i; render(); }, i);
                for (const [k] of await learner.evaluate(() => fields)) {
                    const field = learner.locator('#f-' + k);
                    if (await field.getAttribute('readonly') !== null || !await field.isVisible()) continue; // given, or filled from the previous leg
                    let v = String(typed[i][k] ?? '');
                    if (where === 'desktop' && k === own.number && i === 0) v = '123';
                    if (where === 'desktop' && k === own.number && i === 2) v = '94';
                    if (where === 'desktop' && k === own.time && i === 0) v = '1020';
                    if (where === 'desktop' && k === own.angle && i === 1) v = '2';
                    if (!v) v = k === 'legend' ? 'mans ieraksts' : '';
                    if (v) { await field.fill(''); await field.pressSequentially(v); }
                }
            }
            assert.equal(await learner.evaluate(() => answers[0].legend), 'mans ieraksts');
            await learner.reload(); await ready(learner);
            assert.equal(await learner.evaluate(() => answers[0].legend), 'mans ieraksts', 'the draft stays after a reload');
            await learner.locator('[data-a=preview]:visible').first().click();
            await shot(learner, where + '-review');
            await learner.evaluate(() => { subview = 'form'; render(); });
            submit[where] = await sent(learner);
            await ctx.close();
        }

        // 6. RouteCheck grades each column by its kind; RouteMaster receives the result.
        await page.goto(BASE + `routecheck/?activity=${task.context.activity}&group=${task.context.group}&task=${task.id}`); await ready(page);
        await page.waitForFunction(() => page === 'transfer' && !!encPrivate);
        for (const [n, where] of ['phone', 'desktop'].entries()) { await page.evaluate(() => { page = 'transfer'; render(); }); await page.locator('#importText').fill(submit[where]); await page.locator('[data-a=import]').click(); await page.waitForFunction(n => subs.length === n + 1, n); }
        const graded = await page.evaluate(() => subs.map(s => ({ name: s.name, a: assess(s), data: feedbackData(s) })));
        const one = who => graded.find(g => g.name === who);
        assert.equal(one('Anna Testa').a.pct, 100);
        const wrong = await page.evaluate(() => { const s = subs.find(x => x.name === 'Jānis Testa'); return refs.flatMap((r, i) => fields.map(([k]) => [i, k, evaluate(r, s.answers[i], k)])).filter(([, , e]) => e.score === 0).map(([i, k]) => i + ':' + k); });
        assert.deepEqual(wrong, ['2:' + own.number], 'only the value outside the tolerance is wrong');
        assert.ok(one('Jānis Testa').a.pct < 100);
        assert.deepEqual(one('Anna Testa').data.cl.map(c => c.id), await page.evaluate(() => fields.map(([k]) => k)));
        // The server (Code.gs) grades the same card and answers in the same way.
        const vm = require('node:vm'), server = vm.createContext({});
        vm.runInContext(require('node:fs').readFileSync(path.join(__dirname, '../server/apps-script/Code.gs'), 'utf8'), server);
        const remote = await page.evaluate(() => ({ spec: { fields: fields.map(([k]) => k), refs, cfg, given }, rows: subs.map(s => [s.name, s.answers.map(a => fields.map(([k]) => String(a[k] ?? '')))]) }));
        assert.ok(server.gradeFields(remote.spec));
        for (const [name, rows] of remote.rows) { const strip = o => { const { exp, name, rev, dur, rm, fin, fp, ...rest } = JSON.parse(JSON.stringify(o)); return rest; }; assert.deepEqual(strip(server.routeGrade(remote.spec, rows)), strip(one(name).data), 'server: ' + name); }
        const delivery = await page.evaluate(() => routeSuite.read('results:' + routeSuite.suffix(toolContext) + ':' + workspace.activeId));
        assert.equal(delivery.results.length, 2);
        // Export: the names of this card; a value that could be a formula stays text.
        const csv = await page.evaluate(() => [resultsCSV('summary'), resultsCSV('detail')]);
        for (const name of ['Azimuts kartē', 'Solu skaits', 'Ierašanās laiks', 'Tilta koordinātes', 'Apraksts']) assert.ok(csv[1].includes(name), 'CSV: ' + name);
        assert.ok(csv[0].includes('Anna Testa') && !csv[1].includes('Marķējums punktā'));
        // The participant's summary names the columns on a device that has never seen the card, and in English too.
        const { context: other } = await serve(browser, dir, { viewport: { width: 375, height: 812 } }), reader = await other.newPage();
        reader.on('pageerror', e => errors.push('summary: ' + e.stack));
        await reader.goto(BASE + 'routewrite/'); await ready(reader);
        const summary = await reader.evaluate(o => { const host = document.createElement('div'); host.innerHTML = feedbackBody(o); return [host.innerText || host.textContent, fields.length]; }, one('Jānis Testa').data);
        for (const name of ['Azimuts kartē', 'Solu skaits', 'Ierašanās laiks']) assert.ok(summary[0].includes(name), 'summary: ' + name);
        assert.match(summary[0], /±3/); assert.ok(!/undefined|NaN|\[object/.test(summary[0]));
        assert.equal(summary[1], 7);
        await other.close();
        for (const to of ['results', 'review', 'insights', 'export']) { await page.evaluate(to => { page = to; render(); }, to); await page.waitForTimeout(150); await shot(page, 'check-' + to); }
        await page.goto(BASE + '#results'); await page.getByText('Anna Testa').first().waitFor(); await shot(page, 'master-results');

        assert.deepEqual(errors, []);
        console.log('card-columns: OK');
        return { task, own };
    } finally { await browser.close(); }
}
module.exports = main;
if (require.main === module) main(path.resolve(process.argv[2]), process.argv[3]).catch(error => { console.error(error); process.exit(1); });

'use strict';
// RouteWrite on a phone: typing the result code without losing the field, and submitting a stopped work in person
// (the person's trial of 24.12.2026, points 20 and 21).
// node tests/write-stopped-code.cjs <build>   Synthetic data only. ROUTE_TEST_BROWSER=webkit or firefox runs the same steps there.
const assert = require('node:assert/strict');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');
// The alarm sound closes WebKit where the computer has no sound device; it is not what is tested here.
const SILENT = { alarm: 0 };
const STOPPED = 'Apturēts darbs iesniegts bez turpināšanas';

async function main(dir) {
    const name = process.env.ROUTE_TEST_BROWSER || 'chromium', maker = await launch();
    const browser = name === 'chromium' ? maker : await require('playwright')[name].launch();
    const errors = [], PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, ...(name === 'firefox' ? {} : { isMobile: true }) };
    const open = async task => {
        const { context } = await serve(browser, dir, PHONE), page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page);
        await finishTutorial(page); await fillPerson(page);
        // What the instructor gets, before it is encrypted.
        const spy = () => page.evaluate(() => { const base = encryptPacket; window.sentWork = []; encryptPacket = data => { sentWork.push(structuredClone(data)); return base(data); }; });
        await spy();
        return { page, context, spy };
    };

    // The instructor's code: the page drawn anew in the middle keeps the code, the cursor, and the reason why a code was refused.
    const redrawn = async page => {
        const input = page.locator('[data-unlock-code] input'), now = () => page.evaluate(() => { const e = document.querySelector('[data-unlock-code] input'); return [document.activeElement === e, e.value, e.selectionStart]; });
        await input.fill(''); await input.click();
        let typed = '';
        for (const key of 'aB3k7') { await page.keyboard.type(key); typed += key; await page.evaluate(() => render()); assert.deepEqual(await now(), [true, typed, typed.length], 'drawn anew after ' + typed); }
        await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Backspace');
        await page.evaluate(() => render()); await page.keyboard.type('9');
        assert.deepEqual(await now(), [true, 'aB9k7', 3]);
        assert.equal(await page.locator('[data-unlock-code]').count(), 1);
        await input.blur(); await page.waitForTimeout(50); await page.evaluate(() => render());
        assert.deepEqual((await now()).slice(0, 2), [false, 'aB9k7'], 'a field that was left stays left');
        await input.fill('AB'); await page.locator('[data-unlock-code] button').click();
        await page.locator('.unlock-code-msg:visible').waitFor(); await page.evaluate(() => render());
        assert.ok(await page.locator('.unlock-code-msg').isVisible(), 'the reason stays');
        await input.fill('');
    };
    // The page changes every second (the timer over the QR). The field has to stay the same one, with its cursor.
    const code = async () => {
        const { page, context } = await open(await publishTask(maker, dir, { cfg: { limit: 0 } }));
        await page.evaluate(async () => { await submit(); render(); });
        await page.waitForFunction(() => subview === 'sent');
        await page.locator('[data-route-rcode-open]').click();
        const input = page.locator('#route-rcode-input'), tick = () => page.waitForTimeout(1300);
        const field = () => page.evaluate(() => { const e = document.getElementById('route-rcode-input'); return [document.activeElement === e, e.value, e.selectionStart, e === window.firstField]; });
        await page.evaluate(() => { window.firstField = document.getElementById('route-rcode-input'); });
        let typed = '';
        for (const key of 'aB3k7') {
            await page.keyboard.type(key); typed += key;
            await tick();
            assert.deepEqual(await field(), [true, typed, typed.length, true], 'after ' + typed);
        }
        // Correcting in the middle keeps the place too.
        await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Backspace');
        await tick();
        assert.deepEqual(await field(), [true, 'aBk7', 2, true]);
        await page.keyboard.type('9'); await tick();
        assert.deepEqual(await field(), [true, 'aB9k7', 3, true]);
        // The whole page drawn anew (language, timer, server answer): the same code, the same place.
        await page.evaluate(() => render());
        await page.waitForFunction(() => document.activeElement?.id === 'route-rcode-input');
        assert.deepEqual((await field()).slice(0, 3), [true, 'aB9k7', 3]);
        // Pasted at once.
        await input.fill('');
        await page.evaluate(() => { const e = document.getElementById('route-rcode-input'); e.focus(); document.execCommand('insertText', false, 'ABC 23'); });
        await tick();
        assert.deepEqual((await field()).slice(0, 2), [true, 'ABC 23']);
        // A field that was left stays left.
        await input.blur(); await page.waitForTimeout(50); await page.evaluate(() => render()); await tick();
        assert.equal((await field())[0], false);
        // Too short: the reason is shown and the code stays for correcting.
        await input.fill('AB2'); await input.press('Enter');
        await page.locator('.route-rcode-form [role=alert]').waitFor();
        assert.deepEqual((await field()).slice(0, 2), [true, 'AB2']);
        // The other code field of a sent work: the instructor's permission to correct it.
        await page.evaluate(() => { receiptReturnOpen = true; render(); });
        await page.locator('[data-unlock-code] input').click();
        typed = '';
        for (const key of 'aB3k7') {
            await page.keyboard.type(key); typed += key;
            await tick();
            assert.deepEqual(await page.evaluate(() => { const e = document.querySelector('[data-unlock-code] input'); return [document.activeElement === e, e.value]; }), [true, typed], 'permission code after ' + typed);
        }
        await redrawn(page);
        await context.close();
        console.log('code: OK');
    };

    // In person: stopped, not allowed to go on, submitted as it is.
    const stopped = async () => {
        const { page, context, spy } = await open(await publishTask(maker, dir, { cfg: { limit: 30, strict: true }, patch: SILENT }));
        const state = () => page.evaluate(() => ({ locked: lockedUntil > Date.now(), subview, first: answers[0]?.from }));
        await page.evaluate(() => { answers[0].from = '12345678'; saveDraft(true); render(); });
        assert.equal(await page.locator('[data-route-submit-stopped]').count(), 0, 'only a stopped work has the button');
        const stop = async () => { await page.evaluate(() => violation('Testa apturēšana', { forced: true })); await page.locator('[data-route-submit-stopped]').waitFor(); };
        await stop();
        assert.equal(await page.locator('#main input[data-answer], #main input[data-field-entry]').count(), 0, 'no answers to edit while stopped');
        // The instructor's code can be typed calmly here as well.
        const unlock = page.locator('[data-unlock-code] input');
        if (await unlock.count()) { await unlock.click(); await page.keyboard.type('AB'); await page.waitForTimeout(2300); assert.deepEqual(await page.evaluate(() => [document.activeElement?.name, document.activeElement?.value]), ['code', 'AB']); await redrawn(page); }
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/stopped.png', fullPage: true });
        const ask = page.locator('dialog.route-confirm[open]');
        await page.locator('[data-route-submit-stopped]').click();
        assert.match(await ask.innerText(), /vairs nevarēs ne turpināt, ne labot/);
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/stopped-ask.png' });
        await ask.locator('button[value=no]').click();
        await page.waitForTimeout(300);
        assert.equal((await state()).locked, true, 'cancelled: still stopped');
        await page.reload(); await ready(page);
        assert.equal((await state()).locked, true, 'still stopped after a reload');
        await spy();
        await page.evaluate(() => { lockStart = Date.now() - 5 * 60000; });
        await page.locator('[data-route-submit-stopped]').click();
        await ask.locator('button[value=yes]').click();
        await page.waitForFunction(() => subview === 'sent' && /submit=/.test(packetLink));
        const [work] = await page.evaluate(() => sentWork);
        assert.equal(work.kind, undefined, 'an ordinary submission');
        assert.equal(work.a[0][0], '12345678', 'the saved answers');
        const types = work.events.map(e => e.type);
        assert.ok(types.includes('Testa apturēšana'), 'the incident stays in the work');
        assert.equal(types.at(-1), STOPPED);
        assert.equal(types.filter(t => t === STOPPED).length, 1);
        assert.ok(work.dur < 120, 'the stopped time is not working time: ' + work.dur);
        await page.reload(); await ready(page);
        assert.equal((await state()).subview, 'sent');
        assert.equal(await page.locator('#main input[data-answer], #main input[data-field-entry], [data-a=backForm]').count(), 0, 'nothing opens for editing');
        await context.close();

        // The page is closed in the middle of submitting: the answers stay closed and the work is submitted by itself.
        const other = await open(await publishTask(maker, dir, { cfg: { limit: 0, strict: true }, patch: SILENT }));
        await other.page.evaluate(() => { answers[0].from = '12345678'; saveDraft(true); return violation('Testa apturēšana', { forced: true }); });
        await other.page.locator('[data-route-submit-stopped]').waitFor();
        await other.page.evaluate(() => { encryptPacket = () => new Promise(() => { }); });
        await other.page.locator('[data-route-submit-stopped]').click();
        await other.page.locator('dialog.route-confirm[open] button[value=yes]').click();
        await other.page.waitForFunction(() => submitting);
        await other.page.reload(); await ready(other.page);
        assert.equal(await other.page.locator('#main input[data-answer], #main input[data-field-entry], [data-a=backForm]').count(), 0, 'closed after a reload');
        await other.page.waitForFunction(() => subview === 'sent' && /submit=/.test(packetLink));
        await other.context.close();
        console.log('stopped: OK');
    };

    try {
        await code(); await stopped();
        assert.deepEqual(errors, []);
        console.log('write-stopped-code: OK (' + name + ')');
    } finally { await browser.close(); if (maker !== browser) await maker.close(); }
}
main(process.argv[2]).catch(error => { console.error(error); process.exit(1); });

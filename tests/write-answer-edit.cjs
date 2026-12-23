'use strict';
// RouteWrite: the pencil opens the value entered before, single digits can be corrected, and the rules of hidden answers stay.
//   node tests/write-answer-edit.cjs <build>
const assert = require('node:assert/strict');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');

const PC = { viewport: { width: 1366, height: 900 } }, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
(async () => {
    const dir = process.argv[2], browser = await launch();
    try {
        const begin = async (cfg, view, patch = {}) => {
            const task = await publishTask(browser, dir, { cfg: { limit: 0, ...cfg }, patch });
            const { context } = await serve(browser, dir, view), page = await context.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            await page.goto(task.link); await ready(page); await finishTutorial(page); await fillPerson(page);
            const box = (k, j) => page.locator(`[data-answer-field="${k}:${j}"]:visible`).first();
            return {
                page, box,
                entry: (k, j) => box(k, j).locator('[data-field-entry]'),
                async write(k, j, value) {
                    const e = box(k, j).locator('[data-field-entry]');
                    // Telefonā kolonna pēc ritināšanas nostājas vietā un pārzīmējas 160 ms vēlāk; cilvēks tik ātri nepieskaras.
                    await e.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
                    await e.click(); await page.keyboard.type(value); await page.keyboard.press('Tab'); await box(k, j).locator('[data-field-edit]').waitFor(); },
                async pencil(k, j) { await box(k, j).locator('[data-field-edit]').click(); await page.waitForFunction(() => document.activeElement?.value); },
                async leave(k, j) { await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(100); },
                echo: (k, j) => box(k, j).locator('.field-echo').innerText(),
                state: () => page.evaluate(() => ({ answers: JSON.parse(JSON.stringify(answers)), usage: JSON.parse(JSON.stringify(fieldUsage)), events: events.length, violations: violationCount })),
                async end() { assert.deepEqual(errors, []); await context.close(); }
            };
        };
        const back = async (page, n) => { for (let i = 0; i < n; i++) await page.keyboard.press('ArrowLeft'); };

        for (const [name, view] of [['computer', PC], ['phone', PHONE]]) {
            // Fields without limits show the value while they are open.
            const open = await begin({ revealLimit: null, editLimit: null, fieldTypingSeconds: null, fieldRevealSeconds: null }, view);
            const masked = await open.page.locator('[data-field-masked]').count();
            const key = await open.page.evaluate(() => document.querySelector('[data-answer-field^="pt:"]') ? 'pt' : 'to');
            const got = async (t, j = 1) => (await t.page.evaluate(([k, i]) => cellGet(k, i), [key, j]));
            const wide = t => t.page.locator(`[data-answer-field="${key}:1"]:visible`).count();
            if (!await wide(open)) await open.page.evaluate(() => { fillMode = 'card'; render(); });
            await open.write(key, 1, '12345678');
            await open.pencil(key, 1);
            assert.equal(await open.entry(key, 1).inputValue(), '12345678', name + ': the earlier value is in the field');
            // The third digit from the end: the others stay in place.
            await back(open.page, 2); await open.page.keyboard.press('Backspace');
            assert.equal(await open.entry(key, 1).inputValue(), '12345_78');
            await open.page.keyboard.type('9');
            assert.equal(await open.entry(key, 1).inputValue(), '12345978');
            // WebKit drops a digit typed into a full field, so the field has room for it, yet a ninth digit never stays.
            assert.ok(await open.entry(key, 1).evaluate(el => el.maxLength > el.value.length), name + ': room for the corrected digit');
            await open.page.keyboard.press('End'); await open.page.keyboard.type('5');
            assert.equal(await open.entry(key, 1).inputValue(), '12345978', name + ': no ninth digit');
            await open.entry(key, 1).evaluate(el => el.setSelectionRange(6, 6));
            // A second digit in the same visit, typed over.
            await back(open.page, 6); await open.page.keyboard.type('0');
            await open.page.waitForTimeout(2600);
            assert.equal(await open.entry(key, 1).inputValue(), '02345978', name + ': the field stays open while correcting');
            await open.leave();
            assert.equal(await got(open), '02345978');
            assert.equal((await open.state()).violations, 0);
            // These fields are saved at every digit, and cancelling brings the earlier value back all the same.
            await open.pencil(key, 1); await open.page.keyboard.press('Backspace'); await open.page.keyboard.type('1');
            if (process.env.SHOTS) await open.page.screenshot({ path: `${process.env.SHOTS}/cancel-${name}.png` });
            await open.box(key, 1).locator('[data-field-cancel]').click();
            assert.equal(await got(open), '02345978', name + ': cancelled');
            await open.end();
            if (name === 'computer') console.log('fields hidden without limits:', masked > 0);

            // Hidden answers with limits: one reveal and two corrections.
            const t = await begin({ revealLimit: 1, editLimit: 2, fieldTypingSeconds: 1, fieldRevealSeconds: 1, strict: true }, view);
            if (!await wide(t)) await t.page.evaluate(() => { fillMode = 'card'; render(); });
            await t.write(key, 1, '12345678');
            const before = await t.state();
            await t.pencil(key, 1);
            assert.equal(await t.echo(key, 1), '12345678', name + ': shown at first');
            if (process.env.SHOTS) await t.page.screenshot({ path: `${process.env.SHOTS}/edit-${name}.png` });
            await t.page.waitForTimeout(1300);
            assert.equal(await t.echo(key, 1), '••••••••', name + ': then hidden again');
            await t.leave();
            let now = await t.state(), use = Object.values(now.usage)[0];
            assert.deepEqual(now.answers, before.answers, name + ': opened and left, the answer stays');
            assert.deepEqual([use.reveals, use.edits ?? 0, use.rejected ?? '', now.events, now.violations], [1, 0, '', before.events, before.violations], name + ': one reveal is used, no correction');
            assert.ok(await t.box(key, 1).locator('[data-field-reveal]').isDisabled(), 'the eye has no reveals left');
            await t.pencil(key, 1);
            assert.equal(await t.echo(key, 1), '••••••••', name + ': no reveal left, only dots');
            await back(t.page, 2); await t.page.keyboard.press('Backspace');
            assert.equal(await t.echo(key, 1), '•••••_••');
            await t.page.keyboard.type('9');
            assert.equal(await t.echo(key, 1), '•••••9••', name + ': only the new digit is seen');
            await t.page.keyboard.press('Enter'); await t.page.waitForTimeout(150);
            now = await t.state(); use = Object.values(now.usage)[0];
            assert.equal(await got(t), '12345978'); assert.equal(use.edits, 1);
            // The same value typed again, or typed and taken back: the answer stays and nothing is counted.
            const kept = await t.state();
            const same = async what => { await t.page.waitForTimeout(150); const after = await t.state(); assert.deepEqual(after, kept, `${name}: ${what}`); assert.ok(await t.box(key, 1).locator('[data-field-edit]').isVisible(), what + ': the field is closed'); };
            await t.pencil(key, 1);
            for (let i = 0; i < 8; i++) await t.page.keyboard.press('Backspace');
            await t.page.keyboard.type('12345978'); await t.leave(); await same('the same value again');
            await t.pencil(key, 1); await t.page.keyboard.press('Backspace'); await t.page.keyboard.type('1'); await t.page.keyboard.press('Escape'); await same('Esc cancels');
            await t.pencil(key, 1); await t.page.keyboard.press('Backspace'); await t.box(key, 1).locator('[data-field-cancel]').click(); await same('the button cancels');
            // A real change still counts, and then the limit closes the field.
            await t.pencil(key, 1); await t.page.keyboard.press('Backspace'); await t.page.keyboard.type('1'); await t.leave(); await t.page.waitForTimeout(150);
            assert.equal(await got(t), '12345971'); assert.equal(Object.values((await t.state()).usage)[0].edits, 2);
            assert.equal(await t.box(key, 1).locator('[data-field-edit]').count(), 0, name + ': no corrections left');
            await t.end();

            // "The square first" order of digits, a number field, and reveals switched off.
            const s = await begin({ revealLimit: 0, editLimit: null, fieldTypingSeconds: 1 }, view, { ce: 'square' });
            if (!await wide(s)) await s.page.evaluate(() => { fillMode = 'card'; render(); });
            await s.write(key, 1, '12563478');
            assert.equal(await got(s), '12345678', 'entered square first');
            await s.pencil(key, 1);
            assert.equal(await s.echo(key, 1), '••••••••', name + ': reveals off, never shown');
            await back(s.page, 5); await s.page.keyboard.press('Backspace'); await s.page.keyboard.type('0'); await s.leave();
            assert.equal(await got(s), '12045678', name + ': corrected in place in the square order');
            await s.write('distance', 1, '1250');
            await s.pencil('distance', 1); await s.page.keyboard.press('Backspace'); await s.page.keyboard.type('5'); await s.leave();
            assert.equal(await s.page.evaluate(() => answers[1].distance), '1255');
            await s.end();
            console.log(name + ': OK');
        }
        console.log('write-answer-edit: OK');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

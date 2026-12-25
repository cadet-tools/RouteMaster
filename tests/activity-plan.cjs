'use strict';
// Browser fixture uses the actual Master configuration renderer and confirmation functions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const source = fs.readFileSync(path.join(__dirname, '../apps/master/entry.js'), 'utf8');
const start = source.indexOf('    function modeFields('), end = source.indexOf('    const levelChips', start);
assert.ok(start > 0 && end > start);
(async () => {
    const browser = await chromium.launch({executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs')});
    try {
        const page = await browser.newPage({viewport:{width:390,height:844}});
        await page.setContent('<main class="route-master" id="main"></main>');
        await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,'../apps/master/master.css'),'utf8')});
        await page.addStyleTag({content:'body{margin:8px} main{max-width:100%} input,select{max-width:100%;min-width:0} *{box-sizing:border-box}'});
        await page.addScriptTag({content: `
            const t = (lv,en) => lv;
            const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            const routeRemote = {kinds:{mykoob:['Mykoob','Mykoob']}};
            const main = document.querySelector('#main');
            ${source.slice(start,end)}
            main.innerHTML='<form id="activity"><input name="name" value="Tests"><input type="checkbox" name="finalApproval" checked>'+modeFields(null)+'<button type="submit">Saglabāt</button></form>';
            const form = document.querySelector('form');
            syncActivityPlan(form,true);
            for (const type of ['input','change']) form.addEventListener(type,()=>syncActivityPlan(form));
            window.saved = 0;
            form.addEventListener('submit',e=>{e.preventDefault();if(syncActivityPlan(form))window.saved++;});
        `});
        const submit = page.locator('button[type=submit]'), check = page.locator('[name=confirmPlan]'), summary = page.locator('[data-plan-summary]');
        assert.equal(await submit.isEnabled(),true,'in-person unchanged');
        await page.locator('[name=remote][value="1"]').check();
        assert.equal(await submit.isEnabled(),false);
        // V5.12.15: a shared link does not offer the immediate summary at all. The property is read directly: Playwright's
        // isDisabled() answers false for an option that is also hidden.
        const now = () => page.locator('[name=feedback] option[value=now]').evaluate(o => [o.disabled, o.hidden]);
        assert.deepEqual(await now(),[true,true],'shared link: no immediate summary');
        assert.match(await summary.innerText(),/Viena kopīga saite, līdz 30/);
        await page.locator('[name=access]').selectOption('codes');
        assert.deepEqual(await now(),[false,false],'individual links: immediate summary can be chosen');
        await page.locator('[name=feedback]').selectOption('now');
        assert.match(await summary.innerText(),/30 individuālas vienreizējas saites/);
        assert.match(await summary.innerText(),/Uzreiz pēc derīga iesnieguma/);
        await check.check(); assert.equal(await submit.isEnabled(),true);
        await page.locator('[name=seats]').fill('2');
        assert.equal(await check.isChecked(),false); assert.equal(await submit.isEnabled(),false);
        assert.match(await summary.innerText(),/2 individuālas/);
        await check.check();
        await page.locator('[name=access]').selectOption('shared');
        assert.equal(await page.locator('[name=feedback]').inputValue(),'end');
        assert.deepEqual(await now(),[true,true],'back to a shared link: withdrawn again');
        assert.equal(await check.isChecked(),false);
        await page.locator('[name=feedback]').selectOption('approve');
        assert.match(await summary.innerText(),/Pēc grupas beigām un vadītāja atļaujas/);
        await page.locator('[name=terms]').fill('<img src=x onerror=alert(1)>');
        assert.equal(await summary.locator('img').count(),0);
        await check.check(); assert.equal(await submit.isEnabled(),true);
        await submit.click(); assert.equal(await page.evaluate(()=>window.saved),1);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),'mobile does not overflow');
        await page.locator('[name=remote][value=""]').check();
        assert.equal(await submit.isEnabled(),true);
        assert.equal(await check.isEnabled(),false);
        console.log('Passed: activity plan — shared/individual, summary settings, confirmation reset, save gate, in-person, escaped text, 390px.');
    } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});

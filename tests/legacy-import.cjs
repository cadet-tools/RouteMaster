const assert = require('node:assert/strict');

module.exports = async ({browser,site,record,work,submission,incident}) => {
    await require('./legacy-drive.cjs')({browser,site,record,work});
    await require('./link-cards.cjs')({browser,site,record,work});
    await require('./shortcode.cjs')({browser,site,record});
    const context = await browser.newContext();
    context.setDefaultTimeout(9000);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
        record.subs = [work];
        delete record.routeContext;
        delete record.routeReviewRevision;
        const old = {format:'routecheck-backup',v:4,workspace:{v:4,activeId:record.id,tasks:{[record.id]:record},
            profile:{name:'Testa Vadītājs',sound:false},insDefault:['Testa Vadītājs']}};
        const upload = data => page.locator('#legacy-file').setInputFiles({
            name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))
        });
        await page.goto(site+'#data');
        await page.getByRole('link',{name:'Pārcelt RouteCheck kopiju'}).click();
        await page.locator('#legacy-file').waitFor();
        const invalid = structuredClone(old);
        delete invalid.workspace.tasks[record.id].keys.signPriv;
        await upload(invalid);
        await page.locator('#legacy-status').getByText(/bez derīgām atslēgām: 1/).waitFor();
        assert.equal(await page.evaluate(() => routeSuite.read('master')),null);
        page.once('dialog', d => d.accept());
        await upload(old);
        await page.waitForURL(/#results$/);
        await page.locator('#res-body tr.res-row').first().waitFor();
        const info = await page.evaluate(() => {
            const item = routeSuite.read('master').activities[0];
            const ctx = {activity:item.id,group:item.groups[0]};
            const [entry] = routeSuite.assignments(ctx);
            const suffix = routeSuite.suffix(ctx)+':'+entry.task;
            return {qr:entry.learner?.startsWith('#task='),percent:routeSuite.read('results:'+suffix).results[0]?.percent,
                incidents:routeSuite.read('incidents:'+suffix).count,profile:routeSuite.read('master-profile')};
        });
        assert.deepEqual(info,{qr:true,percent:100,incidents:1,profile:'Testa Vadītājs'});
        await page.goto(site+'#activities/'+await page.evaluate(() => routeSuite.read('master').activities[0].id));
        await page.locator('#main .dash-row a.button').filter({hasText:/^Saņemt darbus$/}).first().click();
        await page.waitForFunction(() => typeof subs !== 'undefined' && subs.length === 1 && !!encPrivate);
        assert.equal(await page.evaluate(() => !!signPrivate),false);
        assert.equal(await page.evaluate(async code => (await importSubmission(code,{quiet:true})).kind,submission),'dup');
        page.once('dialog', d => d.accept());
        await page.locator('#importText').fill(incident);
        await page.locator('[data-a=import]').click();
        await page.waitForURL(/routecards\//);
        await page.waitForFunction(() => typeof page !== 'undefined' && page === 'incidents' && incidents.length === 1);
        assert.equal(await page.evaluate(() => sessionStorage.getItem('route-suite:v1:receive')),null);
        assert.equal(page.url().includes('submit='),false);
        await page.locator('#nav [data-v=transfer]').click();
        page.once('dialog', d => d.accept());
        await page.locator('#importText').fill(submission);
        await page.locator('[data-a=import]').click();
        await page.waitForURL(/routecheck\//);
        await page.waitForFunction(() => typeof subs !== 'undefined' && subs.length === 1 && !!encPrivate && !location.search.includes('receive='));
        assert.equal(await page.evaluate(() => sessionStorage.getItem('route-suite:v1:receive')),null);
        const qr = await page.evaluate(value => {
            const canvas = document.createElement('canvas');
            drawQR(value,canvas);
            return canvas.toDataURL().split(',')[1];
        },incident);
        const frames = await page.evaluate(value => {
            const middle = Math.floor(value.length/2);
            return [value.slice(0,middle),value.slice(middle)].map((part,i) => {
                const canvas = document.createElement('canvas');
                drawQR('RCS1:'+qrSum(value)+':'+(i+1)+':2:'+part,canvas);
                return canvas.toDataURL();
            });
        },submission);
        const request = await page.evaluate(async () => {
            const work = subs[0];
            return (await prepareReceiptReturn(task(),{attempt:work.id,name:work.name,studentGroup:work.group,studentSchool:work.school},Date.now()+60000)).request;
        });
        await require('./master-camera.cjs')({browser,site,old,frames,qr});
        await page.goto(site+'#inbox');
        await page.locator('#intake [name=code]').fill('submit=bad');
        await page.locator('#intake button').click();
        await page.locator('#intake-status').getByText(/nav atrasts uzdevums/).waitFor();
        // A press while another work is being received waits for it instead of being lost.
        assert.deepEqual(await page.evaluate(async () => {
            const form = document.querySelector('#intake'), order = [];
            const send = name => { form.elements.code.value = 'submit=bad'; return masterIntake.receive(form).then(() => order.push(name)); };
            await Promise.all([send('first'),send('second')]);
            return order;
        }),['first','second']);
        await page.locator('#intake [name=code]').fill('');
        await page.locator('#intake [name=photo]').setInputFiles({name:'qr.png',mimeType:'image/png',buffer:Buffer.from(qr,'base64')});
        await page.locator('#intake button').click();
        await page.locator('#scan-log').getByRole('link',{name:'Izskatīt incidentu',exact:true}).waitFor().catch(async e => {
            console.log('INTAKE STATE',page.url(),await page.locator('#intake-status,#scan-log,#kept-works').allTextContents(),await page.locator('#intake [name=photo]').evaluate(x => x.files.length),await page.evaluate(() => [routeIntake.busy(),document.visibilityState]).catch(String));
            throw e;
        });
        await page.locator('#intake [name=code]').fill(submission);
        await page.locator('#intake button').click();
        await page.locator('#scan-log').getByRole('link',{name:'Atvērt darbu',exact:true}).waitFor();
        assert.equal(await page.locator('#scan-log li').count(),2);
        assert.equal(await page.locator('#scan-log li').filter({hasText:/Jau saņemts/}).count(),2);
        assert.equal(new URL(page.url()).hash,'#inbox');
        await page.locator('#intake [name=code]').fill(request);
        await page.locator('#intake button').click();
        // V5.9.5: a new correction request entered by hand opens its review in RouteCards right away.
        await page.waitForURL(/routecards\/.*view=permissions/);
        await page.waitForFunction(() => typeof page !== 'undefined' && page === 'permissions' && permissions.length === 1);
        assert.equal(await page.evaluate(async () => !!(await makeReceiptGrant(permissions[0]))),true);
        console.log('Passed: Master rejected invalid input and matched an incident QR image and a pasted submission to their tools.');
        await page.goto(site+'routecards/?view=data');
        await upload(old);
        await page.locator('#legacy-status').getByText(/Nav jaunu ierakstu/).waitFor();
        assert.equal(await page.evaluate(() => routeSuite.read('master').activities.length),1);
        assert.deepEqual(errors,[]);
        await require('./full-backup.cjs')(browser,page,site);
        console.log('Passed: legacy v4 full key import, missing key rejection, duplicate protection, incident and 100% review.');
    } finally { await context.close(); }
};

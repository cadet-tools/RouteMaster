const assert = require('node:assert/strict');

module.exports = async ({browser,site,old,frames,qr}) => {
    const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    context.setDefaultTimeout(14000);
    const page = await context.newPage();
    page.on('pageerror',e => console.log('SCAN ERROR',e.message));
    try {
        const copy = structuredClone(old), task = copy.workspace.tasks[copy.workspace.activeId];
        task.subs = [];
        task.incidents = [];
        await page.goto(site+'routecards/?view=data');
        page.once('dialog',d=>d.accept());
        await page.locator('#legacy-file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
        await page.waitForURL(/#results$/);
        await page.goto(site+'#inbox');
        await page.locator('#scan-start').waitFor();
        await page.evaluate(() => {
            navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied','NotAllowedError'); };
        });
        await page.locator('#scan-start').click();
        await page.locator('#camera-status').getByText(/Atļauj/).waitFor();
        // Substitute only the camera hardware. Real video, jsQR and encrypted packets.
        await page.evaluate(async images => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 600;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            const loaded = await Promise.all(images.map(async src => {
                const image = new Image(); image.src = src; await image.decode(); return image;
            }));
            window.showFrame = index => ctx.drawImage(loaded[index],0,0,600,600);
            window.showFrame(1);
            navigator.mediaDevices.getUserMedia = async () => {
                const stream = canvas.captureStream(10);
                window.track = stream.getVideoTracks()[0];
                const timer = setInterval(() => {
                    if (window.track.readyState === 'ended') clearInterval(timer);
                    else ctx.fillRect(0,0,1,1);
                },100);
                return stream;
            };
        },[...frames,'data:image/png;base64,'+qr]);
        await page.locator('#scan-start').click();
        await page.locator('#intake-status').getByText(/1\/2/).waitFor();
        await page.evaluate(() => window.showFrame(0));
        await page.locator('#scan-log li').getByText(/100%/).waitFor();
        // V5.12.5+: «Iesniegumi» lists the received work itself (no assignment catalogue with counters).
        await page.locator('#assignment-list').getByText(/Saņemtie darbi · 1/).waitFor();
        await page.evaluate(() => window.showFrame(2));
        // V5.9.5: an incident gets a direct review action.
        await page.locator('#scan-log').getByText('Izskatīt incidentu',{exact:true}).waitFor();
        assert.equal(await page.locator('#scan-video video').count(),1);
        // RouteCheck full-screen scanner stays open while receiving and counts the submission and the incident.
        assert.equal(await page.locator('body > #scan-live.sc-ov').isVisible(),true);
        assert.match(await page.locator('#sc-count').textContent(),/Saņemti: 2/);
        assert.equal(new URL(page.url()).hash,'#inbox');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),true);
        await page.locator('#scan-stop').click();
        assert.equal(await page.evaluate(() => window.track.readyState),'ended');
        await page.locator('#master-tabs a').first().click();
        await page.waitForURL(/#overview$/);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')).tasks[JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')).activeId].incidents.length),1);
        console.log('Passed: denied camera, synthetic live video, two reversed QR parts, 100% submission, incident without leaving Master, track closed.');
    } catch (e) {
        console.log('SCAN STATE',await page.locator('#camera-status,#intake-status,#scan-log').allTextContents());
        throw e;
    } finally { await context.close(); }
};

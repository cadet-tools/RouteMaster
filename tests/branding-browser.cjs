// Targeted visual smoke only. No activities, submissions, real accounts or server.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const site = process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/';
const version = require('node:fs').readFileSync(require('node:path').join(__dirname,'../scripts/build-test-site.mjs'),'utf8').match(/const version = '([^']+)'/)[1];
const names = ['RouteMaster','RouteCards','RouteWrite','RouteCheck','RouteGo','RouteMap','RouteLab'];
(async () => {
    const browser = await chromium.launch({executablePath:process.env.ROUTE_TEST_CHROMIUM,args: require('./browser-args.cjs')});
    try {
        const ctx = await browser.newContext({viewport:{width:1440,height:960}});
        await ctx.route('**/*', route => route.request().url().startsWith(site) ? route.continue() : route.abort());
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(site);
        await page.locator('#entry-local').waitFor();
        assert.ok(await page.locator('[data-route-brand=RouteMaster]').count());
        await page.locator('#entry-local').click();
        await page.locator('#main .mod-card').nth(6).waitFor();
        assert.deepEqual((await page.locator('#main .mod-card .mod-title svg').evaluateAll(nodes=>nodes.map(n=>n.dataset.routeBrand))).sort(),names.slice().sort());
        await page.locator('.family-switch summary').click();
        assert.deepEqual((await page.locator('.family-switch nav svg').evaluateAll(nodes=>nodes.map(n=>n.dataset.routeBrand))).sort(),names.slice().sort());
        await page.locator('.family-switch summary').click();
        await page.goto(site+'#tools');
        await page.locator('.master-tools .master-tool').nth(6).waitFor();
        assert.deepEqual((await page.locator('.master-tools .master-tool > svg').evaluateAll(nodes=>nodes.map(n=>n.dataset.routeBrand))).sort(),names.slice().sort());
        for (const [name,dir] of [['RouteMaster',''],['RouteCards','routecards/'],['RouteCheck','routecheck/'],['RouteWrite','routewrite/']]) {
            await page.goto(site+dir);
            await page.locator('#foot').getByText(name+' V'+version,{exact:true}).waitFor();
            await page.locator('.top .brand [data-route-brand='+name+']').waitFor({state:'attached'});
            for (const width of [1440,390,375,360]) {
                await page.setViewportSize({width,height:844});
                for (const theme of ['light','dark']) {
                    await page.evaluate(theme=>{localStorage.setItem('route-suite:v1:appearance',theme); if(typeof applyTheme==='function')applyTheme();},theme);
                    await page.waitForTimeout(70);
                    const fit=await page.evaluate(()=>({w:document.documentElement.scrollWidth,inner:innerWidth,top:document.querySelector('.top').scrollWidth,topClient:document.querySelector('.top').clientWidth}));
                    assert.ok(fit.w<=fit.inner+1 && fit.top<=fit.topClient+1, name+' '+width+' '+theme+' '+JSON.stringify(fit));
                }
            }
        }
        assert.deepEqual(errors,[]);
        console.log('Brand UI OK: login, 7 module cards, 7 menu marks, 7 tool cards, four headers, 4 widths and 2 themes.');
    } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});

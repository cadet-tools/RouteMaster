'use strict';
// Exercise the real developer-panel click handler with synthetic storage only.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync(process.argv[2] || require('node:path').join(__dirname,'../apps/dev/dev.js'),'utf8');
const storage = new Map(), downloads = [], handlers = {};
const doc = {getElementById:()=>({}), addEventListener:(name, fn)=>{handlers[name]=fn;}, createElement:()=>({click(){downloads.at(-1).name=this.download;},remove(){}}),body:{append(){}}};
const U = class extends URL { static createObjectURL(blob){downloads.push({blob});return 'blob:test';} static revokeObjectURL(){} };
const context = vm.createContext({document:doc,location:{href:'https://example.test/RouteMaster/dev/'},URL:U, URLSearchParams,Blob,ROUTE_FAMILY_VERSION:'5.12.6',
    localStorage:{getItem:k=>storage.get(k)??null},addEventListener(){},setInterval(){},setTimeout(){},routeDev:{}});
vm.runInContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.testNoticeRows = notificationRows; })();'),context);
const click = async () => {await handlers.click({target:{closest:()=>({id:'dv-notices',dataset:{}})}});let d=downloads.at(-1);assert.match(d.name,/^route-pazinojumi-\d{4}-\d{2}-\d{2}\.json$/);return JSON.parse(await d.blob.text());};
(async()=>{
    assert.equal((await click()).status,'empty');
    const key='route-suite:v1:notices', first={id:'remote-pending',kind:'remote',title:'Attālināti darbi gaida: 2',detail:'Pārbaudīt',href:'#inbox',at:10,read:false,secret:'never-export'};
    const data={items:[first,{id:'failed:box:item',title:'Test failure',href:'#inbox/failed%3Abox%3Aitem',at:11,read:true},{id:'bad-link',href:'https://example.test/RouteMaster/routecheck/?task=card&k=secret',at:12}],cases:{example:{id:'failed:box:item',type:'failed',title:'Test failure',at:11,archived:true,privateKey:'never-export'}},dismissed:{old:JSON.stringify(['security','A','Old','Test','#inbox'])},secret:'never-export'};
    storage.set(key,JSON.stringify(data)); storage.set('route-suite:v1:inbox', 'never-export');
    const original=storage.get(key), a=await click();
    assert.equal(a.status,'ok');assert.equal(a.counts.items,3);assert.equal(a.counts.unread,2);assert.equal(a.counts.archived,1);assert.equal(a.counts.dismissed,1);
    assert.equal(a.items[0].href,'#inbox');assert.equal(a.items[1].href,'#inbox/failed%3Abox%3Aitem');assert.equal(a.items[2].href,'routecheck/?task=card');
    assert.equal(a.dismissed[0].title,'Old');const html=vm.runInContext('testNoticeRows()',context);assert.match(html,/Ceļš \(href\)/);assert.ok(html.includes('#inbox/failed%3Abox%3Aitem'));assert.ok(html.includes('Arhivēts'));assert.ok(html.includes('Attālināti darbi gaida: 2'));assert.ok(!html.includes('k=secret'));assert.ok(!JSON.stringify(a).includes('never-export'));assert.ok(!JSON.stringify(a).includes('k=secret'));assert.equal(storage.get(key),original);
    data.items.push({id:'future',title:'New notification',href:'https://example.test/RouteMaster/routecheck/?activity=A&group=B&task=C&view=review&work=D',at:13});
    storage.set(key,JSON.stringify(data));const b=await click();assert.equal(b.counts.items,4);assert.equal(b.items[3].id,'future');assert.equal(b.items[3].href,data.items[3].href);
    storage.set(key,'broken');assert.equal((await click()).status,'unreadable');
    assert.ok(source.includes('id="dv-notices">Lejupielādēt paziņojumus'));
    console.log('Passed: developer-panel export, retained/archived/dismissed records, new records on each click, safe links, no mutation or unrelated storage.');
})().catch(err=>{console.error(err);process.exit(1)});

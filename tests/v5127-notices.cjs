'use strict';
// V5.12.7 targeted checks (synthetic fixtures only, no browser): review records per remote item with history,
// duplicate notices, notification targets and stale-link reasons, reception errors that are not called forgery,
// the structured «Pārbaudīt vēlreiz» outcome, and notices in the instructor backup.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const {webcrypto} = require('node:crypto');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
const slice = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

function noticeStore(extra = {}) {
    const storage = new Map();
    const ctx = vm.createContext({location:{pathname:'/', href:'https://example.test/RouteMaster/'}, URL,
        document:{hidden:true, documentElement:{dataset:{familyRoot:'./'}, lang:'lv'}, querySelectorAll:() => [], querySelector:() => null},
        window:{}, localStorage:{getItem:k => storage.get(k) ?? null, setItem:(k, v) => storage.set(k, v), removeItem:k => storage.delete(k)},
        sessionStorage:{getItem:() => null, setItem() {}, removeItem() {}},
        addEventListener() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, Date, Math, routeDev:{log() {}}, ...extra});
    vm.runInContext(slice(read('apps/family/family.js'), 'const routeNotices = (() => {', '// V5.9.6 short code:'), ctx);
    return {notices:vm.runInContext('routeNotices', ctx), storage, ctx};
}

async function check() {
    // 1. One review record per remote item: reception error, then quarantine of the same item → one case, history of both.
    const {notices, storage} = noticeStore();
    notices.recordCase({id:'failed:box1:item1', ref:'box1:item1', title:'Saņemšanas kļūda', detail:'nav uzdevuma', type:'failed', at:10, meta:{pid:'ABCDE', graded:true}});
    const merged = notices.recordCase({id:'quarantine:box1:item1', ref:'box1:item1', title:'Aizdomīgs iesniegums nav pieņemts', detail:'atbildes', type:'quarantine', at:20, meta:{name:'Testa Dalībnieks'}});
    assert.equal(merged, 'failed:box1:item1', 'the second event joins the existing record');
    let c = notices.cases().find(x => x.ref === 'box1:item1');
    assert.equal(notices.cases().length, 1);
    assert.equal(c.type, 'quarantine', 'the more serious event decides the type');
    assert.deepEqual([c.history.length, c.meta.pid, c.meta.name], [2, 'ABCDE', 'Testa Dalībnieks']);
    // A later plain reception error does not turn the quarantine back into an error.
    notices.recordCase({id:'failed:box1:item1', ref:'box1:item1', title:'Saņemšanas kļūda', detail:'vēlreiz', type:'failed', at:30});
    assert.equal(notices.cases().find(x => x.ref === 'box1:item1').type, 'quarantine');
    // Notices of the same item and kind of trouble: only the newest stays; other kinds and items are kept.
    notices.add({kind:'error', category:'security', id:'n1', ref:'box1:item1', title:'A', at:1});
    notices.add({kind:'error', category:'security', id:'n2', ref:'box1:item1', title:'B', at:2});
    notices.add({kind:'error', category:'error', id:'n3', ref:'box1:item1', title:'C', at:3});
    notices.add({kind:'error', category:'security', id:'n4', ref:'box1:item2', title:'D', at:4});
    notices.add({kind:'remote', category:'submission', id:'n5', ref:'box1:item1', title:'E', at:5});
    assert.deepEqual(plain(notices.read().items.map(x => x.id).sort()), ['n2', 'n3', 'n4', 'n5']);
    // The check outcome is kept; received work closes the record (archive, never deletes evidence).
    notices.checkCase('failed:box1:item1', {status:'no-task', text:'Uzdevums nav šajā ierīcē', at:40});
    c = notices.cases()[0];
    assert.deepEqual([c.lastCheck.status, c.archived, c.history.at(-1).type], ['no-task', false, 'check']);
    notices.checkCase('failed:box1:item1', {status:'saved', text:'Saņemts', ok:true, at:50});
    c = notices.cases()[0];
    assert.deepEqual([c.archived, c.closed, c.history.filter(h => h.type === 'check').length], [true, 'saved', 2]);
    // V5.12.8: a notice is updated in place (read state kept, not new again).
    notices.add({kind:'remote', id:'remote-pending', title:'Gaida: 2', at:60});
    const before = notices.read().items.find(x => x.id === 'remote-pending');
    notices.update('remote-pending', {title:'Gaida: 1', read:true});
    assert.deepEqual([notices.read().items.find(x => x.id === 'remote-pending').title, notices.read().items.filter(x => x.id === 'remote-pending').length, before.at], ['Gaida: 1', 1, notices.read().items.find(x => x.id === 'remote-pending').at]);
    notices.remove('remote-pending');
    // Deleted notices do not come back after a reload (a new read of the same storage).
    notices.dismiss(x => x.id === 'n4');
    assert.equal(noticeStore().notices.read().items.length, 0, 'separate store is empty');
    assert.ok(!JSON.parse(storage.get('route-suite:v1:notices')).items.some(x => x.id === 'n4'));
    notices.add({kind:'error', category:'security', id:'n4', ref:'box1:item2', title:'D', at:4});
    assert.ok(!notices.read().items.some(x => x.id === 'n4'), 'a dismissed notice with the same content stays deleted');

    // 2. Stored notices from V5.12.4–6 (synthetic): a reception error and a «suspicious» notice of the same item
    //    become one notice pointing to one record whose history holds both.
    const legacy = noticeStore();
    legacy.storage.set('route-suite:v1:notices', JSON.stringify({items:[
        {id:'failed:boxL:itemL', kind:'error', category:'security', title:'Aizdomīgs novērtēts ieraksts nav nolasāms', detail:'ID ZZ9QU', href:'#inbox', at:100, read:true},
        {id:'suspicious:itemL', kind:'incident', category:'security', title:'Aizdomīgi attālināti ieraksti: 1', detail:'Dalībnieka ID: ZZ9QU', href:'#inbox', at:99, read:true},
        {id:'remote-pending', kind:'remote', title:'Attālināti darbi gaida: 2', href:'#inbox', at:101, read:true}],
        cases:{'failed:boxL:itemL':{id:'failed:boxL:itemL', type:'failed', title:'Aizdomīgs novērtēts ieraksts nav nolasāms', at:100, archived:false}}}));
    const migrated = legacy.notices.read();
    assert.deepEqual(plain(migrated.items.map(x => x.id)), ['remote-pending', 'failed:boxL:itemL'], 'one notice per item');
    assert.equal(migrated.items[1].href, '#inbox/failed%3AboxL%3AitemL');
    assert.equal(migrated.cases['failed:boxL:itemL'].history.length, 2, 'the suspicious notice is history of the record');
    assert.equal(legacy.notices.targetOf(migrated.items[0]), 'section:pending');
    assert.equal(legacy.notices.targetOf({href:'https://example.test/RouteMaster/routecheck/?activity=a&group=g&task=t&view=review&work=w1'}), 'work:w1');

    // 3. A notice whose object is gone explains why and does not navigate (synthetic master data).
    const store = new Map(Object.entries({
        'master': {activities:[{id:'act1', name:'A', groups:['grp1']}], groups:[{id:'grp1', name:'G'}], people:[], final:{}},
        'assignment:act1:grp1:task1': {task:'task1', title:'K'}, 'results:act1:grp1:task1': {task:'task1', results:[{id:'w1'}]}}));
    const s3 = noticeStore({routeSuite:{read:k => store.get(k) ?? null, suffix:c => c.activity + ':' + c.group}});
    const url = q => 'https://example.test/RouteMaster/routecheck/?' + new URLSearchParams(q);
    assert.equal(s3.notices.staleReason({href:url({activity:'act1', group:'grp1', task:'task1', work:'w1'})}), null);
    assert.match(s3.notices.staleReason({href:url({activity:'act1', group:'grp1', task:'task1', work:'w2'})}), /nav saglabāts rezultātos/);
    assert.match(s3.notices.staleReason({href:url({activity:'act1', group:'grp1', task:'task2', work:'w1'})}), /uzdevums vairs nav piesaistīts/);
    assert.match(s3.notices.staleReason({href:url({activity:'act9', group:'grp1'})}), /Aktivitāte šajā ierīcē vairs nav/);
    assert.match(s3.notices.staleReason({href:'#activities/act1/grp9'}), /Grupa vairs nav/);
    assert.match(s3.notices.staleReason({href:'#inbox/failed%3Ano%3Asuch'}), /izskatīšanas ieraksts/);

    // 4. Master inbox round: a graded entry whose assignment is not on this device is a reception error with a cause
    //    (not «suspicious»), stays on the server, and «Pārbaudīt vēlreiz» returns that cause; a vanished entry says so.
    const {notices:mn} = noticeStore();
    const box = {id:'b0b0b0b0b0b0b0b0b0b0'}, acks = [];
    let items = [{id:'missing', box, text:'submit=fixture-missing', at:5, sha:'abcdefgh123', grade:{pid:'KQ8QU', task:'pub-x'}}];
    const take = async () => Object.assign(items.slice(), {incidents:[], errors:[], failedBoxes:[]});
    const el = () => ({dataset:{}, children:[], classList:{toggle() {}, remove() {}}, append() {}, prepend() {}, remove() {}});
    const ic = vm.createContext({crypto:webcrypto, TextEncoder, TextDecoder, atob, URL, Date, console,
        document:{documentElement:{lang:'lv'}, createElement:el, getElementById:() => null, querySelector:() => null, addEventListener() {}},
        window:{dispatchEvent() {}}, Event:class {}, navigator:{onLine:true}, addEventListener() {}, setTimeout:(f, ms) => ms <= 300 ? f() : 0, setInterval() {}, clearTimeout() {},
        qrSum:v => v.length, routeDev:{log() {}}, routeSuite:{read:() => ({activities:[]})}, routeData:{cards:() => [], deliveries:() => []},
        routeInbox:{live:() => [box], take:() => take(), ack:async (b, ids) => acks.push(...ids)}, routeNotices:mn});
    const ms = read('apps/master/intake.js');
    const fixture = ms.replace('const match = await handler.match(token);', 'const match = token === "fixture-missing" ? undefined : {target:"RouteCheck",title:"Fixture",group:"Audit",activity:"Test"};')
        .replace('await handler.accept(match,token,screen);', '({kind:"submission",name:"Valid",pct:100,submissionId:"w9"});');
    assert.notEqual(fixture, ms);
    vm.runInContext(fixture, ic);
    await vm.runInContext('masterIntake.remote()', ic);
    const rec = mn.cases().find(x => x.ref === box.id + ':missing');
    assert.ok(rec, 'review record for the item');
    assert.equal(rec.type, 'failed');
    assert.match(rec.title, /^Saņemšanas kļūda: ID KQ8QU/);
    assert.doesNotMatch(rec.title + rec.detail, /Aizdomīg/, 'a missing assignment is not called suspicious');
    assert.match(rec.meta.problem, /nav pierādīts viltojums/);
    assert.deepEqual([rec.meta.pid, rec.meta.receipt, rec.meta.graded, rec.meta.code], ['KQ8QU', 'abcdefgh', true, 'no-task']);
    assert.equal(mn.read().items.find(x => x.ref === rec.ref).category, 'error');
    assert.equal(acks.length, 0, 'not acknowledged: the entry stays on the server');
    let out = await vm.runInContext(`masterIntake.retry(${JSON.stringify(rec.id)})`, ic);
    assert.equal(out.status, 'no-task');
    assert.match(out.text, /nav uzdevuma/);
    assert.equal(mn.cases().find(x => x.id === rec.id).lastCheck.status, 'no-task');
    items = [];
    out = await vm.runInContext(`masterIntake.retry(${JSON.stringify(rec.id)})`, ic);
    assert.equal(out.status, 'not-found');
    ic.navigator.onLine = false;
    out = await vm.runInContext(`masterIntake.retry(${JSON.stringify(rec.id)})`, ic);
    assert.equal(out.status, 'offline');
    ic.navigator.onLine = true;
    // V5.12.8: the tools' «entries waiting» notice follows Master: removed once everything waiting was received.
    mn.add({kind:'remote', category:'submission', id:'remote-pending', title:'Attālināti ieraksti gaida saņemšanu: 1', href:'#inbox', target:'section:pending'});
    // The same entry once the assignment is back: saved, acknowledged, record closed.
    items = [{id:'missing', box, text:'submit=fixture-ok', at:5, grade:{pid:'KQ8QU'}}];
    out = await vm.runInContext(`masterIntake.retry(${JSON.stringify(rec.id)})`, ic);
    assert.deepEqual([out.status, out.ok], ['saved', true]);
    assert.ok(acks.includes('missing'));
    assert.equal(mn.cases().find(x => x.id === rec.id).archived, true);
    assert.equal(mn.read().items.find(x => x.title?.startsWith('Jauns darbs'))?.target, 'work:w9', 'the work notice targets the work');
    assert.ok(!mn.read().items.some(x => x.id === 'remote-pending'), 'waiting notice removed after reception');

    // 5. Instructor backup: notices and start lists are included and validated; nothing else changes.
    const bctx = vm.createContext({TextEncoder, crypto:webcrypto, localStorage:{}, routeSuite:{id:x => typeof x === 'string'}, STYLES:[], Object, JSON, Array, Number});
    vm.runInContext(read('apps/master/backup.js') + ';globalThis.b = instructorBackup;', bctx);
    const b = bctx.b;
    b.validate('route-suite:v1:notices', storage.get('route-suite:v1:notices'));
    b.validate('route-suite:v1:starts:act1:grp1:task1', JSON.stringify([{id:'att1', name:'A', at:1}]));
    assert.throws(() => b.validate('route-suite:v1:notices', JSON.stringify({items:'x'})));
    assert.throws(() => b.validate('route-suite:v1:notices', JSON.stringify({items:[], cases:{a:{id:'a', type:'other'}}})));
    assert.throws(() => b.validate('route-suite:v1:starts:act1:grp1:task1', JSON.stringify({})));
    console.log('Passed: V5.12.7 review records per item (history, severity, check outcome), duplicate notices, legacy merge, notification targets and stale reasons, reception error is not forgery, structured retry (no-task / not-found / offline / saved), notices and starts in the backup.');
}
check().catch(e => { console.error(e); process.exitCode = 1; });

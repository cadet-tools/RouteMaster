const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const source = fs.readFileSync(path.join(__dirname, '../apps/family/student-scope.js'), 'utf8');
const storage = () => {
    const m = new Map();
    return {get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null,
        setItem: (k,v) => m.set(k, String(v)), removeItem: k => m.delete(k)};
};
const localStorage = storage(), sessionStorage = storage();
const prefix = 'routemaster:routewrite:v1:';
const task = '#task=synthetic', keys = ['draft:t','lock:t','completion:t','mode:t','inbox:t','student-task'].map(k => prefix + k);
function tab(code) {
    const ctx = vm.createContext({localStorage, sessionStorage: storage(), crypto:webcrypto, TextEncoder,
        location: {search: code ? '?k=' + code : ''}, routePersonalCode: {get: () => code, from: s => s.slice(3)}});
    vm.runInContext(source,ctx);
    return vm.runInContext('routeStudentStorage',ctx);
}
(async () => {
    const a=tab('TESTA234'), b=tab('TESTB234'), shared=tab('');
    const as=await a.forTask(task), bs=await b.forTask(task);
    assert.match(as,/^[a-f0-9]{64}$/); assert.notEqual(as,bs); assert.equal(await a.hashCode('testa234'),as);
    assert.equal(await shared.forTask(task),'');
    for (const k of keys) shared.setItem(k,'legacy');
    a.use(as); b.use(bs);
    for(const k of keys) {
        assert.equal(a.getItem(k),null); a.setItem(k,'first');
        assert.equal(b.getItem(k),null); b.setItem(k,'second');
        assert.equal(shared.getItem(k),'legacy'); assert.equal(a.getItem(k),'first');
    }
    const aPhysical=localStorage.key(keys.length);
    assert.equal(a.eventKey(aPhysical), keys[0]); assert.equal(b.eventKey(aPhysical),null); assert.equal(shared.eventKey(aPhysical),null);
    assert.equal(a.eventKey(keys[0]),null);
    a.setItem(prefix+'sess:attempt-a','session');
    assert.equal(b.getItem(prefix+'sess:attempt-a'),'session','attempt-keyed session remains compatible');
    assert.equal(a.length,keys.length+1); assert.equal(b.length,a.length);
    const reopened=tab('TESTA234'); reopened.use(await reopened.forTask(task)); assert.equal(reopened.getItem(keys[0]),'first');
    b.removeItem(keys[0]); assert.equal(a.getItem(keys[0]),'first'); assert.equal(shared.getItem(keys[0]),'legacy');
    a.remember('#receipt=t',as); assert.equal(await a.forRoute('#receipt=t'),as);
    assert.equal(await b.forRoute('#receipt=t'),bs);
    assert.equal(await shared.forRoute('#receipt=t'),'');
    assert.ok(!Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).some(k=>k.includes('TESTA234')||k.includes('TESTB234')));
    assert.equal(fs.readFileSync(path.join(__dirname,'../routewrite/js/core/student-scope.js'),'utf8'),source,'published helper must match source');
    const tut = vm.createContext({uiText: (x,...v) => typeof x === 'string' ? x : x.reduce((s,n,i)=>s+n+(v[i]??''),''), uiLanguage:'lv', windowOf:()=>false, hasFieldLimits:()=>false});
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../routewrite/js/ui/tutorial.js'),'utf8'),tut);
    const rules=(am,af,rm=1)=>vm.runInContext('tutorialRules('+JSON.stringify({am,af,rm})+')',tut);
    assert.match(rules('codes','now'),/pēc iesniegšanas.*uzreiz/);
    assert.match(rules('codes','end'),/pēc iesniegšanas.*pēc grupas beigām/);
    assert.match(rules('shared','now'),/pēc grupas beigām.*atlikušais laiks.*pēc grupas beigām/);
    assert.match(rules('shared','approve'),/pēc grupas beigām.*atvērs vadītājs/);
    assert.match(rules('','',0),/Parādi iesnieguma QR/);
    console.log('Passed: personal slots, same-link reopen, shared/legacy isolation, storage events, removal, receipt, unchanged attempt-keyed session and source consistency.');
})().catch(err => {console.error(err);process.exitCode=1;});

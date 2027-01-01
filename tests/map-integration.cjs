'use strict';
// Map preparation (docs/MAP-INTEGRATION.md), no browser: map records in the instructor backup, the fixed engine copy,
// and a default build that has no map scripts, engine or switch. Synthetic data only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'route-map-'));

function backup(extra = {}) {
    const store = {};
    const ctx = vm.createContext({ TextEncoder, localStorage: store, STYLES: [['auto']], ...extra });
    vm.runInContext(read('apps/tools/context.js') + read('apps/master/backup.js'), ctx);
    return { store, api: vm.runInContext('instructorBackup', ctx) };
}

async function main() {
    // 1. Backup and Drive use the same list: map records are in it, handoffs and unknown names are not.
    const { store, api } = backup(), prefix = 'route-suite:v1:';
    const project = { schema: 'map.project', v: 1, id: 'map-1' }, published = { schema: 'map.published', v: 1, id: 'pub-1' };
    store[prefix + 'map:map-1'] = JSON.stringify(project);
    store[prefix + 'map-pub:pub-1'] = JSON.stringify(published);
    store[prefix + 'map-handoff:abc'] = '{}';
    store[prefix + 'map-other:abc'] = '{}';
    assert.deepEqual([...api.keys()].sort(), [prefix + 'map-pub:pub-1', prefix + 'map:map-1']);
    assert.equal(api.hasWork(), true, 'a workspace with only maps is not empty');
    const check = (id, value) => () => api.validate(prefix + id, typeof value === 'string' ? value : JSON.stringify(value));
    check('map:map-1', project)();
    check('map-pub:pub-1', published)();
    check('map:map-1', { ...project, v: 10, later: true })();
    for (const [id, value] of [['map:map-2', project], ['map:map-1', published], ['map-pub:pub-1', { ...published, schema: 'map.participant' }],
        ['map:map-1', { ...project, v: '1' }], ['map:map-1', 'null'], ['map:map-1', '{"schema":"map.project","v":1,"id":"map-1","__proto__":{}}'],
        ['map:map-1', { ...project, notes: 'x'.repeat(2e6) }]]) assert.throws(check(id, value), undefined, id);
    const setups = { v: 1, readers: [], presets: [{ id: 'p1', name: 'Mežs', parts: {} }] };
    check('map-setups', setups)(); assert.equal(api.permitted(prefix + 'map-setups'), true); assert.equal(api.permitted(prefix + 'map-handoff:abc'), false);
    for (const bad of [{ v: 1 }, { ...setups, readers: [{ id: '../x' }] }, { ...setups, presets: Array(201).fill(setups.presets[0]) }, 'null']) assert.throws(check('map-setups', bad));
    // RouteMap's own validator decides too, when the build has it.
    const strict = backup({ routeMapStore: { validate() { throw Error('RouteMap'); } } });
    assert.throws(() => strict.api.validate(prefix + 'map:map-1', JSON.stringify(project)), /RouteMap/);

    // 2. Engine: a pinned engine must be the exact file; without a pin the build works with or without one.
    const { readMapEngine } = await import(path.join(root, 'scripts/map-engine.mjs'));
    const lock = path.join(temp, 'lock.json'), file = path.join(temp, 'engine.js'), none = path.join(temp, 'none.js'), code = 'const mapEngine = { version: "1.0.0" };\n';
    fs.writeFileSync(file, code);
    const engine = (version, sha256, source = file) => { fs.writeFileSync(lock, JSON.stringify({ version, sha256 })); return readMapEngine({ file: source, lock }); };
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    assert.equal(await engine(null, null), code);
    assert.equal(await engine(null, null, none), '');
    assert.equal(await engine('1.0.0', hash), code);
    for (const version of ['^1.0.0', 'latest', '1.0']) await assert.rejects(engine(version, hash), /exact/);
    await assert.rejects(engine('1.0.0', '0'.repeat(64)), /differs/);
    await assert.rejects(engine('1.0.0', hash, none), /missing/);
    // A test build with another engine has to ask for it; the pin in the repository itself is complete.
    fs.writeFileSync(lock, JSON.stringify({ version: '1.0.0', sha256: '0'.repeat(64) }));
    assert.equal(await readMapEngine({ file, lock, unpinned: true }), code);
    const pin = JSON.parse(read('engine.lock.json'));
    assert.match(pin.version, /^\d+\.\d+\.\d+$/);
    assert.match(pin.sha256, /^[0-9a-f]{64}$/);

    // 3. The default build: no switch, no engine, and nothing about maps in the participant's tool.
    const site = path.join(temp, 'site'), env = { ...process.env };
    delete env.ROUTE_MAP;
    execFileSync(process.execPath, [path.join(root, 'scripts/build-test-site.mjs'), site], { env });
    assert.ok(!fs.existsSync(path.join(site, 'routemap')));
    assert.ok(!/const ROUTE_MAP\b/.test(fs.readFileSync(path.join(site, 'routecards/js/ui/route-tool.js'), 'utf8')));
    const texts = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? texts(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []);
    for (const file of texts(path.join(site, 'routewrite'))) assert.ok(!/mapLink|routeMapHandoff|routeMapStore|ROUTE_MAP\b/.test(fs.readFileSync(file, 'utf8')), file);
    console.log('map-integration: OK');
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => fs.rmSync(temp, { recursive: true, force: true }));

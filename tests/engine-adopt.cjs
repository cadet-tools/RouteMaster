'use strict';
// The one way to take over an engine version (scripts/engine.mjs, docs/ENGINE.md): the pin moves only when every module passes, the previous
// version comes back with one command, and the RouteDemo board is pinned together with the engine. Runs in a copy with invented engines;
// what the real engine calculates is checked by tests/engine-contract.cjs.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..'), temp = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-adopt-')), dir = path.join(temp, 'repo');
const write = (name, value) => { const to = path.join(dir, name); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, typeof value === 'string' ? value : JSON.stringify(value)); return to; };
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')), sha = text => createHash('sha256').update(text).digest('hex');
const code = (version, more = '') => { const about = { version, instruments: [{ id: 'x', name: { lv: 'Rīks', en: 'Tool' }, icon: '', controls: [] }] };
    return `/*! route-engine ${JSON.stringify(about)} */\nvar mapEngine = { version: '${version}', instruments: ['x'], needed() {} ${more} };\n`; };
// The copy has no node_modules of its own.
const env = { ...process.env, NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter) };
const start = (...args) => { const out = spawnSync(process.execPath, ['scripts/engine.mjs', ...args], { cwd: dir, encoding: 'utf8', timeout: 60000, env }); return { ok: out.status === 0, text: out.stdout + out.stderr }; };

try {
    for (const name of ['engine.mjs', 'map-engine.mjs']) write('scripts/' + name, fs.readFileSync(path.join(root, 'scripts', name), 'utf8'));
    // Small stand-ins for the build and the comparison of calculations: here only the order of things is checked.
    write('scripts/build-test-site.mjs', "import { mkdirSync, writeFileSync } from 'node:fs'; mkdirSync(process.argv[2], { recursive: true }); writeFileSync(process.argv[2] + '/index.html', process.env.ROUTE_DEMO_PACK || 'none');");
    write('tests/engine-contract.cjs', "console.log('engine-contract: OK');");
    write('tests/one.cjs', "const { version } = JSON.parse(/\\{.*\\}/.exec(require('fs').readFileSync(process.env.ROUTE_MAP_ENGINE, 'utf8'))[0]); if (version === '2.0.0') { console.error('does not work with 2.0.0'); process.exit(1); } console.log('one: OK');");
    write('tests/two.cjs', "fetch(process.argv[2]).then(r => r.text()).then(text => console.log('two: ' + text));");
    write('tests/silent.cjs', '');
    write('apps/a/a.js', 'mapEngine.needed();');
    write('engine.modules.json', { sites: { map: { ROUTE_MAP: '1' } }, modules: { A: { code: ['apps/a'], tests: { one: [] } } } });
    const first = code('1.0.0'), old = write('../e1.js', first), next = write('../e11.js', code('1.1.0')), bad = write('../e2.js', code('2.0.0'));
    const lock = { version: '1.0.0', sha256: sha(first) };
    write('engine.lock.json', lock);

    // A module of another branch is one more file; the same name twice is a mistake, not a silent change.
    write('engine.modules/b.json', { modules: { B: { code: [], tests: { two: ['map:url'] } } } });
    let out = start('check', next);
    assert.ok(out.ok && /A: 1 of 1/.test(out.text) && /B: 1 of 1/.test(out.text), out.text);
    assert.deepEqual(read('engine.lock.json'), lock, 'check changes nothing');
    write('engine.modules/c.json', { modules: { A: { code: [], tests: {} } } });
    assert.match(start('check', next).text, /A is already listed/);
    fs.rmSync(path.join(dir, 'engine.modules/c.json'));

    // Refused: a failing module, a missing function, a silent test, no comparison with the pinned engine.
    out = start('adopt', bad, '--current', old);
    assert.ok(!out.ok && /does not work with 2\.0\.0/.test(out.text) && /stays at 1\.0\.0/.test(out.text), out.text);
    write('apps/a/a.js', 'mapEngine.needed(); mapEngine.later();');
    out = start('adopt', next, '--current', old);
    assert.ok(!out.ok && /A needs mapEngine\.later/.test(out.text), out.text);
    write('apps/a/a.js', 'mapEngine.needed();');
    write('engine.modules/c.json', { modules: { C: { code: [], tests: { silent: [] } } } });
    assert.ok(!start('adopt', next, '--current', old).ok, 'a test that says nothing has checked nothing');
    fs.rmSync(path.join(dir, 'engine.modules/c.json'));
    assert.match(start('adopt', next).text, /needs --current/);
    assert.deepEqual(read('engine.lock.json'), lock, 'a refused version changes nothing');

    // Accepted, and back.
    out = start('adopt', next, '--current', old);
    assert.ok(out.ok, out.text);
    assert.deepEqual([read('engine.lock.json').version, read('engine.lock.json').previous], ['1.1.0', lock]);
    assert.ok(start('back').ok);
    assert.deepEqual([read('engine.lock.json').version, read('engine.lock.json').sha256, read('engine.lock.json').previous.version], ['1.0.0', lock.sha256, '1.1.0']);

    // With the RouteDemo board both pins move together, and only with a board of the same engine.
    write('engine.lock.json', lock);
    const before = { bridge: 1, sha256: 'a'.repeat(64) }, after = { bridge: 1, sha256: 'b'.repeat(64) }, board = path.join(temp, 'board');
    write('demo.lock.json', before);
    assert.match(start('adopt', next, '--current', old).text, /--board/);
    write('../board/pack.json', { kind: 'route.demo-pack', engine: '1.0.0', ...after });
    assert.match(start('adopt', next, '--current', old, '--board', board).text, /board has engine 1\.0\.0/);
    assert.deepEqual([read('engine.lock.json'), read('demo.lock.json')], [lock, before]);
    write('../board/pack.json', { kind: 'route.demo-pack', engine: '1.1.0', ...after });
    out = start('adopt', next, '--current', old, '--board', board);
    assert.ok(out.ok, out.text);
    assert.deepEqual([read('engine.lock.json').version, read('demo.lock.json')], ['1.1.0', after]);
    assert.ok(start('back').ok);
    assert.deepEqual([read('engine.lock.json').version, read('demo.lock.json')], ['1.0.0', before]);
    console.log('engine-adopt: OK');
} finally { fs.rmSync(temp, { recursive: true, force: true }); }

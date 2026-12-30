// One way to take over the shared engine, the same in every module and branch (docs/ENGINE.md):
//   node scripts/engine.mjs about <engine.js>                       version, SHA-256, instruments, what the modules use
//   node scripts/engine.mjs check <engine.js> [module or test …]    contract and tests of the modules; changes nothing
//   node scripts/engine.mjs adopt <engine.js> --current <engine.js> check, and only if everything passes a new engine.lock.json
// --current is the pinned engine: the same places, angles, distances and saved instruments have to come out of both (tests/engine-contract.cjs).
// --board is the folder with the RouteDemo board of the same engine; needed only where demo.lock.json exists, and pinned together with it.
//   node scripts/engine.mjs back                                    the previous version from engine.lock.json
// The engine is private: it is never copied into the repository, and only its version, SHA-256 and test results are printed.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { engineAbout, engineModules } from './map-engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), lockFile = join(root, 'engine.lock.json');
const json = async path => JSON.parse(await readFile(path, 'utf8')), lock = await json(lockFile);
const { modules, sites: kinds } = await engineModules(root);
const boardFile = join(root, 'demo.lock.json'), boardPin = await json(boardFile).catch(() => null);
const pin = ({ version, sha256, board }) => ({ version, sha256, ...(board && { board }) });
// The board has its own copy of the engine, so both pins change together, also on the way back.
async function writeLock(now, previous) {
    await writeFile(lockFile, JSON.stringify({ version: now.version, sha256: now.sha256, previous: pin({ ...previous, board: boardPin }) }, null, 2) + '\n');
    if (now.board) await writeFile(boardFile, JSON.stringify(now.board, null, 2) + '\n');
}
const args = process.argv.slice(2), folder = name => { const at = args.indexOf(name); return at < 0 ? null : resolve(args.splice(at, 2)[1] || ''); };
const current = folder('--current'), board = folder('--board'), [action, file, ...only] = args;

if (action === 'back') {
    if (!lock.previous) throw Error('engine.lock.json has no previous version');
    if (boardPin && !lock.previous.board) throw Error('The board of the previous version is not known: return both files with git');
    await writeLock(lock.previous, lock);
    console.log(`Engine ${lock.version} → ${lock.previous.version}. Commit engine.lock.json${lock.previous.board ? ' and demo.lock.json' : ''}.`);
    process.exit();
}
if (!['about', 'check', 'adopt'].includes(action) || !file) { console.error('node scripts/engine.mjs about|check|adopt <engine.js>, or back'); process.exit(2); }

const engine = resolve(file), code = await readFile(engine), sha256 = createHash('sha256').update(code).digest('hex');
const about = engineAbout(code.toString('utf8'));
if (!about) throw Error('This engine does not name its version: 0.40.0 or newer is needed');
let nextBoard = null;
if (boardPin && action !== 'about') {
    if (!board) throw Error('This branch has the RouteDemo board: --board <folder with pack.json> is needed');
    const pack = await json(join(board, 'pack.json'));
    if (pack.engine !== about.version) throw Error(`The board has engine ${pack.engine}, this is ${about.version}: build the board from the same commit`);
    nextBoard = { bridge: pack.bridge, sha256: pack.sha256 };
}
if (current) {
    const old = createHash('sha256').update(await readFile(current)).digest('hex');
    if (![lock.sha256, lock.previous?.sha256].includes(old)) throw Error('--current is neither the pinned nor the previous engine');
} else if (action === 'adopt' && sha256 !== lock.sha256) throw Error('adopt needs --current <the pinned engine.js>, to compare the calculations');
console.log(`Engine ${about.version} · ${sha256}\nInstruments: ${about.instruments.map(({ id, name }) => id + ' (' + name.lv + ')').join(', ')}\nNow pinned: ${lock.version}`);

// What a module calls directly on `mapEngine`. RouteMap Studio names it `engine`, see apps/map/main.js.
async function used(paths) {
    const names = new Set();
    for (const path of paths) for (const entry of await readdir(join(root, path), { recursive: true }).catch(() => [])) {
        if (!entry.endsWith('.js')) continue;
        const text = await readFile(join(root, path, entry), 'utf8');
        for (const [, name] of text.matchAll(path === 'apps/map' ? /\b(?:mapEngine|engine)\??\.(?!js\b)([a-zA-Z]\w*)/g : /\bmapEngine\??\.([a-zA-Z]\w*)/g)) names.add(name);
    }
    return [...names].sort();
}
const needs = Object.fromEntries(await Promise.all(Object.entries(modules).map(async ([name, { code }]) => [name, await used(code)])));
if (action === 'about') { for (const [name, list] of Object.entries(needs)) console.log(`${name}: ${list.join(', ') || '–'}`); process.exit(); }

// Several minutes each: started first, so that nothing waits for them at the end.
const LONG = ['guide', 'write-map-panel', 'activity-modes', 'own-session', 'write-simulation'];
const wanted = name => !only.length || action === 'adopt' || only.includes(name);
const temp = await mkdtemp(join(tmpdir(), 'route-engine-')), servers = [];
let failed = [];
try {
    // 1. Contract: everything the modules call exists, and the file says what the engine is.
    const { chromium } = createRequire(join(root, 'tests/x.cjs'))('playwright');
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined });
    const page = await browser.newPage();
    await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>engine</title>' }));
    await page.goto('http://engine.test/');
    await page.addScriptTag({ content: code.toString('utf8') });
    const has = await page.evaluate(() => ({ version: mapEngine.version, names: Object.keys(mapEngine), ids: mapEngine.instruments }));
    await browser.close();
    if (has.version !== about.version) failed.push('the file names ' + about.version + ', the engine is ' + has.version);
    for (const [name, list] of Object.entries(needs)) for (const x of list) if (!has.names.includes(x)) failed.push(`${name} needs mapEngine.${x}`);
    const same = spawnSync(process.execPath, [join(root, 'tests/engine-contract.cjs'), engine, ...(current ? [current] : [])], { encoding: 'utf8', timeout: 90000 });
    if (same.status !== 0) failed.push('engine-contract: ' + (same.stderr || same.stdout).trim().slice(0, 600)); else console.log(same.stdout.trim());
    console.log(failed.length ? 'Contract: ' + failed.join('; ') : 'Contract: OK');

    // 2. The builds, then every test of the modules, a few at a time.
    if (!failed.length) {
        const env = { ...process.env, ROUTE_MAP_ENGINE_UNPINNED: '1', ROUTE_MAP_ENGINE: engine, ...(board && { ROUTE_DEMO_PACK: board, ROUTE_DEMO_PACK_UNPINNED: '1' }) }, sites = {};
        for (const [name, more] of Object.entries(kinds)) {
            const dir = join(temp, name, 'RouteMaster');
            await mkdir(join(temp, name));
            execFileSync(process.execPath, [join(root, 'scripts/build-test-site.mjs'), dir], { env: { ...env, ...more }, stdio: ['ignore', 'ignore', 'inherit'] });
            sites[name] = { dir, url: await serve(join(temp, name)) + '/RouteMaster/' };
        }
        const queue = Object.entries(modules).flatMap(([module, { tests }]) => Object.entries(tests).map(([test, on]) => ({ module, test, args: on.map(x => { const [site, kind] = x.split(':'); return sites[site][kind]; }) })))
            .filter(({ module, test }) => wanted(module) || wanted(test))
            .sort((a, b) => LONG.includes(b.test) - LONG.includes(a.test));
        const { ROUTE_MAP_ENGINE_UNPINNED, ROUTE_DEMO_PACK_UNPINNED, ROUTE_MAP, ...clean } = env, results = [];
        // A browser test uses more than one core; too many at once only makes them time out.
        const worker = async () => { for (let next; (next = queue.shift());) results.push(await run(next, clean)); };
        await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism() - 1)) }, worker));
        // A failure under load is tried once more alone. It is still named, so that an unsteady test is seen.
        for (const result of results.filter(r => !r.ok)) { const again = await run(result, clean); Object.assign(result, again, { again: true }); }
        for (const name of Object.keys(modules)) {
            const own = results.filter(r => r.module === name);
            if (own.length) console.log(`${name}: ${own.filter(r => r.ok).length} of ${own.length}${own.some(r => r.ok && r.again) ? ' (second try: ' + own.filter(r => r.ok && r.again).map(r => r.test).join(', ') + ')' : ''}`);
        }
        for (const r of results.filter(r => !r.ok)) { failed.push(r.test); console.log(`\n${r.module} · ${r.test} failed:\n${(await readFile(r.log, 'utf8')).split('\n').filter(line => line.length < 400).slice(-25).join('\n')}`); }
        if (!results.length) failed.push('no such module or test');
    }
} finally {
    for (const server of servers) server.close();
    await rm(temp, { recursive: true, force: true });
}

if (failed.length) { console.log(`\nEngine ${about.version} is NOT ready. engine.lock.json stays at ${lock.version}.`); process.exit(1); }
if (action === 'check') console.log(`\nEngine ${about.version}: passed${only.length ? ' (' + only.join(', ') + ')' : ' for all modules'}.`);
else if (sha256 === lock.sha256) console.log('\nThis engine is already pinned.');
else { await writeLock({ version: about.version, sha256, board: nextBoard }, lock); console.log(`\nEngine ${lock.version} → ${about.version}. Commit engine.lock.json${nextBoard ? ' and demo.lock.json' : ''}; «node scripts/engine.mjs back» returns to ${lock.version}.`); }

async function run({ module, test, args }, env) {
    const log = join(temp, test + '.log'), out = createWriteStream(log), began = Date.now();
    // Some tests only export themselves and do nothing when started directly; those get the browser from tests/map-flow.cjs.
    const path = join(root, 'tests', test + '.cjs'), text = await readFile(path, 'utf8'), exported = /^module\.exports = async/m.test(text) && !text.includes('require.main');
    const start = exported ? ['-e', `require('./tests/map-flow.cjs').run(require(${JSON.stringify(path)}))`, test] : [path];
    const child = spawn(process.execPath, [...start, ...args], { env, cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.pipe(out, { end: false }); child.stderr.pipe(out, { end: false });
    const timer = setTimeout(() => child.kill('SIGKILL'), 12 * 60000);
    const status = await new Promise(done => child.on('close', done));
    clearTimeout(timer);
    await new Promise(done => out.end(done));
    // A test that says nothing has checked nothing.
    const ok = status === 0 && (await readFile(log, 'utf8')).trim() !== '';
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${module} · ${test} (${Math.round((Date.now() - began) / 1000)} s)`);
    return { module, test, args, log, ok };
}
async function serve(folder) {
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
    const server = createServer(async (request, answer) => {
        const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
        let full = join(folder, path);
        try {
            if ((await stat(full)).isDirectory()) { if (!path.endsWith('/')) { answer.writeHead(301, { location: path + '/' }).end(); return; } full = join(full, 'index.html'); }
            const body = await readFile(full);
            answer.writeHead(200, { 'content-type': types[extname(full)] || 'application/octet-stream' }).end(body);
        } catch { answer.writeHead(404).end(); }
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    servers.push(server);
    return 'http://127.0.0.1:' + server.address().port;
}

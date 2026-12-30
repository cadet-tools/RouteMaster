// Pārbauda jaunu kopīgā dzinēja versiju ar moduļu testiem un tikai tad to pieņem (docs/ENGINE-UPDATE.md).
//   node scripts/engine-update.mjs <jaunais engine.js> --current <pašreizējais engine.js> [--pin engine.candidate.json] [--modules go,play] [--report <fails.md>] [--accept]
// Bez --accept nekas nemainās. Ar --accept engine.lock.json pārraksta tikai tad, ja izgājuši visi testi; citādi paliek iepriekšējā versija.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2), lockFile = join(root, 'engine.lock.json');
const option = name => { const i = args.indexOf('--' + name); return i < 0 ? null : args[i + 1]; }, accept = args.includes('--accept');
const fresh = args[0] && !args[0].startsWith('--') && resolve(args[0]), current = option('current') && resolve(option('current'));
if (!fresh || !current) throw Error('Lieto: node scripts/engine-update.mjs <jaunais engine.js> --current <pašreizējais engine.js>');
const json = async file => JSON.parse(await readFile(file, 'utf8')), sha = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const lock = await json(lockFile), suites = await json(join(root, 'tests/engine-suites.json')), wanted = option('modules')?.split(',') || Object.keys(suites), newSha = await sha(fresh);
for (const name of wanted) if (!suites[name]) throw Error('Nav moduļa ' + name + ' failā tests/engine-suites.json');
if (accept && wanted.length < Object.keys(suites).length) throw Error('Pieņemt var tikai pēc visu moduļu testiem');
if (await sha(current) !== lock.sha256) throw Error('Pašreizējais dzinējs neatbilst engine.lock.json (' + lock.version + ')');
const pin = option('pin') && await json(resolve(option('pin')));
if (pin && pin.sha256 !== newSha) throw Error('Jaunais dzinējs neatbilst norādītajai kontrolsummai (' + pin.version + ')');

const work = await mkdtemp(join(tmpdir(), 'route-engine-')), servers = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const run = (list, { env = {}, limit = 400 } = {}) => new Promise(done => {
    const at = Date.now(), child = spawn(process.execPath, list, { cwd: root, env: { ...process.env, ...env } }); let text = '', late = false;
    const timer = setTimeout(() => { late = true; child.kill('SIGKILL'); }, limit * 1000);
    child.stdout.on('data', x => { text += x; }); child.stderr.on('data', x => { text += x; });
    child.on('close', code => { clearTimeout(timer); done({ ok: code === 0 && !late, text: late ? text + '\nPārsniegts laiks: ' + limit + ' s' : text, seconds: Math.round((Date.now() - at) / 1000) }); });
});
async function serve(folder) {
    const server = createServer(async (request, response) => {
        let path = decodeURIComponent(request.url.split('?')[0]); if (path.endsWith('/')) path += 'index.html';
        const file = join(folder, path), body = file.startsWith(folder) ? await readFile(file).catch(() => null) : null;
        response.writeHead(body ? 200 : 404, body ? { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' } : {}); response.end(request.method === 'HEAD' ? undefined : body);
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done)); servers.push(server);
    return 'http://127.0.0.1:' + server.address().port + '/RouteMaster/';
}
// Divas būves: parastā ar RoutePlay paraugiem un RouteGo testa vides būve, ko vajag go-demo.
async function build(engine, name) {
    const env = { ROUTE_MAP: '1', ROUTE_MAP_ENGINE: engine, ROUTE_MAP_ENGINE_UNPINNED: '1' }, plain = join(work, name), demo = join(work, name + '-go');
    const all = await Promise.all([run(['scripts/build-test-site.mjs', join(plain, 'RouteMaster')], { env: { ...env, ROUTE_PLAY_DEMO: '1' } }), wanted.includes('go') && run(['test-env/build.mjs', engine], { env: { ...env, TEST_ENV: 'routego', TEST_BUILD_OUT: demo } })]);
    for (const one of all) if (one && !one.ok) throw Error('Būve neizdevās:\n' + one.text.slice(-1500));
    return { folder: join(plain, 'RouteMaster'), plain: await serve(plain), demo: wanted.includes('go') && await serve(join(demo, 'site')) };
}
async function test(name, site) {
    const out = await run(name === 'go-demo' ? ['tests/with-server.cjs', site.demo, 'tests/go-demo.cjs'] : ['tests/' + name + '.cjs', name === 'write-map-panel' ? site.folder : site.plain]);
    // Daži testi, palaisti vieni paši, klusi beidzas bez pārbaudes; tāpēc vajag arī to apstiprinājumu.
    return out.ok && !/\b(ok|passed)\b/i.test(out.text) ? { ...out, ok: false, text: 'Tests neko neapstiprināja' } : out;
}
async function pool(list, size, work) { const queue = [...list]; await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await work(queue.shift()); })); }

const rows = []; let version = pin?.version || '?', problem = '';
try {
    const contract = await run(['tests/engine-contract.cjs', fresh, current]);
    version = /→ (\S+)\)/.exec(contract.text)?.[1] || version; rows.push({ module: 'Visi', name: 'engine-contract', ...contract }); console.log((contract.ok ? '✓' : '✗') + ' engine-contract');
    if (pin && contract.ok && pin.version !== version) throw Error('Dzinējs saka, ka ir ' + version + ', nevis ' + pin.version);
    if (contract.ok) {
        const site = await build(fresh, 'new'), list = wanted.flatMap(m => suites[m].tests.map(name => ({ module: suites[m].title, name })));
        await pool(list, 3, async item => { const row = { ...item, ...await test(item.name, site) }; rows.push(row); console.log((row.ok ? '✓ ' : '✗ ') + row.name + ' ' + row.seconds + ' s'); });
        const failed = rows.filter(r => !r.ok);
        // Vai vaina ir dzinējā: tie paši testi ar pašreizējo versiju. Lēmumu tas nemaina.
        if (failed.length) { const old = await build(current, 'old'); await pool(failed, 3, async row => { row.before = (await test(row.name, old)).ok; }); }
    }
} catch (e) { problem = e.message; } finally { servers.forEach(s => s.close()); await rm(work, { recursive: true, force: true }); }

const good = !problem && rows.every(r => r.ok), first = text => (text.split('\n').find(l => /Error|Timeout|→|Pārsniegts|neapstiprin/.test(l)) || text.split('\n').find(Boolean) || '').trim().slice(0, 200);
if (good && accept) await writeFile(lockFile, '{ "version": "' + version + '", "sha256": "' + newSha + '" }\n');
const report = ['# Dzinējs ' + lock.version + ' → ' + version, '', good ? accept ? '**Pieņemts.** `engine.lock.json` ir jaunā versija.' : '**Saderīgs.** Nekas nav mainīts.' : '**Noraidīts.** Paliek ' + lock.version + '.', '', 'SHA-256: `' + newSha + '`', '', '| Modulis | Tests | Iznākums | Laiks |', '|---|---|---|---|',
    ...rows.map(r => '| ' + r.module + ' | `' + r.name + '` | ' + (r.ok ? 'sekmīgi' : 'nesekmīgi' + (r.before === undefined ? '' : r.before ? '; ar ' + lock.version + ' iziet' : '; tāpat ar ' + lock.version)) + ' | ' + r.seconds + ' s |'),
    ...(problem ? ['', 'Kļūda: ' + problem] : []), ...rows.filter(r => !r.ok).map(r => '\n- `' + r.name + '`: ' + first(r.text).replaceAll('|', '/')), ...rows.filter(r => r.ok && r.name === 'engine-contract' && /^ {2}/m.test(r.text)).map(r => '\n' + r.text.split('\n').filter(l => l.startsWith('  ')).map(l => '- ' + l.trim()).join('\n')), ''].join('\n');
if (option('report')) await writeFile(resolve(option('report')), report);
console.log('\n' + report); process.exit(good ? 0 : 1);

// Vai jauna kopīgā dzinēja versija der mūsu moduļiem (docs/ENGINE-UPDATE.md). Darba kokā neko nemaina, kamēr nav `--accept`.
//   node scripts/engine-check.mjs <izmēģinājuma mape>            mapi izveido privātais v2/scripts/engine-trial.mjs
//   node scripts/engine-check.mjs --engine <engine.js> --board <mape>   abos *.lock.json jau ierakstītā versija (pirms izvietošanas)
// Papildus: --module route-tools,route-demo · --lock <fails vai https adrese> (Studio nostiprinātā versija) · --stable <engine.js>
//           --stable-board <mape> (neizdevušos testu atkārto ar pašreizējo versiju) · --report <fails.md> · --accept
// Katrs modulis savas prasības ieraksta savā failā tests/engine/<modulis>.json, tāpēc zariem nav jālabo viens kopīgs saraksts.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), require = createRequire(import.meta.url);
const args = process.argv.slice(2), VALUES = ['engine', 'board', 'module', 'lock', 'stable', 'stable-board', 'report'], options = {}, folders = [];
for (let i = 0; i < args.length; i++) {
    const name = args[i].startsWith('--') ? args[i].slice(2) : null;
    if (!name) folders.push(args[i]);
    else if (name === 'accept') options.accept = true;
    else if (VALUES.includes(name) && args[i + 1]) options[name] = args[++i];
    else throw Error('Nezināms parametrs ' + args[i]);
}
const json = file => JSON.parse(readFileSync(file, 'utf8')), sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const now = { engine: json(join(root, 'engine.lock.json')), board: json(join(root, 'demo.lock.json')) };

function candidate() {
    if (options.engine) {
        if (!options.board) throw Error('Vajag arī --board');
        if (options.accept) throw Error('--accept vajag izmēģinājuma mapi');
        return { version: now.engine.version, sha256: now.engine.sha256, board: now.board, file: resolve(options.engine), folder: resolve(options.board) };
    }
    if (!folders[0]) throw Error('Vajag izmēģinājuma mapi vai --engine un --board');
    const dir = resolve(folders[0]), trial = json(join(dir, 'trial.json'));
    if (trial.kind !== 'route.engine-trial' || trial.schema !== 1) throw Error('Nezināms izmēģinājuma formāts');
    return { ...trial, file: join(dir, 'engine.js'), folder: join(dir, 'pack') };
}
const next = candidate(), problems = [], notes = [], results = [];
if (sha(next.file) !== next.sha256) throw Error('Dzinēja fails neatbilst norādītajai versijai ' + next.version);
if (options.lock) {
    const pinned = /^https:/.test(options.lock) ? await (await fetch(options.lock)).json() : json(options.lock);
    if (pinned.version !== next.version || pinned.sha256 !== next.sha256) throw Error(`Studio nostiprinātā versija ir ${pinned.version} (${pinned.sha256?.slice(0, 12)}), nevis ${next.version} (${next.sha256.slice(0, 12)})`);
}

const wanted = options.module?.split(','), all = readdirSync(join(root, 'tests/engine')).filter(name => name.endsWith('.json')).map(name => ({ id: name.slice(0, -5), ...json(join(root, 'tests/engine', name)) }));
const modules = all.filter(item => !wanted || wanted.includes(item.id));
if (!modules.length || wanted?.some(id => !all.some(item => item.id === id))) throw Error('Nezināms modulis; ir ' + all.map(item => item.id).join(', '));
for (const { id, module, needs, tests } of modules) if (!module || !Array.isArray(needs) || !tests?.length || !tests.every(test => /^tests\/[\w-]+\.cjs$/.test(test) && existsSync(join(root, test)))) throw Error('Kļūdains tests/engine/' + id + '.json');

// 1. Saskarne: vai viss, ko modulis izsauc, dzinējā ir. To pārbauda pārlūkā, jo dzinējs ir lapas skripts.
async function contract() {
    const browser = await require('playwright').chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined });
    try {
        const page = await browser.newPage(); await page.addScriptTag({ path: next.file });
        const names = [...new Set(modules.flatMap(item => [...item.needs, ...(item.wants || [])]))];
        const got = await page.evaluate(list => ({ version: mapEngine.version, instruments: [...mapEngine.instruments], has: Object.fromEntries(list.map(name => [name, name.split('.').reduce((at, key) => at?.[key], mapEngine) !== undefined])) }), names);
        if (got.version !== next.version) problems.push(`Dzinējs pats sevi sauc par ${got.version}, nevis ${next.version}.`);
        for (const { module, needs, wants = [], instruments } of modules) {
            const lost = needs.filter(name => !got.has[name]), later = wants.filter(name => !got.has[name]);
            if (lost.length) problems.push(`${module}: dzinējā vairs nav ${lost.join(', ')}.`);
            if (later.length) notes.push(`${module}: vēl nav ${later.join(', ')}; strādā iepriekšējais ceļš.`);
            const gone = (instruments || []).filter(id => !got.instruments.includes(id)), added = instruments ? got.instruments.filter(id => !instruments.includes(id)) : [];
            if (gone.length) problems.push(`${module}: dzinējā vairs nav instrumenta ${gone.join(', ')}.`);
            if (added.length) notes.push(`${module}: dzinējā ir jauns instruments ${added.join(', ')}. Modulī tas neparādās, kamēr to apzināti nepievieno.`);
        }
    } finally { await browser.close(); }
}

// 2. Testi notiek repozitorija kopijā, kurā ir jaunās versijas *.lock.json, tāpēc būve pārbauda arī nospiedumus.
function copy() {
    const dir = mkdtempSync(join(tmpdir(), 'engine-check-'));
    for (const file of execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', '-z'], { maxBuffer: 1 << 28 }).toString().split('\0').filter(Boolean)) {
        if (file.startsWith('node_modules/') || !existsSync(join(root, file))) continue;
        mkdirSync(dirname(join(dir, file)), { recursive: true }); cpSync(join(root, file), join(dir, file));
    }
    if (existsSync(join(root, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
    writeLocks(dir);
    return dir;
}
function writeLocks(dir) {
    writeFileSync(join(dir, 'engine.lock.json'), `{ "version": "${next.version}", "sha256": "${next.sha256}" }\n`);
    writeFileSync(join(dir, 'demo.lock.json'), `{ "bridge": ${next.board.bridge}, "sha256": "${next.board.sha256}" }\n`);
}
function run(dir, test, env, engine, board) {
    const started = Date.now(), { ROUTE_MAP_ENGINE_UNPINNED, ROUTE_DEMO_PACK_UNPINNED, ...rest } = process.env;
    const done = spawnSync(process.execPath, [test], { cwd: dir, env: { ...rest, ...env, ROUTE_MAP_ENGINE: engine, ROUTE_DEMO_PACK: board }, encoding: 'utf8', timeout: 20 * 60000, maxBuffer: 1 << 26 });
    const text = ((done.stdout || '') + (done.stderr || '')).trim();
    // Žurnāls ir publisks: no kļūdas ņem tikai īsu tekstu, nevis dzinēja koda rindas.
    const lines = text.split('\n').map(line => line.trim()).filter(line => line && !/^at /.test(line)), wrong = lines.find(line => /Error|Assertion|ir .* vajag/.test(line)) || lines.at(-1) || 'nav izvades';
    const place = /tests\/([\w-]+\.cjs:\d+)/.exec(text)?.[1];
    // Tests, kas dzinēju neatrada, beidzas bez kļūdas; te tas nav sekmīgs.
    const skipped = lines.find(line => /nav pārbaudīt/i.test(line));
    return { ok: done.status === 0 && !skipped, why: (skipped || (place ? place + ' ' : '') + wrong).slice(0, 240), seconds: Math.round((Date.now() - started) / 1000) };
}

await contract();
const dir = copy();
try {
    const ran = new Map();
    for (const item of modules) for (const test of item.tests) {
        const env = item.env || {}, key = test + JSON.stringify(env);
        if (!ran.has(key)) {
            console.log(`${item.module}: ${test}…`);
            const result = run(dir, test, env, next.file, next.folder);
            if (!result.ok && options.stable && options['stable-board']) result.before = run(root, test, env, resolve(options.stable), resolve(options['stable-board'])).ok;
            ran.set(key, result);
        }
        const result = ran.get(key); results.push({ module: item.module, test, ...result });
        if (!result.ok) problems.push(`${item.module}: ${test} neizdevās${result.before === true ? ' (ar iepriekšējo versiju iziet)' : result.before === false ? ' (neizdodas arī ar iepriekšējo versiju)' : ''}: ${result.why}`);
    }
} finally { rmSync(dir, { recursive: true, force: true }); }

const ok = !problems.length, complete = modules.length === all.length;
const report = [`## Dzinējs ${next.version}: ${ok ? 'der' : 'neder'}`, '', `Iepriekšējā versija ${now.engine.version}. SHA-256 \`${next.sha256.slice(0, 12)}…\`${next.commit ? `, commit \`${next.commit.slice(0, 7)}\`` : ''}.`, '',
    '| Modulis | Tests | Iznākums | Laiks |', '|---|---|---|---|', ...results.map(r => `| ${r.module} | \`${r.test}\` | ${r.ok ? 'sekmīgs' : 'neizdevās'} | ${r.seconds} s |`),
    ...(problems.length ? ['', '**Nesaderība:**', '', ...problems.map(text => '- ' + text.replaceAll('|', '\\|'))] : []), ...(notes.length ? ['', '**Piezīmes:**', '', ...notes.map(text => '- ' + text)] : []), ''].join('\n');
if (options.report) writeFileSync(options.report, report);
console.log('\n' + report);
if (!ok) { console.log(options.engine ? 'Versiju neizvieto.' : `Paliek iepriekšējā versija ${now.engine.version}; nekas nav mainīts.`); process.exitCode = 1; }
else if (options.accept) {
    if (!next.board.tested) throw Error('Tāfeles testi izmēģinājumā nav izpildīti (v2/scripts/engine-trial.mjs)');
    if (!complete) throw Error('Pieņemt drīkst tikai pēc visu moduļu pārbaudes, bez --module');
    writeLocks(root);
    console.log(`Pieņemts: engine.lock.json un demo.lock.json tagad ir ${next.version}.`);
} else if (!options.engine) console.log('Nekas nav mainīts. Pieņemšanai atkārto ar --accept (tikai koordinētā posmā ar īpašnieka piekrišanu).');

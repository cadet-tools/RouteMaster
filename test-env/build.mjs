// Builds the test environment into dist-test/ (never committed): node test-env/build.mjs <engine.js>
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), out = process.env.TEST_BUILD_OUT || join(root, 'dist-test'), site = join(out, 'site');
const engine = process.argv[2];
if (!engine) throw Error('Usage: node test-env/build.mjs <engine.js>');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const commit = git('rev-parse', '--short=7', 'HEAD'), count = Number(git('rev-list', '--count', 'HEAD'));
if (git('rev-parse', '--is-shallow-repository') === 'true') throw Error('The version needs the full Git history (fetch-depth: 0)');

const script = await readFile(join(root, 'scripts/build-test-site.mjs'), 'utf8');
const [major, minor, patch] = script.match(/const release = '(\d+\.\d+\.\d+)'/)[1].split('.').map(Number);
const version = [major, minor, patch * 100000 + count].join('.');

// TEST_ENV=routego or routeplay: a module's separate address, always with the built-in server and without V2 (docs/TEST-ENV.md).
const routeGo = process.env.TEST_ENV === 'routego', routePlay = process.env.TEST_ENV === 'routeplay';
const server = routeGo || routePlay ? '' : JSON.parse(await readFile(join(root, 'test-env/server.json'), 'utf8')).url;

await rm(out, { recursive: true, force: true });
await mkdir(site, { recursive: true });
execFileSync(process.execPath, [join(root, 'scripts/build-test-site.mjs'), join(site, 'RouteMaster')], {
    stdio: 'inherit', env: { ...process.env, ROUTE_MAP: '1', ROUTE_MAP_ENGINE: engine, ROUTE_TEST_SITE: '1', ROUTE_TEST_SERVER: server, ROUTE_BUILD_VERSION: version, ...(routePlay && { ROUTE_PLAY_DEMO: '1' }) } });

// Ready-made courses and the simulated GPS (docs/ROUTEGO-STATUS.md, 11) exist only at the RouteGo test address, before the marks below.
if (routeGo) {
    const go = join(site, 'RouteMaster/routego'), run = join(go, 'run/index.html'), page = await readFile(run, 'utf8'), sim = await readFile(join(root, 'test-env/routego/sim.js'), 'utf8');
    if (!page.includes('<script src="kit.js')) throw Error('The participant page has changed: the simulated GPS has no place');
    // Inside the page itself, so that its service worker keeps it for work without internet.
    await writeFile(run, page.replace('<script src="kit.js', () => '<script>' + sim + '</script>\n  <script src="kit.js'));
    await cp(join(root, 'test-env/routego/paraugi'), join(go, 'paraugi'), { recursive: true });
    const index = join(go, 'paraugi/index.html');
    await writeFile(index, (await readFile(index, 'utf8')).replace('<html lang="lv">', '<html lang="lv" data-build="' + version + ' (' + commit + ')">').replace(/((?:src|href)="[^"?#]+\.(?:js|css|svg))"/g, '$1?v=' + version + '"'));
}

// Every page says that it is the test environment. Only a style, so scripts and layout stay as in the public build.
const mark = '<meta name="robots" content="noindex"><style>html::after{content:"TESTA VIDE";position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;padding:0 8px;border-radius:0 0 6px 6px;background:#9a3412;color:#fff;font:700 9px/13px system-ui,sans-serif;letter-spacing:.06em;pointer-events:none}@media print{html::after{display:none}}</style></head>';
for (const entry of await readdir(site, { recursive: true })) {
    if (!entry.endsWith('.html')) continue;
    const path = join(site, entry), html = await readFile(path, 'utf8');
    await writeFile(path, html.replace('</head>', () => mark));
}

// The built-in server keeps e-mails in the test mailbox, so the e-mail settings lead there. Apps Script really sends them.
const master = join(site, 'RouteMaster/index.html');
if (!server) await writeFile(master, (await readFile(master, 'utf8')).replace('</body>', () => `<script>new MutationObserver(() => {
    const status = document.querySelector('#mail-status');
    if (!status || document.querySelector('#test-mailbox')) return;
    const note = document.createElement('p'), link = document.createElement('a');
    note.id = 'test-mailbox'; link.href = '/pasts'; link.target = '_blank'; link.textContent = 'testa pastkastē';
    note.append('Testa vidē vēstules un savienošanas kods ir ', link, ', nevis īstajā e-pastā.'); status.after(note);
}).observe(document.documentElement, { childList: true, subtree: true })</script></body>`));

// Code.gs as a module: the same text, with Google's services as parameters.
const code = await readFile(join(root, 'server/apps-script/Code.gs'), 'utf8');
await writeFile(join(out, 'code-gs.mjs'), 'export function createServer({ SpreadsheetApp, PropertiesService, LockService, CacheService, Utilities, MailApp, ContentService, ScriptApp }) {\n' +
    code + '\nreturn { doGet, doPost, install, cleanup };\n}\n');

const lock = JSON.parse(await readFile(join(root, 'engine.lock.json'), 'utf8'));
await writeFile(join(site, 'versija.json'), JSON.stringify({ version, commit, engine: lock.version, built: new Date().toISOString() }));
await writeFile(join(site, 'index.html'), (await readFile(join(root, routeGo || routePlay ? 'test-env/' + process.env.TEST_ENV + '/start.html' : 'test-env/start.html'), 'utf8')));
console.log('Test environment ' + version + ' (' + commit + '), engine ' + lock.version);

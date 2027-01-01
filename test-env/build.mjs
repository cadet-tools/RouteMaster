// Builds the test environment into dist-test/ (never committed): node test-env/build.mjs <engine.js>
// TEST_ENV=lab: the separate RouteLab address, without the board. TEST_ENV=demo: the separate RouteTools and RouteDemo address (docs/TEST-ENV.md), with ROUTE_DEMO_PACK=<folder of test-env/demo/pack.mjs>.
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

// TEST_ENV: a separate address, always with the built-in server (docs/TEST-ENV.md): one module (routego, routeplay, demo, lab) or integration, which has all of them.
const which = process.env.TEST_ENV || '', every = which === 'integration', routeGo = which === 'routego', routePlay = every || which === 'routeplay', demo = every || which === 'demo', lab = every || which === 'lab';
if (demo && !process.env.ROUTE_DEMO_PACK) throw Error('TEST_ENV=' + which + ' needs ROUTE_DEMO_PACK');
const server = which ? '' : JSON.parse(await readFile(join(root, 'test-env/server.json'), 'utf8')).url;

// The joint address has its own Google project, never the public one: otherwise test records would meet real ones in one Drive folder.
const publicClient = (await readFile(join(root, 'baseline/routecheck/js/core/cloud-config.js'), 'utf8')).match(/'([\w.-]+\.apps\.googleusercontent\.com)'/)[1];
const google = every ? JSON.parse(await readFile(join(root, 'test-env/integration/google-client.json'), 'utf8')).clientId : undefined;
if (google !== undefined && (typeof google !== 'string' || google.split('-')[0] === publicClient.split('-')[0])) throw Error('The joint address needs a client of a separate Google project');

await rm(out, { recursive: true, force: true });
await mkdir(site, { recursive: true });
execFileSync(process.execPath, [join(root, 'scripts/build-test-site.mjs'), join(site, 'RouteMaster')], {
    stdio: 'inherit', env: { ...process.env, ROUTE_MAP: '1', ROUTE_MAP_ENGINE: engine, ROUTE_TEST_SITE: '1', ROUTE_TEST_SERVER: server, ROUTE_BUILD_VERSION: version, ...(routeGo && { ROUTE_GO_DEMO: '1', ROUTE_BUILD_COMMIT: commit }), ...(routePlay && { ROUTE_PLAY_DEMO: '1' }), ...((demo || lab) && { ROUTE_TOOLS_DEMO: '1' }), ...(lab && { ROUTE_LAB: '1' }), ...(google !== undefined && { ROUTE_GOOGLE_CLIENT_ID: google }) } });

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
await writeFile(join(site, 'versija.json'), JSON.stringify({ version, commit, engine: lock.version, engineSha256: lock.sha256, built: new Date().toISOString() }));
await writeFile(join(site, 'index.html'), (await readFile(join(root, which && which !== 'routeplay' ? 'test-env/' + which + '/start.html' : 'test-env/start.html'), 'utf8')));
console.log('Test environment ' + version + ' (' + commit + '), engine ' + lock.version);

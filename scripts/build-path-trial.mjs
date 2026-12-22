// Visa ceļa izmēģinājums mapē, ko Windows datorā palaiž ar «Palaist.bat»: RouteMap → RouteCards → RouteWrite → RouteCheck → RouteMaster.
// node scripts/build-path-trial.mjs <engine.js> <jauna mape>
// Izvadē ir privātais dzinējs, tāpēc to nedrīkst ievietot šajā repozitorijā vai publicēt.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
const [engine, out] = process.argv.slice(2), here = import.meta.dirname, root = path.join(here, '..');
const stop = text => { console.error(text); process.exit(1); };
if (!engine || !out) stop('Lietošana: node scripts/build-path-trial.mjs <engine.js> <jauna mape>');
if (!path.relative(root, path.resolve(out)).startsWith('..')) stop('Izvadei jābūt ārpus repozitorija: tajā ir privātais dzinējs.');
if (existsSync(out)) stop('Mape jau ir: ' + out);
mkdirSync(out, { recursive: true });
const built = spawnSync(process.execPath, [path.join(here, 'build-test-site.mjs'), path.join(path.resolve(out), 'RouteMaster')], { stdio: 'inherit', env: { ...process.env, ROUTE_MAP: '1', ROUTE_MAP_ENGINE: path.resolve(engine) } });
if (built.status) process.exit(built.status);
// Windows: CRLF rindas un BOM, lai Notepad un PowerShell 5.1 tekstu nolasa pareizi.
for (const name of ['Palaist.bat', 'serveris.ps1', 'LASI-MANI.txt']) {
    const text = readFileSync(path.join(here, 'path-trial', name), 'utf8').replace(/\r?\n/g, '\r\n');
    writeFileSync(path.join(out, name), (name.endsWith('.txt') ? '\ufeff' : '') + text);
}

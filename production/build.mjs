// Builds the public version into dist-production/ (never committed): node production/build.mjs <engine.js>
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), out = join(root, 'dist-production'), engine = process.argv[2];
if (!engine) throw Error('Usage: node production/build.mjs <engine.js>');
// Nothing set for the test environment may reach the public build.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('ROUTE_')));
await rm(out, { recursive: true, force: true });
execFileSync(process.execPath, [join(root, 'scripts/build-test-site.mjs'), out], { stdio: 'inherit', env: { ...env, ROUTE_MAP: '1', ROUTE_MAP_ENGINE: engine } });

const script = await readFile(join(root, 'scripts/build-test-site.mjs'), 'utf8');
const version = script.match(/const release = '(\d+\.\d+\.\d+)'/)[1], server = script.match(/const publicServer = '([^']+)'/)[1];
const testServer = JSON.parse(await readFile(join(root, 'test-env/server.json'), 'utf8')).url;
const family = await readFile(join(out, 'family.js'), 'utf8');
assert.ok(family.includes('const ROUTE_SHORTCODE_URL = ' + JSON.stringify(server)), 'the public server');
for (const file of await readdir(out, { recursive: true })) if (/\.(js|html)$/.test(file)) {
    const text = await readFile(join(out, file), 'utf8');
    assert.ok(!text.includes('const ROUTE_TEST_SITE') && !text.includes('TESTA VIDE') && !(testServer && text.includes(testServer)), 'test environment left in ' + file);
}
const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
await writeFile(join(out, 'versija.json'), JSON.stringify({ version, commit, engine: JSON.parse(await readFile(join(root, 'engine.lock.json'), 'utf8')).version }));
console.log('RouteMaster ' + version + ' (' + commit + ')');

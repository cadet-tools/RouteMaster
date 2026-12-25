// Checks the published version against the build beside it: node production/smoke.mjs <address>. Changes nothing online.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const site = process.argv[2].replace(/\/$/, ''), folder = new URL('../dist-production/', import.meta.url);
const ask = path => fetch(site + path, { redirect: 'manual', cache: 'no-store' });
const wanted = JSON.parse(await readFile(new URL('versija.json', folder), 'utf8'));
// A new version takes a while to reach every Cloudflare server: five right answers in a row, at most about three minutes.
let last = '';
for (let good = 0, tries = 0; good < 5; tries++) {
    const answer = await ask('/versija.json').catch(error => ({ status: error.name, text: () => '' }));
    last = answer.status + ' ' + (await answer.text()).slice(0, 200);
    good = last === '200 ' + JSON.stringify(wanted) ? good + 1 : 0;
    assert.ok(tries < 90, 'the new version is not online: ' + last);
    await new Promise(done => setTimeout(done, good ? 200 : 2000));
}
const files = (await readdir(folder, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => (f.parentPath + '/' + f.name).split('/dist-production/')[1].replace(/^\/+/, ''));
assert.ok(files.length > 300, 'the build is complete');
for (let i = 0; i < files.length; i += 20) await Promise.all(files.slice(i, i + 20).map(async path => {
    const answer = await ask('/' + path.split('/').map(encodeURIComponent).join('/'));
    assert.equal(answer.status, 200, path);
    assert.ok(Buffer.from(await answer.arrayBuffer()).equals(await readFile(new URL(path, folder))), path + ' differs from the build');
}));
for (const path of ['/', '/routemap/', '/routecards/', '/routecheck/', '/routewrite/']) {
    const page = await ask(path);
    assert.equal(page.status, 200, path);
    assert.match(page.headers.get('content-type') || '', /text\/html/, path);
    assert.equal(await page.text(), await readFile(new URL('.' + path + 'index.html', folder), 'utf8'), path);
}
for (const [path, to] of [['/routewrite?c=ABC23', '/routewrite/?c=ABC23'], ['/RouteMaster/', '/'], ['/RouteMaster/routewrite/?c=ABC23', '/routewrite/?c=ABC23']]) {
    const answer = await ask(path);
    assert.deepEqual([answer.status, new URL(answer.headers.get('location'), site).href], [302, site + to], path);
}
assert.equal((await ask('/nav-tadas-lapas')).status, 404);
if (site.startsWith('https:')) {
    const plain = await fetch(site.replace('https:', 'http:') + '/', { redirect: 'manual' });
    assert.ok([301, 308].includes(plain.status) && plain.headers.get('location').startsWith(site), 'only https');
    // The public Apps Script server is deployed by the owner. Only its version is read.
    const url = (await readFile(new URL('family.js', folder), 'utf8')).match(/const ROUTE_SHORTCODE_URL = "([^"]+)"/)[1], info = await (await fetch(url)).json();
    const newest = Number((await readFile(new URL('../server/apps-script/Code.gs', import.meta.url), 'utf8')).match(/var VERSION = (\d+)/)[1]);
    assert.ok(info.service === 'route-shortcode' && info.version >= 10, 'Apps Script: ' + JSON.stringify(info));
    console.log((info.version < newest ? '::warning::' : '') + 'Public Apps Script version ' + info.version + ', newest ' + newest);
}
console.log(files.length + ' files are the same as in the build. RouteMaster ' + wanted.version + ' (' + wanted.commit + ') works at ' + site);

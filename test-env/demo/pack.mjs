// Fetches the RouteDemo board from its private Cloudflare storage, where the private repository puts every build.
//   node test-env/demo/pack.mjs <new folder>
// Pinned by demo.lock.json; scripts/demo-pack.mjs checks every file again during the build. Never print, commit or keep it as an Actions artifact.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { gunzipSync } from 'node:zlib';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env, out = process.argv[2];
if (!token || !account || !out) throw Error('CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and a folder are needed');
const { sha256 } = JSON.parse(await readFile(new URL('../../demo.lock.json', import.meta.url), 'utf8'));
const get = async path => {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces${path}`, { headers: { authorization: 'Bearer ' + token } });
    if (response.status === 404) return null;
    if (!response.ok) throw Error('Cloudflare storage: HTTP ' + response.status);
    return response;
};
// The private repository builds at the same time as this one, so the newest pack may still be on its way.
let answer = null;
for (let tries = 0; !answer && tries < 20; tries++) {
    if (tries) await new Promise(done => setTimeout(done, 15000));
    const store = (await (await get('?per_page=100')).json()).result.find(item => item.title === 'route-demo-pack');
    answer = store && await get(`/${store.id}/values/${sha256}`);
}
if (!answer) throw Error('The board from demo.lock.json is not in the storage: push it in the private repository first');
const files = JSON.parse(gunzipSync(Buffer.from(await answer.arrayBuffer())));
for (const [name, content] of Object.entries(files)) {
    if (normalize(name).startsWith('..')) throw Error('Unexpected file name');
    await mkdir(dirname(join(out, name)), { recursive: true });
    await writeFile(join(out, name), Buffer.from(content, 'base64'));
}
console.log('RouteDemo board ' + sha256.slice(0, 12) + ' ready');

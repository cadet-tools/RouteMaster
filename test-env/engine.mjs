// Fetches the pinned map engine from the private Cloudflare storage, where the private repository puts every build.
//   node test-env/engine.mjs <new file> [engine.candidate.json]
// The file is checked against engine.lock.json, or against the candidate that is only being tested (docs/ENGINE-UPDATE.md). It must never be printed, committed or kept as an Actions artifact.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
if (!token || !account) throw Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are needed');
const pin = process.argv[3] || 'engine.lock.json', lock = JSON.parse(await readFile(new URL('../' + pin, import.meta.url), 'utf8'));
const get = async path => {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces${path}`, { headers: { authorization: 'Bearer ' + token } });
    if (response.status === 404) return null;
    if (!response.ok) throw Error('Cloudflare storage: HTTP ' + response.status);
    return response;
};
const { result } = await (await get('?per_page=100')).json();
const store = result.find(item => item.title === 'route-map-engine');
if (!store) throw Error('No engine storage yet: run the test environment workflow in the private engine repository first');
const response = await get(`/${store.id}/values/${lock.sha256}`);
if (!response) throw Error(`Engine ${lock.version} from ${pin} is not in the storage: push it in the private engine repository first`);
const code = Buffer.from(await response.arrayBuffer());
if (createHash('sha256').update(code).digest('hex') !== lock.sha256) throw Error('The stored engine differs from ' + pin);
await writeFile(process.argv[2], code);
console.log('Engine ' + lock.version + ' ready');

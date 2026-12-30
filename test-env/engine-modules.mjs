// Which modules have to be tested before this deployment, as one JSON line for the workflow: all of engine.modules.json when the running
// test environment has another engine than engine.lock.json, none when it is the same. If the environment cannot be asked, all.
//   TEST_PHRASE=… node test-env/engine-modules.mjs <address>
import { readFile } from 'node:fs/promises';

const read = async name => JSON.parse(await readFile(new URL('../' + name, import.meta.url), 'utf8'));
const [lock, { modules }] = [await read('engine.lock.json'), await read('engine.modules.json')], site = process.argv[2].replace(/\/$/, '');
const running = await (async () => {
    const entered = await fetch(site + '/ieeja', { method: 'POST', body: JSON.stringify({ phrase: process.env.TEST_PHRASE }) });
    const answer = await fetch(site + '/versija.json', { headers: { cookie: entered.headers.get('set-cookie').split(';')[0] }, redirect: 'manual' });
    return (await answer.json()).engineSha256;
})().catch(() => null);
console.log(JSON.stringify(running === lock.sha256 ? [] : Object.keys(modules).filter(name => Object.keys(modules[name].tests).length)));

// The RouteDemo board (docs/ROUTEDEMO-ROUTETOOLS.md): a finished folder built in a private repository from the Virtual Compass V2 code.
// Like the map engine it is never committed here; ROUTE_DEMO_PACK names the folder and demo.lock.json pins it.
// Returns the list of files, or null when this build has no board. ROUTE_DEMO_PACK_UNPINNED=1 allows another pack in a local test build.
// The board has its own copy of the shared engine, so both locks change together (docs/ENGINE.md, «RouteDemo tāfele»):
//   node scripts/demo-pack.mjs adopt <folder>   after `engine.mjs adopt`: a board with exactly the pinned engine into demo.lock.json
//   node scripts/demo-pack.mjs back             after `engine.mjs back`: the previous board
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = content => createHash('sha256').update(content).digest('hex');
export async function readDemoPack({ dir, lock, engine, unpinned = false }) {
    if (!dir) return null;
    const pin = JSON.parse(await readFile(lock, 'utf8')), pack = JSON.parse(await readFile(join(dir, 'pack.json'), 'utf8'));
    if (pack.kind !== 'route.demo-pack' || pack.schema !== 1 || pack.bridge !== pin.bridge) throw Error('RouteDemo board: unknown pack format');
    const files = (await readdir(dir, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile())
        .map(entry => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/')).filter(name => name !== 'pack.json').sort();
    const total = sha((await Promise.all(files.map(async name => name + ':' + sha(await readFile(join(dir, name)))))).join('\n'));
    if (total !== pack.sha256) throw Error('RouteDemo board: files differ from pack.json');
    if (unpinned) console.warn('RouteDemo board is not pinned: test build only.');
    else if (total !== pin.sha256) throw Error('RouteDemo board differs from demo.lock.json');
    // One engine for the whole site: the board has its own bundled copy, so its version has to be the one of this build.
    if (pack.engine !== engine) throw Error('RouteDemo board has map engine ' + pack.engine + ', the build has ' + engine);
    return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const file = name => new URL('../' + name, import.meta.url), json = async name => JSON.parse(await readFile(file(name), 'utf8'));
    const [action, dir] = process.argv.slice(2), lock = await json('demo.lock.json'), { version } = await json('engine.lock.json'), pin = ({ bridge, engine, sha256 }) => ({ bridge, engine, sha256 });
    const write = (now, previous) => writeFile(file('demo.lock.json'), JSON.stringify({ ...pin(now), previous: pin(previous) }, null, 2) + '\n');
    if (action === 'adopt' && dir) {
        const pack = JSON.parse(await readFile(join(dir, 'pack.json'), 'utf8'));
        await readDemoPack({ dir, lock: file('demo.lock.json'), engine: version, unpinned: true });
        if (pack.sha256 === lock.sha256) console.log('This board is already pinned.'); else { await write(pack, lock); console.log(`Board ${pack.sha256.slice(0, 12)} with engine ${pack.engine}. Commit demo.lock.json together with engine.lock.json.`); }
    } else if (action === 'back') {
        if (lock.previous?.engine !== version) throw Error(`The previous board has engine ${lock.previous?.engine}, engine.lock.json has ${version}: first node scripts/engine.mjs back`);
        await write(lock.previous, lock); console.log(`Board with engine ${lock.previous.engine}. Commit demo.lock.json together with engine.lock.json.`);
    } else { console.error('node scripts/demo-pack.mjs adopt <folder>, or back'); process.exitCode = 2; }
}

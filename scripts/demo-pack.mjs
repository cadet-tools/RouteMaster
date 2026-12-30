// The RouteDemo board (docs/ROUTEDEMO-ROUTETOOLS.md): a finished folder built in a private repository from the Virtual Compass V2 code.
// Like the map engine it is never committed here; ROUTE_DEMO_PACK names the folder and demo.lock.json pins it.
// Returns the list of files, or null when this build has no board. ROUTE_DEMO_PACK_UNPINNED=1 allows another pack in a local test build.
// The board has its own copy of the shared engine, so `engine.mjs adopt|back … --board <folder>` changes both locks together (docs/ENGINE.md).
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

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

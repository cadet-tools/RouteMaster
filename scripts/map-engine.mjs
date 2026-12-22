// The shared map engine (docs/MAP-INTEGRATION.md): one classic script, engine.js, with the global `mapEngine`.
// It is built in its own private repository and is never committed here, so the build takes it from ROUTE_MAP_ENGINE.
// engine.lock.json pins the version and SHA-256; a different file fails the build. While nothing is pinned
// (version null) any engine is accepted, for test builds only.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

// Returns the engine code, or '' when this build has no engine file.
export async function readMapEngine({ file, lock }) {
    const { version, sha256 } = JSON.parse(await readFile(lock, 'utf8'));
    if (version !== null && !/^\d+\.\d+\.\d+$/.test(version)) throw Error('Map engine version must be exact: ' + version);
    if (!file || !existsSync(file)) {
        if (version !== null) throw Error('Map engine ' + version + ' is pinned, but its file is missing');
        return '';
    }
    const code = await readFile(file);
    if (version === null) console.warn('Map engine is not pinned: test build only.');
    else if (createHash('sha256').update(code).digest('hex') !== sha256) throw Error('Map engine differs from engine.lock.json (' + version + ')');
    return code.toString('utf8');
}

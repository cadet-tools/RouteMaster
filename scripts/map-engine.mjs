// The shared map engine (docs/MAP-INTEGRATION.md): one classic script, engine.js, with the global `mapEngine`.
// It is built in its own private repository and is never committed here, so the build takes it from ROUTE_MAP_ENGINE.
// engine.lock.json pins the version and SHA-256; a different file fails the build. Only a test build may use another
// engine or the stand-in, and it has to say so: ROUTE_MAP_ENGINE_UNPINNED=1 (or nothing is pinned, version null).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

// Returns the engine code, or '' when this build has no engine file.
export async function readMapEngine({ file, lock, unpinned = false }) {
    const pin = JSON.parse(await readFile(lock, 'utf8')), version = unpinned ? null : pin.version;
    if (version !== null && !/^\d+\.\d+\.\d+$/.test(version)) throw Error('Map engine version must be exact: ' + version);
    if (!file || !existsSync(file)) {
        if (version !== null) throw Error('Map engine ' + version + ' is pinned, but its file is missing');
        return '';
    }
    const code = await readFile(file);
    if (version === null) console.warn('Map engine is not pinned: test build only.');
    else if (createHash('sha256').update(code).digest('hex') !== pin.sha256) throw Error('Map engine differs from engine.lock.json (' + version + ')');
    return code.toString('utf8');
}

// What the engine says about itself in its first line, without running it: { version, instruments: [{ id, name, icon, controls }] }.
// null for the stand-in and for engines before 0.40.0.
export function engineAbout(code) {
    const line = /^\/\*! route-engine (\{.*\}) \*\/\r?\n/.exec(code);
    return line ? JSON.parse(line[1]) : null;
}
// The one list of instruments for RouteCards (the leader's choice) and RouteWrite, as a script line. A new instrument of the engine comes into the
// leader's choice by itself, switched off: only what the leader ticks reaches a participant.
export function instrumentsScript(code) {
    const list = engineAbout(code)?.instruments;
    return list ? 'const ROUTE_INSTRUMENTS = ' + JSON.stringify(list.map(({ id, name, icon }) => ({ id, lv: name.lv, en: name.en, icon }))).replace(/</g, '\\u003c') + ';\n' : '';
}

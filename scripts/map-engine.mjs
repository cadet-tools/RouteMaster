// The shared map engine (docs/MAP-INTEGRATION.md): one classic script, engine.js, with the global `mapEngine`.
// It is built in its own private repository and is never committed here, so the build takes it from ROUTE_MAP_ENGINE.
// engine.lock.json pins the version and SHA-256; a different file fails the build. Only a test build may use another
// engine or the stand-in, and it has to say so: ROUTE_MAP_ENGINE_UNPINNED=1 (or nothing is pinned, version null).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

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
// Which module uses the engine where, and which tests it has to pass: engine.modules.json, and in engine.modules/ one file of the same
// shape for each module that another branch adds, so that branches do not edit the same lines (docs/ENGINE.md).
export async function engineModules(root) {
    const { modules, sites } = JSON.parse(await readFile(join(root, 'engine.modules.json'), 'utf8')), folder = join(root, 'engine.modules');
    for (const name of (await readdir(folder).catch(() => [])).filter(x => x.endsWith('.json')).sort()) {
        const more = JSON.parse(await readFile(join(folder, name), 'utf8'));
        for (const [all, own] of [[modules, more.modules], [sites, more.sites]]) for (const [key, value] of Object.entries(own || {})) {
            if (all[key]) throw Error(`engine.modules/${name}: ${key} is already listed`);
            all[key] = value;
        }
    }
    return { modules, sites };
}

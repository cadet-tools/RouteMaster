// Dzinēja koordinātu kodols no privātā repozitorija kopijas; šeit to nekopē. Versijai jābūt tai, kas ir engine.lock.json.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function loadGeo(folder) {
    const dir = resolve(folder), { version } = JSON.parse(readFileSync(dir + '/package.json', 'utf8')), lock = JSON.parse(readFileSync(new URL('../../engine.lock.json', import.meta.url), 'utf8')).version;
    if (version !== lock) throw Error(`Dzinējs ir ${version}, bet engine.lock.json prasa ${lock}`);
    const { createGeo } = await import(pathToFileURL(dir + '/geo/index.js'));
    return createGeo({ proj4: createRequire(dir + '/package.json')('proj4') });
}

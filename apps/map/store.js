// Ielādē pēc handoff.js un model.js.
// RouteMap bibliotēka: projekti un nemaināmas publicētās versijas. Glabātuvi iedod no ārpuses (localStorage saskarne),
// tāpēc to pašu kodu var pārbaudīt bez pārlūka un priekšskatījums neaiztiek īstos vadītāja datus.
const routeMapStore = (model => {
const PREFIX = 'route-suite:v1:';
const create = ({ storage, prefix = PREFIX, now = () => new Date().toISOString(), newId, validateProject = model.validateProject }) => {
    const { MapError, copy } = model;
    const fail = (code, detail) => { throw new MapError(code, detail); };
    const PROJECT = prefix + 'map:', PUBLISHED = prefix + 'map-pub:';
    const makeId = newId || (kind => kind + '-' + [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join(''));

    function write(key, value) {
        try { storage.setItem(key, JSON.stringify(value)); }
        catch { fail('storage-full'); } // setItem neizdodas pilnībā: iepriekšējā vērtība paliek
    }
    const keys = start => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(k => k.startsWith(start));
    // Nederīgu vai jaunākas programmas ierakstu parāda, bet nekad nepārraksta un neizdzēš klusām.
    function inspect(key, start, validate) {
        const id = key.slice(start.length), raw = storage.getItem(key);
        let value = null;
        try {
            value = model.parse(raw);
            validate(value);
            if (value.id !== id) fail('invalid', 'id');
            return { id, state: 'ok', value };
        } catch (e) {
            if (!(e instanceof MapError)) throw e;
            return { id, state: e.code === 'newer' ? 'newer' : 'damaged', value: null, name: typeof value?.name === 'string' ? value.name.slice(0, 120) : '', detail: e.detail };
        }
    }
    function get(id) {
        if (!model.isId(id) || storage.getItem(PROJECT + id) === null) fail('missing');
        const entry = inspect(PROJECT + id, PROJECT, validateProject);
        if (entry.state !== 'ok') fail(entry.state, entry.detail);
        return entry.value;
    }
    function add(project) {
        validateProject(project);
        if (storage.getItem(PROJECT + project.id) !== null) fail('exists');
        write(PROJECT + project.id, project);
        return copy(project);
    }
    const list = () => keys(PROJECT).map(key => inspect(key, PROJECT, validateProject))
        .sort((a, b) => (b.value?.updated || '').localeCompare(a.value?.updated || '') || a.id.localeCompare(b.id));
    const create = ({ name, source }) => add(model.blankProject({ id: makeId('map'), name, source, now: now() }));
    // Saglabā tikai virs tās redakcijas, no kuras sākta rediģēšana: otra cilne nevar klusi pārrakstīt darbu.
    // Divas ierīces var nonākt pie viena redakcijas numura ar atšķirīgu saturu, tāpēc pēc sinhronizācijas salīdzina arī laiku.
    function save(project) {
        const stored = get(project.id);
        if (stored.revision !== project.revision || stored.updated !== project.updated) fail('conflict', String(stored.revision));
        const changed = !model.sameContent(stored, project);
        const next = { ...model.tidy(copy(project)), status: stored.status, created: stored.created, copiedFrom: stored.copiedFrom,
            revision: stored.revision + (changed ? 1 : 0), updated: changed ? now() : stored.updated };
        validateProject(next);
        if (JSON.stringify(next) !== JSON.stringify(stored)) write(PROJECT + next.id, next);
        return copy(next);
    }
    function copyOf(from, name, copiedFrom) {
        const at = now();
        return add({ ...copy(from), id: makeId('map'), name: name.trim(), status: 'active', revision: 1, created: at, updated: at, copiedFrom });
    }
    const duplicate = (id, name) => copyOf(get(id), name, id);
    // Fails no citas ierīces: ja tāda karte te jau ir, izveido kopiju, nevis pārraksta esošo.
    function importProject(project) {
        validateProject(project);
        return storage.getItem(PROJECT + project.id) === null ? add(project) : copyOf(project, project.name, project.id);
    }
    function setStatus(id, status) {
        const next = { ...get(id), status };
        validateProject(next);
        write(PROJECT + id, next);
        return next;
    }
    const allVersions = () => keys(PUBLISHED).map(key => inspect(key, PUBLISHED, model.validatePublished));
    function version(id) {
        if (!model.isId(id) || storage.getItem(PUBLISHED + id) === null) fail('missing');
        const entry = inspect(PUBLISHED + id, PUBLISHED, model.validatePublished);
        if (entry.state !== 'ok') fail(entry.state, entry.detail);
        return entry.value;
    }
    const versions = projectId => allVersions().filter(e => e.state === 'ok' && e.value.projectId === projectId).map(e => e.value).sort((a, b) => b.number - a.number);
    // Bojātās vai jaunākas versijas nevar piesaistīt projektam, tāpēc tās uzskaita atsevišķi.
    const unreadableVersions = () => allVersions().filter(e => e.state !== 'ok');
    function publish(id, { engine = null, participantSha256 = null } = {}) {
        const project = get(id);
        if (project.status !== 'active') fail('archived');
        const latest = versions(id)[0];
        if (latest?.projectRevision === project.revision) fail('unchanged', String(latest.number));
        const version = model.publishedFrom(project, { id: makeId('pub'), number: (latest?.number || 0) + 1, now: now(), engine, participantSha256 });
        if (storage.getItem(PUBLISHED + version.id) !== null) fail('exists');
        write(PUBLISHED + version.id, version);
        return version;
    }
    // Atgriešanās pie versijas ir jauns projekts. Ne esošais projekts, ne versija nemainās.
    function fromVersion(publishedId, name) {
        const { snapshot, projectId } = version(publishedId);
        return copyOf({ schema: 'map.project', v: model.versionOf(snapshot), ...snapshot, view: null }, name, projectId);
    }
    // Dzēš tikai arhivētu projektu bez publicētām versijām: izdotam darbam karte vēl var būt vajadzīga.
    function remove(id) {
        const project = get(id);
        if (project.status !== 'archived') fail('not-archived');
        if (versions(id).length) fail('has-versions');
        storage.removeItem(PROJECT + id);
    }
    return { list, get, create, save, duplicate, importProject, setStatus, publish, version, versions, unreadableVersions, fromVersion, remove };
};
// Rezerves kopijai un Drive: pārbauda pilnu localStorage atslēgu un vērtību. Jaunākas programmas ierakstu pielaiž,
// citādi viena nezināma versija apturētu visu kopiju; bibliotēka to atver tikai lasīšanai.
function validate(key, raw) {
    const [, kind, id] = /^route-suite:v1:(map|map-pub):([\w-]{1,100})$/.exec(key) || model.fail('invalid', 'key');
    const value = model.parse(raw);
    if (value?.id !== id) model.fail('invalid', 'id');
    try { (kind === 'map' ? model.validateProject : model.validatePublished)(value); }
    catch (e) { if (e.code !== 'newer') throw e; }
}
return { create, validate };
})(typeof module !== 'undefined' ? require('./model.js') : routeMapModel);
if (typeof module !== 'undefined') module.exports = routeMapStore;

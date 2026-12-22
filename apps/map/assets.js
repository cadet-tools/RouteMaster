// Lokālo karšu faili (attēli un PDF) šīs ierīces IndexedDB. localStorage tiem ir par mazu.
const routeMapAssets = (() => {
    const NAME = 'route-suite-map', STORE = 'assets';
    const open = () => new Promise((done, fail) => {
        const request = indexedDB.open(NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => done(request.result);
        request.onerror = () => fail(request.error);
        request.onblocked = () => fail(Error('blocked'));
    });
    async function run(mode, work) {
        const db = await open();
        try {
            return await new Promise((done, fail) => {
                const tx = db.transaction(STORE, mode), request = work(tx.objectStore(STORE));
                tx.oncomplete = () => done(request.result);
                tx.onerror = tx.onabort = () => fail(tx.error || request.error);
            });
        } finally { db.close(); }
    }
    return {
        NAME,
        put: (id, blob) => run('readwrite', s => s.put(blob, id)),
        get: async id => (await run('readonly', s => s.get(id))) || null,
        remove: id => run('readwrite', s => s.delete(id)),
        keys: () => run('readonly', s => s.getAllKeys()),
        // Tas pats fails vienmēr dod to pašu id, tāpēc dublikāts neaizņem vietu divreiz.
        async identify(blob) {
            const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
            const sha256 = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
            return { sha256, assetId: 'asset-' + sha256.slice(0, 32) };
        }
    };
})();

// Kartes fails pārnešanai: projekts un, ja karte ir no ierīces, arī tās attēls vai PDF vienā JSON.
const routeMapFile = (() => {
    const LIMIT = 150e6;
    async function pack(project, blob) {
        const file = { schema: 'map.file', v: 1, project, asset: null };
        if (blob) {
            const data = await new Promise((done, bad) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = () => bad(r.error); r.readAsDataURL(blob); });
            file.asset = { type: blob.type, base64: data.slice(data.indexOf(',') + 1) };
        }
        return new Blob([JSON.stringify(file)], { type: 'application/json' });
    }
    async function unpack(source, model, assets) {
        const { fail } = model;
        if (source.size > LIMIT) fail('file-too-large');
        let file;
        try { file = JSON.parse(await source.text()); } catch { fail('not-map-file'); }
        if (file?.schema !== 'map.file') fail('not-map-file');
        if (file.v !== 1) fail('newer', String(file.v));
        const project = model.validateProject(model.parse(JSON.stringify(file.project)));
        if (project.source.kind === 'online') return { project, blob: null };
        if (typeof file.asset?.base64 !== 'string') fail('file-damaged');
        let bytes;
        try { bytes = Uint8Array.from(atob(file.asset.base64), c => c.charCodeAt(0)); } catch { fail('file-damaged'); }
        const type = project.source.kind === 'pdf' ? 'application/pdf' : ['image/png', 'image/jpeg', 'image/webp'].includes(file.asset.type) ? file.asset.type : fail('file-damaged');
        const blob = new Blob([bytes], { type });
        if ((await assets.identify(blob)).sha256 !== project.source.sha256) fail('file-damaged');
        return { project, blob };
    }
    return { pack, unpack };
})();

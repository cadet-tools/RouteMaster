// The map of a digital task in RouteWrite (docs/MAP-INTEGRATION.md). The task field is mp = {id, h, t, c, s, m}, with r (reader) and n (north) when the leader sets them:
// map version, SHA-256 of the participant map, instruments, controls, the card's scale and - for an online map only - the participant map itself.
// A local image or PDF does not fit into a QR: the participant opens the leader's map file once and this device keeps it.
const routeTaskMap = (() => {
    const NAME = 'route-write-map', STORE = 'maps', KEEP_MS = 30 * 86400000;
    const texts = {
        missing: ['Šim uzdevumam vajag kartes failu. Izvēlieties failu, ko Jums iedeva vadītājs.', 'This task needs a map file. Choose the file your instructor gave you.'],
        damaged: ['Kartes fails neatbilst šim uzdevumam vai ir bojāts. Palūdziet vadītājam pareizo failu.', 'The map file does not match this task or is damaged. Ask your instructor for the right file.'],
        newer: ['Karte veidota jaunākā programmas versijā. Pārlādējiet lapu un mēģiniet vēlreiz.', 'This map was made in a newer version. Reload the page and try again.']
    };
    const fail = code => { throw Object.assign(Error(texts[code][document.documentElement.lang === 'en' ? 1 : 0]), { code }); };
    const sha256 = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
    const wants = task => !!task?.mp && typeof task.mp.id === 'string' && /^[a-f0-9]{64}$/.test(task.mp.h || '');
    async function database(mode, work) {
        const db = await new Promise((done, bad) => {
            const request = indexedDB.open(NAME, 1);
            request.onupgradeneeded = () => request.result.createObjectStore(STORE);
            request.onsuccess = () => done(request.result); request.onerror = request.onblocked = () => bad(request.error);
        });
        try {
            return await new Promise((done, bad) => {
                const tx = db.transaction(STORE, mode), request = work(tx.objectStore(STORE));
                tx.oncomplete = () => done(request?.result); tx.onerror = tx.onabort = () => bad(tx.error);
            });
        } finally { db.close(); }
    }
    // Only the map the task was published with: the checksum covers the data, and the data holds the image checksum.
    async function verify(task, data, image) {
        if (await sha256(new TextEncoder().encode(JSON.stringify(data))) !== task.mp.h || data.id !== task.mp.id) fail('damaged');
        try { routeMapParticipant.validate(data); } catch (error) { fail(error.code === 'newer' ? 'newer' : 'damaged'); }
        if (data.image && (!image || await sha256(await image.arrayBuffer()) !== data.image.sha256)) fail('damaged');
        return { data, image: data.image ? image : null };
    }
    async function load(task) {
        if (!wants(task)) fail('damaged');
        if (task.mp.m) return verify(task, task.mp.m, null);
        let saved = null;
        try { saved = await database('readonly', s => s.get(task.mp.h)); } catch { }
        if (!saved) fail('missing');
        // Records kept before this change hold the image as a Blob.
        const { image } = saved;
        return verify(task, saved.data, image && !(image instanceof Blob) ? new Blob([image.bytes], { type: image.type }) : image);
    }
    async function accept(task, file) {
        if (!wants(task) || !file) fail('damaged');
        let pack;
        try { pack = await routeMapParticipant.openFile(file, task.mp.id); } catch (error) { fail(error.code === 'newer' ? 'newer' : 'damaged'); }
        const { data, blob: image } = pack;
        const result = await verify(task, data, image);
        // Bytes, not a Blob: WebKit (Safari) refuses a Blob in a private window. A full disk may still refuse: the map still works until the page is closed.
        try {
            const kept = image && { type: image.type, bytes: await image.arrayBuffer() };
            await database('readwrite', s => {
                const old = s.openCursor();
                old.onsuccess = () => { const c = old.result; if (!c) return; if (!(c.value.at > Date.now() - KEEP_MS)) c.delete(); c.continue(); };
                return s.put({ data, image: kept, at: Date.now() }, task.mp.h);
            });
        } catch { }
        return result;
    }
    return { wants, load, accept };
})();

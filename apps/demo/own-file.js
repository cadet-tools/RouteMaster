// Tāfelē atvērtais savs attēls vai PDF, lai tas būtu arī pēc lapas pārlādes. Viens fails, tikai šajā ierīcē; nekur netiek sūtīts.
const routeDemoFile = (() => {
    const NAME = 'route-demo-files', STORE = 'files', KEY = 'current';
    const done = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    async function on(mode, work) {
        const open = indexedDB.open(NAME, 1);
        open.onupgradeneeded = () => open.result.createObjectStore(STORE);
        const db = await done(open);
        try { return await done(work(db.transaction(STORE, mode).objectStore(STORE))); } finally { db.close(); }
    }
    return {
        get: () => on('readonly', store => store.get(KEY)),
        // `false`, ja pārlūks nedod vietu: karte strādā, tikai pēc pārlādes būs jāatver vēlreiz.
        put: file => on('readwrite', store => store.put(file, KEY)).then(() => true, () => false),
        clear: () => done(indexedDB.deleteDatabase(NAME)).catch(() => { })
    };
})();

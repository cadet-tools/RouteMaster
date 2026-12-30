// Uzdevumu attēli šīs ierīces IndexedDB: Studio kartes apgabals un kontrolēta darba lapas. localStorage tiem ir par mazu.
// Glabā baitus, nevis Blob, jo Safari privātajā logā Blob noraida. Ja krātuve nav pieejama, attēls paliek pašā uzdevumā.
const labPictures = (() => {
    const NAME = 'route-lab', STORE = 'pictures', shown = new Map();
    const open = () => new Promise((done, fail) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); r.onblocked = () => fail(Error('blocked')); });
    async function run(mode, work) { const db = await open(); try { return await new Promise((done, fail) => { const tx = db.transaction(STORE, mode), r = work(tx.objectStore(STORE)); tx.oncomplete = () => done(r.result); tx.onerror = tx.onabort = () => fail(tx.error || r.error); }); } finally { db.close(); } }
    const hash = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
    const blobOf = async src => (await fetch(src)).blob(), dataOf = blob => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = () => fail(r.error); r.readAsDataURL(blob); });
    const get = async key => { const kept = await run('readonly', s => s.get(key)); return kept ? new Blob([kept.bytes], { type: kept.type }) : null; };
    const put = async (key, blob) => { const bytes = await blob.arrayBuffer(); await run('readwrite', s => s.put({ type: blob.type, bytes }, key)); };
    // `src` ir attēls pašā uzdevumā (data:) vai atslēga šajā krātuvē (idb:).
    const load = async src => src.startsWith('idb:') ? await get(src.slice(4)) || Promise.reject(Object.assign(Error('picture'), { code: 'picture' })) : blobOf(src);
    async function url(src) { if (!src.startsWith('idb:')) return src; if (!shown.has(src)) shown.set(src, URL.createObjectURL(await load(src))); return shown.get(src); }
    // Saņemtu uzdevumu sadala: attēli uz šo krātuvi, uzdevumā paliek atslēgas. Kartes attēlam jābūt tieši tam, kas ierakstīts noteikumos.
    async function take(task) {
        const out = { ...task };
        if (task.area) { const blob = await blobOf(task.area.src); if (await hash(blob) !== task.rules.area.id) throw Object.assign(Error('changed'), { code: 'changed' }); try { await put('area:' + task.rules.area.id, blob); out.area = { src: 'idb:area:' + task.rules.area.id }; } catch (error) { console.error(error); } }
        if (task.sheets) out.sheets = await Promise.all(task.sheets.map(async (sheet, n) => { if (!sheet.picture?.src?.startsWith('data:')) return sheet; const key = 'sheet:' + task.id + ':' + n; try { await put(key, await blobOf(sheet.picture.src)); return { ...sheet, picture: { ...sheet.picture, src: 'idb:' + key } }; } catch (error) { console.error(error); return sheet; } }));
        return out;
    }
    return { NAME, hash, get, put, load, url, dataOf, take, remove: key => run('readwrite', s => s.delete(key)) };
})();

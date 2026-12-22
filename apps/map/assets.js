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
        // Glabā baitus, nevis Blob: WebKit (Safari) privātajā logā Blob ierakstu IndexedDB noraida, baitus pieņem.
        async put(id, blob) {
            const bytes = await blob.arrayBuffer();
            try { await run('readwrite', s => s.put({ type: blob.type, bytes }, id)); }
            catch (e) { console.error(e); routeMapHandoff.kit.fail(e?.name === 'QuotaExceededError' ? 'storage-full' : 'asset-store'); }
        },
        // Agrāk saglabātie ieraksti ir Blob, un tie paliek derīgi.
        async get(id) {
            const kept = await run('readonly', s => s.get(id));
            return !kept || kept instanceof Blob ? kept || null : new Blob([kept.bytes], { type: kept.type });
        },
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
    // Attēlā paliek tikai tas, kas vajadzīgs attēlošanai. Uzņemšanas vietu (GPS), ierīci, laiku un komentārus izņem, jo
    // attēlu saņem arī dalībnieks. Pikseļus nepārkodē; no EXIF paliek tikai pagrieziens, citādi foto apgrieztos.
    // Failu, kura uzbūvi nesaprot, atsaka: neattīrīts tas varētu klusi nonākt pie dalībnieka. PDF dalībniekam nedod, to neaiztiek.
    const refuse = () => { throw Error('image-not-clean'); };
    const turnOnly = turn => [77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0];
    const PNG_KEEP = ['iCCP', 'gAMA', 'cHRM', 'sRGB', 'cICP', 'sBIT', 'bKGD', 'tRNS', 'pHYs', 'acTL', 'fcTL', 'fdAT'];
    const WEBP_KEEP = ['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP'];
    function crc32(bytes) {
        let c = ~0;
        for (const x of bytes) { c ^= x; for (let i = 0; i < 8; i++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); }
        return ~c >>> 0;
    }
    async function clean(blob) {
        const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer), name = (at, n) => String.fromCharCode(...b.subarray(at, at + n)), parts = [];
        const keep = (from, to) => parts.push(b.slice(from, to));
        if (b.length > 4 && v.getUint16(0) === 0xffd8) {
            keep(0, 2);
            let drawn = false;
            for (let at = 2; at + 2 <= b.length;) {
                const marker = b[at + 1];
                // Lieki baiti starp daļām: pārlūks tos izlaiž, tāpēc izlaižam arī mēs.
                if (b[at] !== 0xff || marker === 0xff || marker === 0) { at++; continue; }
                if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd8) { at += 2; continue; }
                if (marker === 0xd9) { keep(at, at + 2); break; }
                if (at + 4 > b.length) break;
                const size = v.getUint16(at + 2);
                let end = at + 2 + size;
                if (size < 2 || end > b.length) { if (drawn) break; refuse(); }
                // Attēla dati līdz nākamajai īstajai atzīmei; aiz beigu atzīmes telefoni mēdz pielikt otru foto ar savu EXIF.
                if (marker === 0xda) for (drawn = true; end + 1 < b.length && !(b[end] === 0xff && b[end + 1] !== 0 && !(b[end + 1] >= 0xd0 && b[end + 1] <= 0xd7)); end++);
                if (marker === 0xe1 && name(at + 4, 4) === 'Exif') { const turn = orientation(v, at + 10, end); if (turn > 1) parts.push(new Uint8Array([0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, ...turnOnly(turn)])); }
                else if (marker >= 0xc0 && marker <= 0xcf || marker >= 0xda && marker <= 0xdf || marker === 0xe0 && name(at + 4, 4) === 'JFIF' || marker === 0xe2 && name(at + 4, 11) === 'ICC_PROFILE' || marker === 0xee) keep(at, end);
                at = end;
            }
            return drawn ? new Blob(parts, { type: 'image/jpeg' }) : refuse();
        }
        if (b.length > 8 && name(1, 3) === 'PNG') {
            keep(0, 8);
            for (let at = 8; at + 12 <= b.length;) {
                const end = at + 12 + v.getUint32(at), kind = name(at + 4, 4);
                if (end > b.length) refuse();
                // Lielais sākumburts nozīmē, ka daļa ir obligāta attēlošanai.
                if (/^[A-Z]/.test(kind) || PNG_KEEP.includes(kind)) keep(at, end);
                else if (kind === 'eXIf') {
                    const turn = orientation(v, at + 8, end - 4);
                    if (turn > 1) { const x = new Uint8Array(38), w = new DataView(x.buffer); w.setUint32(0, 26); x.set(b.subarray(at + 4, at + 8), 4); x.set(turnOnly(turn), 8); w.setUint32(34, crc32(x.subarray(4, 34))); parts.push(x); }
                }
                if (kind === 'IEND') return new Blob(parts, { type: 'image/png' });
                at = end;
            }
            refuse();
        }
        if (b.length > 12 && name(0, 4) === 'RIFF' && name(8, 4) === 'WEBP') {
            let flags = null, turn = 1;
            for (let at = 12; at + 8 <= b.length;) {
                const size = v.getUint32(at + 4, true), end = at + 8 + size + size % 2, kind = name(at, 4);
                if (at + 8 + size > b.length) refuse();
                if (WEBP_KEEP.includes(kind)) { keep(at, end); if (kind === 'VP8X') { flags = parts[parts.length - 1]; flags[8] &= ~0x0c; } }
                else if (kind === 'EXIF') turn = orientation(v, at + 8 + (name(at + 8, 4) === 'Exif' ? 6 : 0), at + 8 + size);
                at = end;
            }
            if (!parts.length) refuse();
            if (turn > 1 && flags) { flags[8] |= 0x08; parts.push(new Uint8Array([69, 88, 73, 70, 26, 0, 0, 0, ...turnOnly(turn)])); }
            const head = new Uint8Array(12);
            head.set(b.subarray(0, 12)); new DataView(head.buffer).setUint32(4, 4 + parts.reduce((n, x) => n + x.length, 0), true);
            return new Blob([head, ...parts], { type: 'image/webp' });
        }
        return name(0, Math.min(b.length, 1024)).includes('%PDF-') ? new Blob([b], { type: 'application/pdf' }) : refuse();
    }
    // EXIF pagriezienu (1–8) nolasa no TIFF galvenes; nesaprotamu uzskata par nepagrieztu.
    function orientation(v, tiff, end) {
        try {
            const little = v.getUint16(tiff) === 0x4949, dir = tiff + v.getUint32(tiff + 4, little);
            for (let i = 0, n = v.getUint16(dir, little); i < n; i++) { const at = dir + 2 + i * 12; if (at + 12 <= end && v.getUint16(at, little) === 0x0112) { const turn = v.getUint16(at + 8, little); return turn >= 1 && turn <= 8 ? turn : 1; } }
        } catch { }
        return 1;
    }
    return { pack, unpack, clean };
})();
if (typeof module !== 'undefined') module.exports = { routeMapAssets, routeMapFile };

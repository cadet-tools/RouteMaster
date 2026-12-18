// The builder inserts the same packet decoder and image detector as RouteCheck.
const masterIntake = (() => {
    function unb64(s) { let b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); }
const enc = new TextEncoder(), dec = new TextDecoder();
const PACKET_VERSION = 2, HKDF_INFO = enc.encode('routecheck-v4-submit');

async function streamBytes(bytes, stream) { const s = new Blob([bytes]).stream().pipeThrough(stream); return new Uint8Array(await new Response(s).arrayBuffer()); }

async function unzip(bytes) { if (typeof DecompressionStream !== 'function') throw Error('Pārlūks neatbalsta saspiestu datu atvēršanu. Atjaunini pārlūku.'); return streamBytes(bytes, new DecompressionStream('deflate-raw')); }


const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', namedCurve: 'P-256' };

async function aesFromShared(priv, pubRaw, salt) {
    const pub = await crypto.subtle.importKey('raw', pubRaw, EC, false, []);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
    const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: HKDF_INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function decryptPacket(token, encPrivKey) {
    if (token.includes('.')) throw Error('Šis kods ir no ROUTECHECK 3.4. Lūdz izglītojamo atvērt jauno uzdevuma QR.');
    const b = unb64(token);
    if (b[0] !== PACKET_VERSION || b.length < 2 + 65 + 12 + 16) throw Error('Nederīgs vai bojāts iesnieguma kods.');
    const ephRaw = b.slice(2, 67), iv = b.slice(67, 79), cipher = b.slice(79);
    const key = await aesFromShared(encPrivKey, ephRaw, ephRaw);
    let plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher));
    if (b[1] & 1) plain = await unzip(plain);
    return JSON.parse(dec.decode(plain));
}

let jsQRLoading = null;
function loadJsQR() {
    if (window.jsQR) return Promise.resolve();
    return jsQRLoading ||= new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = 'routecheck/js/vendor/jsQR.js'; s.onload = res;
        s.onerror = () => { jsQRLoading = null; rej(Error('QR lasītāju neizdevās ielādēt. Pārbaudi interneta savienojumu.')); };
        document.head.append(s);
    });
}
async function makeDetector() {
    if ('BarcodeDetector' in window) {
        try {
            const f = BarcodeDetector.getSupportedFormats ? await BarcodeDetector.getSupportedFormats() : ['qr_code'];
            if (f.includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return async src => (await d.detect(src))[0]?.rawValue || ''; }
        } catch { }
    }
    await loadJsQR();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let flip = false;
    // Video: pārmaiņus centra izgriezums (≤640 px) un viss kadrs (≤960 px) — ātri arī vājos telefonos.
    // Attēla fails: viss kadrs līdz 1600 px un abas krāsu inversijas.
    return async (src, { live = false } = {}) => {
        const w = src.videoWidth || src.width, h = src.videoHeight || src.height; if (!w || !h) return '';
        let sx = 0, sy = 0, sw = w, sh = h, max = 1600;
        if (live) { flip = !flip; if (flip) { const q = Math.min(w, h) * 0.9; sx = (w - q) / 2; sy = (h - q) / 2; sw = sh = q; max = 640; } else max = 960; }
        const sc = Math.min(1, max / Math.max(sw, sh)); cv.width = Math.round(sw * sc); cv.height = Math.round(sh * sc);
        cx.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        const img = cx.getImageData(0, 0, cv.width, cv.height);
        return window.jsQR(img.data, img.width, img.height, { inversionAttempts: live && flip ? 'dontInvert' : 'attemptBoth' })?.data || '';
    };
}

    async function receive(form) {
        const input = form.elements.code.value.trim();
        const file = form.elements.photo.files[0];
        if (!!input === !!file) throw Error();
        let value = input;
        if (file) {
            const detect = await makeDetector();
            const bitmap = await createImageBitmap(file);
            try { value = await detect(bitmap); } finally { bitmap.close(); }
        }
        const token = value.match(/(?:^|#)submit=([\w-]+)$/)?.[1];
        if (!token || token.length > 100000) throw Error();
        const master = routeSuite.read('master');
        if (!master) throw Error();
        let match;
        for (const activity of master.activities) for (const group of activity.groups) {
            const context = {activity:activity.id,group};
            for (const item of routeSuite.assignments(context)) {
                if (!item.publication || item.inactive) continue;
                const record = routeSuite.read('managed-review:' + routeSuite.suffix(context) + ':' + item.task);
                if (record?.id !== item.task || record.published?.id !== item.publication ||
                    record.routeReviewRevision !== item.reviewRevision || routeSuite.suffix(record.routeContext) !== routeSuite.suffix(context)) continue;
                let packet;
                try {
                    const key = await crypto.subtle.importKey('jwk', record.keys.encPriv, EC, false, ['deriveBits']);
                    packet = await decryptPacket(token,key);
                } catch { continue; }
                if (packet?.task !== item.publication) continue;
                if (match) throw Error();
                const request = ['incident','receipt_return'].includes(packet.kind);
                if (!request && !Array.isArray(packet.a)) throw Error();
                match = {target:request ? 'RouteCards' : 'RouteCheck', context, task:item.task};
            }
        }
        if (!match || !form.isConnected) throw Error();
        form.reset();
        routeFamily.sendPacket(match.target,match.context,match.task,token,'inbox');
    }
    return {receive};
})();

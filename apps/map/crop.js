// Kartes apgriešana: atrod tukšās malas, lai kaste uzreiz būtu ap pašu karti. Failu nemaina; ko paslēpt, zina dzinējs (`setMapCrop`).
const routeMapCrop = (() => {
    const SIDE = 700, NEAR = 26, INK = .004; // attēla garākā mala pārbaudei; krāsu starpība; cik liela rindas daļa drīkst atšķirties
    // Taisnstūris attēla pikseļos vai null, ja tukšu malu nav (mazāk par 3 % no platuma vai augstuma) vai lapa ir tukša.
    async function find(engine, blob, source) {
        const url = await engine.renderAsset(blob, source);
        try {
            const img = new Image(); img.src = url; await img.decode();
            const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
            const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
            g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
            return bounds(g.getImageData(0, 0, w, h).data, w, h, source);
        } finally { URL.revokeObjectURL(url); }
    }
    function bounds(px, w, h, { widthPx, heightPx }) {
        const spots = [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]].map(([x, y]) => (y * w + x) * 4), paper = [0, 1, 2].map(c => spots.map(i => px[i + c]).sort((a, b) => a - b)[2]);
        const ink = (x, y) => { const i = (y * w + x) * 4; return Math.max(...paper.map((v, c) => Math.abs(px[i + c] - v))) > NEAR; };
        const row = y => { let n = 0; for (let x = 0; x < w; x++) n += ink(x, y); return n > w * INK; }, column = x => { let n = 0; for (let y = 0; y < h; y++) n += ink(x, y); return n > h * INK; };
        let top = 0, bottom = h - 1, left = 0, right = w - 1;
        while (top < bottom && !row(top)) top++;
        while (bottom > top && !row(bottom)) bottom--;
        while (left < right && !column(left)) left++;
        while (right > left && !column(right)) right--;
        // Virsraksts, datums vai mēroga josla ap karti ir šaura strēmele aiz tukšas spraugas: arī tā kartei nav vajadzīga.
        const trim = (from, to, busy) => {
            const parts = []; for (let i = from; i <= to; i++) if (busy(i)) { if (parts.at(-1)?.[1] === i - 1) parts.at(-1)[1] = i; else parts.push([i, i]); }
            const main = parts.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a, [from, from]), before = main[0] - from, after = to - main[1], most = (to - from) * .15;
            return main[1] - main[0] < (to - from) * .6 ? [from, to] : [before < most ? main[0] : from, after < most ? main[1] : to];
        };
        [top, bottom] = trim(top, bottom, row); [left, right] = trim(left, right, column);
        if (right - left < w * .1 || bottom - top < h * .1 || (left + w - 1 - right < w * .03 && top + h - 1 - bottom < h * .03)) return null;
        const kx = widthPx / w, ky = heightPx / h, x = Math.max(0, left - 1) * kx, y = Math.max(0, top - 1) * ky;
        return { x, y, w: Math.min(widthPx, (right + 2) * kx) - x, h: Math.min(heightPx, (bottom + 2) * ky) - y };
    }
    // No drukas uz karti: kuru karti atvērt ar kasti, un pēc saglabāšanas atgriezties drukā.
    let wanted = '', cut = '';
    return { find, bounds, ask: id => { wanted = id; location.hash = '#' + id; }, asked: id => { const yes = wanted === id; if (yes) wanted = ''; return yes; },
        done: id => { cut = id; }, isDone: id => { const yes = cut === id; if (yes) cut = ''; return yes; } }; // pēc apgriešanas druka vēlreiz parāda variantus ar jauno karti
})();
if (typeof module !== 'undefined') module.exports = routeMapCrop;

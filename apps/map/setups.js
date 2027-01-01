// Savi koordinātu noteicēji un drukas profili. Aprēķinus un pārbaudes dara kartes dzinējs (`mapEngine.scales`); šeit ir glabāšana un logi.
// Saraksts ir atsevišķi no kartēm un iet rezerves kopijā un Google Drive. Karte glabā pati savu noteicēja aprakstu, tāpēc bez saraksta tā izskatās tāpat.
const routeMapSetups = (() => {
    const KEY = 'route-suite:v1:map-setups', MAX = 40, maths = () => globalThis.mapEngine.scales;
    const EMPTY = { v: 1, readers: [], presets: [] };
    function read() {
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* bojātu ierakstu uzskata par tukšu */ }
        if (raw?.v !== 1) return { ...EMPTY };
        const list = v => Array.isArray(v) ? v.slice(0, MAX) : [], m = maths();
        return { v: 1, readers: list(raw.readers).map(x => m.readerFrom(x)).filter(x => x?.custom), presets: list(raw.presets).map(m.cleanPreset).filter(Boolean) };
    }
    function write(next) {
        try { localStorage.setItem(KEY, JSON.stringify({ v: 1, readers: next.readers.map(x => maths().storedReader(x)), presets: next.presets })); return true; } catch { return false; }
    }
    const readers = () => { try { return read().readers; } catch { return []; } };
    const number = v => +String(v).replace(/^\s*1\s*:/, '').replace(/\s/g, '').replace(',', '.');
    // Nejaušs, lai divās ierīcēs izveidoti profili nesaņemtu vienu numuru.
    const nextId = start => start + '-' + [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');

    // Viens logs saviem ierakstiem: lauki, kļūda pie lauka un «Saglabāt».
    function dialog({ h, t, button }, title, content, run) {
        const error = h('p', { class: 'field-err', role: 'alert' }), form = { oninput: () => { error.textContent = ''; } };
        const box = h('dialog', { class: 'map-dialog', 'aria-label': title, onclose: () => box.remove() }, h('form', { ...form, onsubmit: e => { e.preventDefault(); const problem = run(); if (problem) error.textContent = problem; else box.close(); } },
            h('h2', {}, title), content, error, h('div', { class: 'row map-actions' }, button(t('Atcelt', 'Cancel'), () => box.close()), h('button', { type: 'submit', class: 'primary' }, t('Saglabāt', 'Save')))));
        document.body.append(box); box.showModal();
        return box;
    }
    // Savs noteicējs: trīs skaitļi, kas uzdrukāti uz paša instrumenta. `done` saņem gatavu aprakstu.
    function askReader(ctx, start, done) {
        const { h, t, field } = ctx, input = (name, value, mode = 'numeric') => h('input', { type: 'text', name, inputmode: mode, maxlength: name === 'reader-name' ? 60 : 12, value });
        const name = input('reader-name', '', 'text'), scale = input('reader-scale', String(start?.scale ?? 25000)), range = input('reader-range', String(start?.rangeM ?? 1000), 'decimal'), division = input('reader-division', String(start?.divisionM ?? 20), 'decimal'), size = h('p', { class: 'muted', role: 'status' });
        const made = () => maths().cleanReader({ name: name.value, scale: number(scale.value), rangeM: number(range.value), divisionM: number(division.value) });
        const why = { 'scale-range': t('Skalai ieraksti veselu skaitli no 100 līdz 5 000 000.', 'Enter the scale as a whole number from 100 to 5,000,000.'), range: t('Garums ir no 1 m līdz 1000 km.', 'The length is from 1 m to 1000 km.'),
            'edge-size': t('Ar šiem skaitļiem noteicējs uz papīra būtu īsāks par 2 mm vai garāks par 40 cm. Pārbaudi skalu un garumu.', 'With these numbers the reader would be shorter than 2 mm or longer than 40 cm on paper. Check the scale and the length.'),
            division: t('Iedaļai jāietilpst garumā vesels skaits reižu, piemēram, 20 m iedaļa 1000 m garumā.', 'The division must fit the length a whole number of times, such as 20 m in 1000 m.'), 'division-dense': t('Tik sīku iedaļu uz papīra nevar redzēt. Ieraksti lielāku.', 'Such a small division cannot be seen on paper. Enter a larger one.'), name: t('Nosaukums ir par garu.', 'The name is too long.') };
        const show = () => { const x = made(); size.textContent = x.ok ? t('Uz papīra šī skala ir ', 'On paper this scale is ') + cm(x.reader.edgeMm, ctx) + t(' gara, iedaļas ir ', ' long with ') + x.reader.divisions + t('. Pārbaudi ar lineālu.', ' divisions. Check it with a ruler.') : ''; };
        for (const x of [scale, range, division]) x.addEventListener('input', show);
        show();
        return dialog(ctx, t('Savs koordinātu noteicējs', 'My own coordinate reader'), [h('p', { class: 'muted' }, t('Ieraksti to, kas uzdrukāts uz paša noteicēja.', 'Enter what is printed on the reader itself.')),
            field(t('Nosaukums (nav obligāts)', 'Name (optional)'), name), h('div', { class: 'sim-start' }, field(t('Skala 1:', 'Scale 1:'), scale), field(t('Garums no 0 līdz galam, metros', 'Length from 0 to the end, metres'), range), field(t('Mazākā iedaļa, metros', 'Smallest division, metres'), division)), size], () => {
            const x = made();
            if (!x.ok) return why[x.issues[0].code];
            const all = read();
            if (!all.readers.some(r => r.id === x.reader.id)) { if (all.readers.length >= MAX) return t('Saraksts ir pilns. Izdzēs kādu, ko vairs nevajag.', 'The list is full. Delete one you no longer need.'); if (!write({ ...all, readers: [...all.readers, x.reader] })) return t('Neizdevās saglabāt šajā ierīcē.', 'Could not save on this device.'); }
            done?.(x.reader);
        });
    }
    const cm = (mm, { english }) => (mm / 10).toLocaleString(english() ? 'en' : 'lv-LV', { maximumFractionDigits: 2 }) + ' cm';
    // Izvēlne: ātrās izvēles pirmās, tad pašu pievienotie, tad pārējie izplatītie. Vērtība ātrajām ir skala, pārējām `id`.
    const valueOf = r => r.quick ? r.scale : r.id;
    function label(r, ctx) { return (r.name ? r.name + ' · ' : '') + '1:' + r.scale.toLocaleString('lv-LV') + ' · ' + cm(r.edgeMm, ctx); }
    function options(ctx, now) {
        const { h, t } = ctx, all = maths().listReaders(), mine = readers(), own = now.custom && !mine.some(r => r.id === now.id) ? [now, ...mine] : mine, one = r => h('option', { value: valueOf(r), selected: r.id === now.id }, label(r, ctx));
        return [...all.filter(r => r.quick).map(one), own.length > 0 && h('optgroup', { label: t('Mani noteicēji', 'My readers') }, own.map(one)),
            h('optgroup', { label: t('Citi noteicēji', 'Other readers') }, all.filter(r => !r.quick).sort((a, b) => a.scale - b.scale).map(one)), h('option', { value: 'own' }, t('Savs noteicējs…', 'My own reader…'))].filter(Boolean);
    }
    const byValue = (value, now) => maths().readerFrom(+value) || maths().readerFrom(value) || [now, ...readers()].find(r => r?.id === value) || null;
    const remove = (kind, id) => { const all = read(); return write({ ...all, [kind]: all[kind].filter(x => x.id !== id) }); };
    function addPreset(name, parts) {
        const all = read(), made = maths().cleanPreset({ id: nextId('p'), name, parts });
        return !!made && all.presets.length < MAX && write({ ...all, presets: [...all.presets, made] });
    }
    return { KEY, read, readers, options, byValue, valueOf, label, askReader, dialog, remove, addPreset, number };
})();
if (typeof module !== 'undefined') module.exports = routeMapSetups;

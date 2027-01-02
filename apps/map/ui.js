// RouteMap saskarne: bibliotēka, maršruta secība, versijas un nodošana RouteCards. Kartes skats ir editor.js.
// `engine` ir kopīgais kartes dzinējs, `assets` lokālo karšu failu glabātuve.
const routeMapUI = (() => {
    const ENGLISH = {
        invalid: 'The map data is damaged or incomplete.', newer: 'This map was made in a newer version. Reload the page and try again.',
        damaged: 'This map record is damaged and cannot be opened.', missing: 'The map was not found on this device.',
        conflict: 'The map was changed in another tab. Open it again to keep the latest changes.', 'storage-full': 'Not enough storage on this device. The changes were not saved.',
        archived: 'The map is archived. Restore it first.', 'has-versions': 'The map has published versions, so it cannot be deleted.',
        unchanged: 'Nothing has changed since the last published version.', 'short-route': 'A route needs at least two points.', 'long-route': 'A card can have at most 30 legs. Split the route into two parts.', 'few-points': 'Calibration needs at least two points.', 'bad-calibration': 'These points do not fit together. Check the coordinates and the clicked places.',
        'no-points': 'The map has no points yet.', 'asset-store': 'This browser could not store the map file. Open RouteMap in a normal window, not a private one, and try again.',
        'participant-pdf': 'A PDF map cannot be given to participants as an interactive map yet, because the file may contain other pages. Use an image or a printed map.', 'look-too-large': 'The drawn symbols are too detailed to travel with the task link. Use simpler symbols or fewer of them.', 'participant-too-large': 'The map has too many points to travel with the task link. Hide point names or the route line, or use fewer points.',
        uncalibrated: 'The map is not calibrated, so angles and distances cannot be calculated.', 'bad-scale': 'These lines cannot set the scale. Draw one horizontally and the other vertically, and check the lengths.', 'bad-check': 'A check point has a wrong coordinate.', 'bad-target': 'The limit must be from 0.1 to 1000 m.',
        'scale-only': 'The map has only a scale, so it has no coordinates or bearings and a card cannot be made. You can print it and measure distances on it. For a card, tie the map to an online map or to known coordinates.', 'grid-mismatch': 'The map grid does not match the calculation grid.',
        'bad-plan-file': 'This file has no points, route or zones that can be read. Use GPX, a Virtual Compass V2 plan or points file, or a V1 planner file.', 'source-unplaced': 'The other map is not tied to a place, so its points cannot be put on this map.', 'target-unplaced': 'This map is not tied to a place, so points cannot be added by coordinates. Calibrate the map first.',
        'outside-map': 'Some points are outside this map image, so nothing was added.', 'many-points': 'The map would have more than 500 points, so nothing was added.', 'many-routes': 'The map would have more than 50 routes, so nothing was added.', 'many-zones': 'The map would have more than 200 zones, so nothing was added.',
        'no-route': 'The route was not found.', 'not-map-file': 'This is not a RouteMap map file.', 'file-damaged': 'The map file is damaged or incomplete.', 'file-too-large': 'The map file is too large.',
        'nothing-graded': 'Choose at least one graded field.', 'simulation-range': 'A route point is outside the simulated grid numbers. Change the first numbers in the grid settings.'
    };
    function h(tag, props = {}, ...children) {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props)) {
            if (value === undefined || value === false || value === null) continue;
            if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
            else if (['value', 'checked', 'disabled', 'selected'].includes(key)) node[key] = value;
            else node.setAttribute(key, value === true ? '' : value);
        }
        node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
        return node;
    }

    function start({ root, model, store, engine, assets, handOver, simulated = false, source, home = '', group = null, groupLost = false, openNew = false, courseLink = null, lang = 'lv' }) {
        const t = (lv, en) => lang === 'en' ? en : lv;
        const explain = e => { if (!e.code) throw e; return lang === 'en' ? ENGLISH[e.code] || ENGLISH.invalid : e.message; };
        const when = value => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
        let archived = false, project = null, readOnly = false, rules = null, routeId = null, history = [], editor = null, title = null;
        const currentRoute = () => project.routes.find(x => x.id === routeId) || project.routes[0];
        const status = h('p', { class: 'map-status', role: 'status' });
        let hide;
        const say = (text, bad = false) => { clearTimeout(hide); status.textContent = text; status.classList.toggle('bad', bad); if (text && !bad) hide = setTimeout(() => { status.textContent = ''; }, text.length < 15 ? 1800 : 7000); };
        // New work and issuing ask the licence (apps/licence/licence.js); without that file everything is allowed.
        const allowed = feature => !window.routeLicence || routeLicence.may(feature);
        const attempt = (work, done) => { try { const value = work(); say(done || ''); return { value }; } catch (e) { say(explain(e), true); return null; } };
        const go = (id = '', tab = '') => { const next = '#' + [id, tab].filter(Boolean).join('/'); if (location.hash === next) draw(); else location.hash = next; };
        const button = (label, onclick, cls = '', extra = {}) => h('button', { type: 'button', class: cls, onclick, ...extra }, label);
        const chip = (label, cls = '') => h('span', { class: 'chip ' + cls }, label);
        const field = (label, control) => h('label', { class: 'map-field' }, h('span', {}, label), control);

        function ask({ title, text, value, ok, danger, run }) {
            const input = value === undefined ? null : h('input', { type: 'text', maxlength: 120, value, 'aria-label': title });
            const error = h('p', { class: 'field-err', role: 'alert' });
            const box = h('dialog', { class: 'map-dialog', 'aria-label': title, onclose: () => box.remove() }, h('form', { onsubmit: e => {
                e.preventDefault();
                if (input && !input.value.trim()) { error.textContent = t('Ieraksti nosaukumu.', 'Enter a name.'); input.focus(); return; }
                try { run(input?.value.trim()); box.close(); } catch (problem) { error.textContent = problem.code ? explain(problem) : problem.message; }
            } }, h('h2', {}, title), text && h('p', { class: 'muted' }, text), input, error,
                h('div', { class: 'row map-actions' }, button(t('Atcelt', 'Cancel'), () => box.close()), h('button', { type: 'submit', class: danger ? 'danger' : 'primary' }, ok))));
            document.body.append(box);
            box.showModal();
            input?.select();
        }

        const routeMapPrinterReady = () => typeof routeMapPrinter !== 'undefined' && routeMapPrinter.available(engine);
        // ---- Bibliotēka
        function library() {
            const all = store.list(), shown = all.filter(e => e.state !== 'ok' || (e.value.status === 'archived') === archived);
            const hidden = all.filter(e => e.state === 'ok' && e.value.status === 'archived').length;
            const lost = store.unreadableVersions().length;
            return [
                h('div', { class: 'row map-head' }, h('div', {}, h('h1', {}, archived ? t('Arhīvs', 'Archive') : t('Kartes', 'Maps')), h('p', { class: 'muted' }, t('Kartes glabājas šajā ierīcē.', 'Maps are stored on this device.'))), h('div', { class: 'spacer' }),
                    (hidden > 0 || archived) && button(archived ? t('Atpakaļ uz kartēm', 'Back to maps') : t('Arhīvs', 'Archive') + ' (' + hidden + ')', () => { archived = !archived; draw(); }),
                    !archived && routeMapPrinterReady() && button(t('Printera testa lapas', 'Printer test pages'), () => routeMapPrinter.open({ h, t, button, field, engine, english: () => lang === 'en', fileName })),
                    !archived && button(t('Atvērt failu', 'Open file'), openFile),
                    !archived && button(t('Jauna karte', 'New map'), newMap, 'primary')),
                lost > 0 && h('p', { class: 'map-warn' }, t('Publicētās versijas, ko šī programma nevar atvērt: ', 'Published versions this program cannot open: ') + lost + '.'),
                shown.length ? h('ul', { class: 'map-list' }, shown.map(item)) : h('div', { class: 'card quiet' }, h('h2', {}, archived ? t('Arhīvs ir tukšs', 'The archive is empty') : t('Vēl nav nevienas kartes', 'No maps yet')),
                    h('p', { class: 'muted' }, archived ? t('Šeit nonāk kartes, ko tu arhivē.', 'Maps you archive appear here.') : t('Izveido pirmo karti ar pogu «Jauna karte».', 'Create the first one with “New map”.')))
            ];
        }
        // Kartes faila izvēle jaunai kartei un kartes maiņai: failu izvēlas, nomet vai ielādē no adreses; PDF lapu izvēlas, redzot attēlu.
        function mapFilePicker(onChosen) {
            const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,application/pdf', 'aria-label': t('Kartes fails', 'Map file') });
            const page = h('input', { type: 'number', min: 1, value: 1 }), pageField = field(t('PDF lapa', 'PDF page'), page), note = h('p', { class: 'muted map-import-note', role: 'status' }), preview = h('img', { class: 'map-import-view', alt: t('Izvēlētā karte', 'The chosen map'), hidden: true });
            const address = h('input', { type: 'url', placeholder: 'https://…', autocomplete: 'off', 'aria-label': t('Kartes adrese internetā', 'Web address of the map') });
            const zone = h('div', { class: 'map-drop' }, field(t('Attēls vai PDF', 'Image or PDF'), file), h('p', { class: 'muted' }, t('Vai nomet failu šeit. PNG, JPG, WebP vai PDF.', 'Or drop a file here. PNG, JPG, WebP or PDF.')));
            const load = button(t('Ielādēt', 'Load'), fromAddress), link = h('details', {}, h('summary', {}, t('Ielādēt no interneta adreses', 'Load from a web address')), h('div', { class: 'row map-gap' }, address, load), h('p', { class: 'muted' }, t('Adresei jāved tieši uz attēlu vai PDF. Daudzas vietnes to neļauj; tad failu lejupielādē un izvēlies augstāk.', 'The address must lead straight to an image or PDF. Many sites do not allow this; then download the file and choose it above.')));
            const fileField = h('div', { class: 'fields' }, zone, link, pageField, note, preview);
            let chosen = null, opened = null, asked = 0, shown = '';
            const isPdf = () => !!chosen && (chosen.type ? chosen.type === 'application/pdf' : /\.pdf$/i.test(chosen.name)), wanted = () => isPdf() ? Math.max(1, Math.floor(+page.value) || 1) : null;
            const hide = () => { URL.revokeObjectURL(shown); shown = ''; preview.hidden = true; };
            const busy = () => { note.className = 'muted map-import-note'; note.textContent = t('Atver failu…', 'Opening the file…'); };
            const failed = e => { opened = null; hide(); note.className = 'field-err map-import-note'; note.textContent = e.code ? explain(e) : e.message; };
            async function open() {
                const mine = ++asked, at = wanted();
                opened = null; hide(); busy();
                try {
                    const got = await readMapFile(chosen, at), url = await engine.renderAsset?.(got.blob, got.source);
                    if (mine !== asked || !fileField.isConnected) { URL.revokeObjectURL(url); return; }
                    opened = { ...got, at };
                    if (got.pageCount) page.max = got.pageCount;
                    if (url) { shown = preview.src = url; await preview.decode().catch(() => {}); if (mine !== asked) return; preview.hidden = false; }
                    note.textContent = chosen.name + (got.source.kind === 'pdf' ? ' · ' + at + t('. lapa no ', '. page of ') + got.pageCount : '') + ' · ' + got.source.widthPx + ' × ' + got.source.heightPx + ' px';
                } catch (e) { if (mine === asked) failed(e); }
            }
            function choose(next) {
                if (!next) return;
                chosen = next; page.value = 1; page.removeAttribute('max');
                pageField.hidden = !isPdf();
                onChosen(next);
                open();
            }
            async function fromAddress() {
                let url;
                try { url = new URL(address.value.trim()); } catch { url = null; }
                if (url?.protocol !== 'https:') { failed(Error(t('Ieraksti pilnu adresi, kas sākas ar https://.', 'Enter a full address that starts with https://.'))); return; }
                const mine = ++asked;
                load.disabled = true; busy();
                try {
                    const answer = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
                    if (!answer.ok) throw Error(String(answer.status));
                    const blob = await answer.blob(), last = decodeURIComponent(url.pathname.split('/').pop() || '') || 'karte';
                    if (mine === asked) choose(new File([blob], last, { type: /^(image\/(png|jpeg|webp)|application\/pdf)$/.test(blob.type) ? blob.type : '' }));
                } catch { if (mine === asked) failed(Error(t('No šīs adreses karti ielādēt neizdevās: vietne to neatļauj vai adrese nav pareiza. Lejupielādē failu un izvēlies to augstāk.', 'The map could not be loaded from this address: the site does not allow it or the address is wrong. Download the file and choose it above.'))); }
                finally { load.disabled = false; }
            }
            file.addEventListener('change', () => choose(file.files[0]));
            page.addEventListener('change', () => { if (chosen) open(); });
            address.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fromAddress(); } });
            for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) zone.addEventListener(type, e => {
                e.preventDefault();
                zone.classList.toggle('over', type === 'dragenter' || type === 'dragover');
                if (type === 'drop') choose(e.dataTransfer.files[0]);
            });
            pageField.hidden = true;
            return { node: fileField, done() { asked++; hide(); }, async read() {
                if (!chosen) throw Error(t('Izvēlies kartes failu.', 'Choose a map file.'));
                return opened?.at === wanted() ? opened : readMapFile(chosen, wanted());
            } };
        }
        // Jauna karte: tiešsaistes vai no attēla/PDF. Failu glabā ierīcē; projektā paliek tikai norāde un kontrolsumma.
        // Kā V1 un V2: failu izvēlas, nomet vai ielādē no adreses, un PDF lapu izvēlas, redzot, cik to ir. Klāt nācis lapas attēls pirms izveides.
        function newMap() {
            if (!allowed('map.new')) return;
            const blank = t('Jauna karte', 'New map'), name = h('input', { type: 'text', maxlength: 120, value: blank });
            const kind = h('select', { onchange: () => { fileField.hidden = kind.value === 'online'; } }, h('option', { value: 'online' }, t('Tiešsaistes karte', 'Online map')), h('option', { value: 'file' }, t('Attēls vai PDF', 'Image or PDF')));
            let named = '';
            // Nosaukumu no faila ņem tikai tad, ja vadītājs savu vēl nav ierakstījis.
            const picker = mapFilePicker(next => { if ([blank, named].includes(name.value)) { named = next.name.replace(/\.[^.]*$/, '').trim().slice(0, 120) || blank; name.value = named; } }), fileField = picker.node;
            fileField.hidden = true;
            form({ title: blank, ok: t('Izveidot', 'Create'), content: [field(t('Nosaukums', 'Name'), name), field(t('Karte', 'Map'), kind), fileField], done: picker.done, run: async () => {
                if (!name.value.trim()) throw Error(t('Ieraksti nosaukumu.', 'Enter a name.'));
                if (kind.value === 'online') { go(store.create({ name: name.value, source }).id); return; }
                const ready = await picker.read();
                await assets.put(ready.assetId, ready.blob);
                go(store.create({ name: name.value, source: ready.source }).id);
            } });
        }
        async function readMapFile(file, page) {
            let opened;
            // Tipu nosaka pēc satura: dažas ierīces to nenorāda, un bez tā kartes failu vēlāk nevarētu pārnest.
            try { const safe = await routeMapFile.clean(file); opened = await engine.openFile(new File([safe], file.name, { type: safe.type }), { page }); }
            catch (e) {
                if (e.code === 'locked-file') throw Error(t('PDF ir aizsargāts ar paroli. Saglabā to bez paroles un mēģini vēlreiz.', 'The PDF is protected with a password. Save it without one and try again.'));
                if (e.code === 'no-page') throw Error(t('Šādas lapas PDF failā nav.', 'The PDF has no such page.'));
                throw Error(t('Šo failu neizdevās atvērt. Izmanto PNG, JPG, WebP vai PDF.', 'This file could not be opened. Use PNG, JPG, WebP or PDF.')); }
            if (page && page > opened.pageCount) throw Error(t('PDF ir tikai lapas: ', 'The PDF only has pages: ') + opened.pageCount);
            const id = await assets.identify(opened.blob), { widthPx, heightPx } = opened.source;
            return { ...id, blob: opened.blob, pageCount: opened.source.kind === 'pdf' ? opened.pageCount : null, source: { kind: opened.source.kind, ...id, fileName: file.name.slice(-255), page: opened.source.kind === 'pdf' ? page || 1 : null, widthPx, heightPx, georef: 'none', calibration: null,
                rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' } } };
        }
        // Savas kartes maiņa darba laikā. Punkti, maršruti un noformējums paliek; vietas pārrēķina dzinējs. Visu var atsaukt ar vienu soli.
        function replaceMap() {
            const now = project.source, filled = project.points.length > 0 || project.plan?.zones.length > 0, placed = model.placed(now);
            const others = store.list().filter(x => x.state === 'ok' && x.id !== project.id && x.value.source.kind !== 'online' && x.value.source.assetId !== now.assetId && (!filled || model.placed(x.value.source))).map(x => x.value);
            const picker = mapFilePicker(() => {}), option = (value, text) => h('option', { value }, text);
            const from = h('select', { onchange: paint }, option('file', t('Attēls vai PDF', 'Image or PDF')), others.length > 0 && option('map', t('Cita saglabāta karte', 'Another saved map')));
            const map = h('select', {}, others.map(p => option(p.id, p.name))), mapField = field(t('Karte', 'Map'), map);
            const how = (value, title, text, checked, disabled) => h('label', { class: 'map-way-row' }, h('input', { type: 'radio', name: 'replace-how', value, checked, disabled, onchange: paint }), h('span', {}, h('b', {}, title), h('small', { class: 'muted' }, text)));
            const ways = h('div', { class: 'map-ways', role: 'radiogroup', 'aria-label': t('Kāda ir jaunā karte', 'What the new map is') },
                how('same', t('Tā pati lapa, cits fails', 'The same sheet, another file'), t('Piemēram, labāka kvalitāte. Punkti un kalibrēšana paliek.', 'For example, a better scan. Points and calibration stay.'), filled && !placed, false),
                how('other', t('Cita karte', 'A different map'), !filled ? t('Pēc tam to kalibrē.', 'You calibrate it afterwards.') : placed ? t('Punkti paliek savās vietās dabā. Jauno karti vispirms saskaņo ar tiešsaistes karti.', 'Points keep their real places. The new map is first matched with the online map.') : t('Punktus var pārnest tikai no kalibrētas kartes. Vispirms kalibrē pašreizējo.', 'Points can only be moved from a calibrated map. Calibrate the current one first.'), !filled || placed, filled && !placed));
            const same = () => from.value === 'file' && ways.querySelector('input:checked').value === 'same';
            function paint() { picker.node.hidden = ways.hidden = from.value !== 'file'; mapField.hidden = from.value !== 'map'; }
            paint();
            form({ title: t('Nomainīt karti', 'Change the map'), ok: t('Nomainīt', 'Change'), done: picker.done, content: [h('p', { class: 'muted' }, t('Tagad: ', 'Now: ') + now.fileName), others.length > 0 && field(t('Jaunā karte', 'New map'), from), ways, picker.node, mapField], run: async () => {
                const id = project.id, other = from.value === 'map' && others.find(x => x.id === map.value);
                let next, blob;
                if (other) { next = other.source; blob = await assets.get(next.assetId); if (!blob) throw Error(t('Šīs kartes fails šajā ierīcē nav atrasts.', 'The file of this map is not on this device.')); }
                else { const ready = await picker.read(); next = ready.source; blob = ready.blob; }
                if (next.assetId === now.assetId && next.page === now.page) throw Error(t('Tas ir tas pats fails, kas jau ir kartē.', 'This is the file the map already has.'));
                if (same() && !engine.sameShape(now, next)) throw Error(t('Šim failam ir citas malu attiecības, tāpēc tā nav tā pati lapa. Izvēlies «Cita karte».', 'This file has different proportions, so it is not the same sheet. Choose “A different map”.'));
                let layerId = null;
                if (!same() && filled && !other) {
                    const found = await engine.matchCalibration({ source: next, blob, pairs: [], checks: [], excluded: [], targetM: 10, layerId: project.view?.under?.layerId || 'lvm-osm', manual: false, lang: lang === 'en' ? 'en' : 'lv', theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light' });
                    if (!found || found.pairs.length < 2) throw Error(t('Karte nav nomainīta: jaunā karte vēl nav saskaņota.', 'The map was not changed: the new map is not matched yet.'));
                    if (project?.id !== id) return;
                    next = engine.calibrate(next, found.pairs, { checks: found.checks, excluded: found.excluded, targetM: found.targetM }).source; layerId = found.layerId;
                }
                let changed;
                try { changed = engine.replaceSource(project, next, { samePicture: same() }); }
                catch (e) { if (e.code !== 'outside-map') throw e; throw Error(t('Karte nav nomainīta: ārpus jaunās kartes būtu punkti ', 'The map was not changed: these points would be outside the new map: ') + e.names.join(', ') + '.'); }
                if (!other) await assets.put(next.assetId, blob);
                const { taskScale: scale, under } = project.view || {};
                if (!commit(d => { for (const key of Object.keys(d)) if (key !== 'view' && !(key in changed)) delete d[key]; Object.assign(d, changed, { view: { ...(scale && { taskScale: scale }), ...((under || layerId) && { under: { on: true, opacity: 1, ...under, ...(layerId && { on: true, layerId }) } }) } }); })) throw Error(t('Neizdevās saglabāt. Nekas nav mainīts.', 'Could not save. Nothing was changed.'));
                editor?.replaced?.();
                say(t('Karte ir nomainīta. To var atsaukt.', 'The map has been changed. You can undo this.'));
            } });
        }
        // Tas pats fails citā ierīcē: pieņem tikai, ja kontrolsumma sakrīt, citādi punkti būtu nepareizās vietās.
        function relink() {
            const file = h('input', { type: 'file', accept: 'image/*,application/pdf,.routemap' });
            form({ title: t('Pievienot kartes failu', 'Attach the map file'), ok: t('Pievienot', 'Attach'), content: [h('p', { class: 'muted' }, project.source.fileName), field(t('Fails', 'File'), file), h('p', { class: 'muted' }, t('Der tas pats attēls vai PDF. Ja telefons attēlu pārveido, ierīcē, kurā karte ir, izvēlies «Saglabāt failā» un atver šeit iegūto .routemap.', 'Use the same image or PDF. If the phone converts the image, choose “Save to a file” on the device that has the map and open that .routemap here.'))], run: async () => {
                if (!file.files[0]) throw Error(t('Izvēlies kartes failu.', 'Choose a map file.'));
                // Lietotājam ir oriģināls; projekts zina tā attīrīto kopiju (vecāks projekts – pašu oriģinālu).
                let blob = /\.routemap$/i.test(file.files[0].name) ? (await routeMapFile.unpack(file.files[0], model, assets)).blob : await routeMapFile.clean(file.files[0]).catch(() => file.files[0]);
                if (!blob || (await assets.identify(blob)).sha256 !== project.source.sha256) blob = file.files[0];
                if ((await assets.identify(blob)).sha256 !== project.source.sha256) throw Error(t('Tas ir cits fails. Vajag tieši to pašu failu, ar kuru karte veidota.', 'This is a different file. The map needs exactly the file it was made with.'));
                await assets.put(project.source.assetId, blob);
                draw(true);
            } });
        }
        const fileName = name => name.normalize('NFD').replace(/[^\w -]/g, '').trim().slice(0, 80) || 'karte';
        async function saveFile(p) {
            const blob = p.source.assetId ? await assets.get(p.source.assetId) : null;
            if (p.source.assetId && !blob) { say(t('Kartes attēls šajā ierīcē nav atrasts, tāpēc failu nevar izveidot.', 'The map image is not on this device, so the file cannot be made.'), true); return; }
            const link = h('a', { href: URL.createObjectURL(await routeMapFile.pack(p, blob)), download: fileName(p.name) + '.routemap' });
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 60000);
            say(t('Kartes fails sagatavots.', 'The map file is ready.'));
        }
        function openFile() {
            const file = h('input', { type: 'file', accept: '.routemap,application/json' });
            form({ title: t('Atvērt kartes failu', 'Open a map file'), ok: t('Atvērt', 'Open'), content: [field(t('Fails .routemap', 'A .routemap file'), file)], run: async () => {
                if (!file.files[0]) throw Error(t('Izvēlies failu.', 'Choose a file.'));
                const { project: p, blob } = await routeMapFile.unpack(file.files[0], model, assets);
                if (blob) await assets.put(p.source.assetId, blob);
                go(store.importProject(p).id);
            } });
        }
        // Punkti, maršruti, laika plāns un zonas no GPX, V2 vai V1 plāna faila vai no citas saglabātas kartes. Vietas pārrēķina dzinējs.
        function takePoints() {
            const others = store.list().filter(x => x.state === 'ok' && x.id !== project.id && x.value.points.length).map(x => x.value), has = project.points.length > 0 || project.routes.length > 0;
            const option = (value, text, selected) => h('option', { value, selected }, text);
            const from = h('select', { onchange: paint }, option('file', t('Fails: GPX, V2 vai V1 plāns', 'File: GPX, V2 or V1 plan')), others.length > 0 && option('map', t('Cita saglabāta karte', 'Another saved map')));
            const file = h('input', { type: 'file', accept: '.gpx,.json,application/gpx+xml,application/json' }), map = h('select', { onchange: paintRoutes }, others.map(p => option(p.id, p.name))), part = h('select', {});
            const how = h('select', {}, option('add', t('Pievienot esošajiem', 'Add to the existing ones')), option('replace', t('Aizstāt esošos punktus un maršrutus', 'Replace the existing points and routes')));
            const zones = h('input', { type: 'checkbox', checked: true }), fileField = field(t('Fails', 'File'), file), mapField = h('div', { class: 'fields' }, field(t('Karte', 'Map'), map), field(t('Ko ņemt', 'What to take'), part));
            function paintRoutes() { const p = others.find(x => x.id === map.value); part.replaceChildren(option('', t('Visus punktus un maršrutus', 'All points and routes')), ...(p?.routes || []).filter(r => r.pointIds.length).map(r => option(r.id, t('Tikai maršrutu: ', 'Only the route: ') + r.name))); }
            function paint() { fileField.hidden = from.value !== 'file'; mapField.hidden = from.value !== 'map'; }
            paint(); paintRoutes();
            form({ title: t('Ņemt punktus un maršrutus', 'Take points and routes'), ok: t('Ņemt', 'Take'), content: [field(t('No kurienes', 'From'), from), fileField, mapField, has && field(t('Šajā kartē jau ir punkti', 'This map already has points'), how), h('div', { class: 'map-checks' }, h('label', {}, zones, t('Arī zonas', 'Zones too')))], run: async () => {
                if (from.value === 'file' && !file.files[0]) throw Error(t('Izvēlies failu.', 'Choose a file.'));
                if (from.value === 'file' && file.files[0].size > 10e6) throw Error(t('Fails ir pārāk liels.', 'The file is too large.'));
                const source = from.value === 'file' ? engine.readPlanFile(await file.files[0].text()) : others.find(x => x.id === map.value);
                const taken = engine.takeFrom(project, source, { replace: has && how.value === 'replace', routeIds: from.value === 'map' && part.value ? [part.value] : null, zones: zones.checked });
                if (!commit(d => { for (const key of ['points', 'routes', 'groups', 'look', 'plan', 'printProfiles']) if (taken.project[key]) d[key] = taken.project[key]; else delete d[key]; })) throw Error(t('Neizdevās saglabāt. Nekas nav mainīts.', 'Could not save. Nothing was changed.'));
                editor?.fit?.();
                say(t('Pievienoti punkti: ', 'Points added: ') + taken.points + t(', maršruti: ', ', routes: ') + taken.routes + (taken.zones ? t(', zonas: ', ', zones: ') + taken.zones : '') + t('. To var atsaukt.', '. You can undo this.'));
            } });
        }
        function form({ title, ok, content, run, done }) {
            const error = h('p', { class: 'field-err', role: 'alert' }), submit = h('button', { type: 'submit', class: 'primary' }, ok);
            const box = h('dialog', { class: 'map-dialog', 'aria-label': title, onclose: () => { done?.(); box.remove(); } }, h('form', { onsubmit: async e => {
                e.preventDefault();
                submit.disabled = true; error.textContent = '';
                try { await run(); box.close(); } catch (problem) { error.textContent = problem.code && typeof problem.code === 'string' ? explain(problem) : problem.message || t('Neizdevās.', 'It did not work.'); }
                submit.disabled = false;
            } }, h('h2', {}, title), content, error, h('div', { class: 'row map-actions' }, button(t('Atcelt', 'Cancel'), () => box.close()), submit)));
            document.body.append(box);
            box.showModal();
        }
        // Pie kartes sarakstā un pirms nodošanas: vai piesaiste ir pārbaudīta neatkarīgos punktos.
        function accuracyChip(source) { const x = model.accuracy(engine, source, lang === 'en'); return x && chip(x.title, x.state === 'outside' ? 'warn' : x.state === 'within' ? 'ok' : ''); }
        function accuracyNote() {
            const x = model.accuracy(engine, project.source, lang === 'en');
            if (!x || x.state === 'within') return null;
            return h('p', { class: 'map-warn' }, x.title + '. ' + (x.state === 'unchecked' ? t('Koordinātas kartītē var būt neprecīzas. Kalibrēšanā pievieno pārbaudes punktus.', 'Coordinates on the card may be inaccurate. Add check points in calibration.')
                : t('Pārbaudes punkti: ', 'Check points: ') + x.checks + t('; robeža ', '; limit ') + x.limit + t('. Kartīti var izveidot arī tā.', '. The card can still be created.')));
        }
        function item(entry) {
            if (entry.state !== 'ok') return h('li', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, entry.name || t('Karte bez nosaukuma', 'Unnamed map')), chip(entry.state === 'newer' ? t('Jaunāka versija', 'Newer version') : t('Bojāts ieraksts', 'Damaged record'), 'warn')),
                h('p', { class: 'muted' }, entry.state === 'newer' ? t('Karte veidota jaunākā programmā. Dati nav mainīti; atjauno lapu, lai to atvērtu.', 'Made in a newer program. The data is unchanged; reload the page to open it.') : t('Šo ierakstu nevar atvērt. Dati nav dzēsti.', 'This record cannot be opened. The data has not been deleted.')));
            const p = entry.value, latest = store.versions(p.id)[0];
            return h('li', { class: 'card' },
                h('div', { class: 'row' }, h('h2', {}, h('a', { href: '#' + p.id }, p.name)), p.source.georef === 'none' && chip(t('Nekalibrēta', 'Not calibrated'), 'warn'), p.source.georef === 'scaled' && chip(t('Tikai mērogs', 'Scale only')), accuracyChip(p.source), p.grid.simulation && chip(t('Simulēts režģis', 'Simulated grid')),
                    latest ? chip(latest.number + '. ' + t('versija', 'version'), latest.projectRevision === p.revision ? 'ok' : 'warn') : chip(t('Nav publicēta', 'Not published'))),
                h('p', { class: 'muted' }, t('Punkti: ', 'Points: ') + p.points.length + ' · ' + t('maršruti: ', 'routes: ') + p.routes.length + ' · ' + t('mainīta ', 'changed ') + when(p.updated)),
                h('div', { class: 'row map-actions' },
                    group && p.status !== 'archived' && button(t('Izmantot šai grupai', 'Use for this group'), () => go(p.id, 'cards'), 'sm primary'),
                    button(t('Dublēt', 'Duplicate'), () => allowed('map.new') && ask({ title: t('Dublēt karti', 'Duplicate map'), value: (p.name.slice(0, 110) + t(' (kopija)', ' (copy)')), ok: t('Dublēt', 'Duplicate'), run: name => go(store.duplicate(p.id, name).id) }), 'sm'),
                    button(t('Saglabāt failā', 'Save to a file'), () => saveFile(p).catch(() => say(t('Failu neizdevās izveidot.', 'The file could not be made.'), true)), 'sm'),
                    button(p.status === 'archived' ? t('Atjaunot', 'Restore') : t('Arhivēt', 'Archive'), () => { if (attempt(() => store.setStatus(p.id, p.status === 'archived' ? 'active' : 'archived'), p.status === 'archived' ? t('Karte atjaunota.', 'Map restored.') : t('Karte pārvietota uz arhīvu.', 'Map moved to the archive.'))) draw(); }, 'sm'),
                    p.status === 'archived' && !latest && button(t('Dzēst', 'Delete'), () => ask({ title: t('Dzēst karti?', 'Delete the map?'), text: '«' + p.name + '» ' + t('tiks neatgriezeniski dzēsta no šīs ierīces.', 'will be permanently deleted from this device.'), ok: t('Dzēst', 'Delete'), danger: true, run: () => { store.remove(p.id); draw(); } }), 'sm danger')));
        }

        // ---- Karte: katru lauku saglabā uzreiz, kad to pabeidz rediģēt
        function commit(change, redraw = false) {
            const draft = model.copy(project);
            change(draft);
            const saved = attempt(() => store.save(draft), t('Saglabāts.', 'Saved.'));
            if (saved) { if (saved.value.revision !== project.revision) { history.push(project); if (history.length > 50) history.shift(); } project = saved.value; root.querySelectorAll('[data-revision]').forEach(n => { n.textContent = revisionText(); }); }
            if (redraw && saved && !editor?.show) draw();
            else if (saved) editor?.sync?.();
            return !!saved;
        }
        // Atsauc pēdējo satura izmaiņu kā jaunu redakciju; publicētās versijas tas neskar.
        function undo() {
            const before = history.pop();
            if (!before) return false;
            const saved = attempt(() => store.save(model.withContent(project, before)), t('Izmaiņa atsaukta.', 'Change undone.'));
            if (!saved) { history.push(before); return false; }
            project = saved.value;
            root.querySelectorAll('[data-revision]').forEach(n => { n.textContent = revisionText(); });
            return true;
        }
        const revisionText = () => t('Redakcija ', 'Revision ') + project.revision;
        function edit(props, get, set) {
            const input = h(props.options ? 'select' : 'input', { ...props, options: undefined, named: undefined, disabled: readOnly, onchange: () => {
                const value = input.value.trim(), wrong = !props.named ? '' : !value ? t('Nosaukums nedrīkst būt tukšs.', 'The name cannot be empty.')
                    : props.named === 'point' && /[,;]/.test(value) ? t('Punkta nosaukumā nelieto komatu vai semikolu.', 'Do not use a comma or semicolon in a point name.') : '';
                if (wrong) say(wrong, true);
                if (!wrong && commit(d => set(d, value))) input.removeAttribute('aria-invalid');
                else input.setAttribute('aria-invalid', 'true');
            } }, (props.options || []).map(([value, label]) => h('option', { value, selected: value === get(project) }, label)));
            if (!props.options) input.value = get(project);
            return input;
        }
        // Karte, maršruts un noformējums ir vienas atvērtas kartes darba režīmi; pārējie ir atsevišķas lapas.
        const STUDIO = ['', 'route', 'style', ...(engine.cartography ? ['symbols'] : [])];
        const TABS = () => [['', t('Karte', 'Map')], ['route', t('Maršruts', 'Route')], ['style', t('Noformējums', 'Style')], ...(engine.cartography ? [['symbols', t('Apzīmējumi', 'Symbols')]] : []), ...(engine.planPrint ? [['print', t('Druka', 'Print')]] : []), ['versions', t('Versijas', 'Versions')], ['cards', t('Nodot RouteCards', 'Send to RouteCards')]];
        // Telefonā galvene kartes skatā ir paslēpta, tāpēc ceļvedis ir arī kartes joslā.
        const guide = () => typeof routeGuide !== 'undefined' && routeGuide && h('button', { type: 'button', class: 'iconbtn ghost map-guide', 'data-guide-open': '', 'aria-label': t('Ceļvedis', 'Guide'), title: t('Ceļvedis', 'Guide') }, '?');
        const allMaps = () => h('a', { href: '#', class: 'map-back' }, routeMapIcon('back'), t('Visas kartes', 'All maps'));
        // Telefonā lapas galvene kartes skatā ir paslēpta, tāpēc ceļš uz RouteMaster ir arī kartes joslā.
        const toMaster = () => home && h('a', { href: home, class: 'map-back map-home', 'aria-label': t('Atpakaļ uz RouteMaster', 'Back to RouteMaster') }, 'RouteMaster');
        const tabs = tab => h('nav', { class: 'map-tabs', 'aria-label': t('Kartes sadaļas', 'Map sections') }, TABS().map(([id, label]) => h('a', { href: '#' + project.id + (id ? '/' + id : ''), 'aria-current': id === (tab === 'points' ? '' : tab) && 'page' }, id === 'cards' ? [label.slice(0, -' RouteCards'.length), h('span', { class: 'tab-rest' }, ' RouteCards')] : label)),
            // To pašu maršrutu var lietot arī orientēšanās distancei.
            courseLink && !readOnly && project.routes.length > 0 && h('a', { class: 'map-use-go', href: courseLink(project.id, currentRoute().id) }, t('Izmantot RouteGo', 'Use in RouteGo')));
        function detail(tab) {
            readOnly = project.status === 'archived';
            const views = { points, versions, cards, print: printView };
            title = tabs(tab);
            return [h('div', { class: 'map-bar' },
                allMaps(),
                h('div', { class: 'map-title' }, field(t('Kartes nosaukums', 'Map name'), edit({ type: 'text', maxlength: 120, named: 'map' }, p => p.name, (d, v) => { d.name = v; })), h('span', { class: 'muted', 'data-revision': true }, revisionText())),
                guide(), toMaster(), title),
                readOnly && h('p', { class: 'map-warn' }, t('Karte ir arhīvā, un to nevar mainīt.', 'The map is archived and cannot be changed.')),
                ...(views[tab] || (() => editorView(STUDIO.includes(tab) ? tab : '')))()
            ];
        }
        const keepView = (view, tell) => { try { project = store.save({ ...project, view }); } catch (e) { if (!e.code) throw e; if (tell) say(explain(e), true); } };
        // Uzdevuma mērogs, pēc kura dalībnieks mēra: vadītāja izvēle, citādi dalībnieka drukas kartes mērogs.
        // Izdotajā kartītē tas iesalst (`cfg.scale`); kartes tuvināšana to nemaina.
        const taskScale = () => project.grid.simulation?.scale || project.view?.taskScale || project.printProfiles.find(p => p.audience === 'participant' && p.extent.scale)?.extent.scale || 25000;
        const taskScales = () => project.grid.simulation ? [taskScale()] : [...new Set([...engine.scales.MAP_SCALES, taskScale(), ...project.printProfiles.map(x => x.extent.scale).filter(Boolean)])].sort((a, b) => a - b);
        const setTaskScale = n => keepView({ ...project.view, taskScale: n }, true);
        const ownTaskScale = done => ask({ title: t('Uzdevuma mērogs 1:', 'Task scale 1:'), value: String(taskScale()), ok: t('Lietot', 'Use'), run: v => { const n = +String(v).replace(/^\s*1\s*:/, '').replace(/\s/g, ''); if (!engine.scales.isMapScale(n)) throw Error(t('Ieraksti veselu skaitli no 1000 līdz 1 000 000.', 'Enter a whole number from 1000 to 1,000,000.')); setTaskScale(n); done(); } });
        function editorView(tab) {
            editor = routeMapEditor.open({ divider, h, t, english: () => lang === 'en', button, field, edit, commit, undo, canUndo: () => history.length > 0, say, explain, engine, assets, relink, tab, routePanel, fileName, take: engine.takeFrom && takePoints, replaceMap: engine.replaceSource && replaceMap, project: () => project, route: currentRoute, readOnly: () => readOnly,
                // Skats nav satura izmaiņa: neveido redakciju un nerāda paziņojumu.
                saveView: view => keepView({ ...view, ...(project.view?.taskScale && { taskScale: project.view.taskScale }), ...(project.view?.under && { under: project.view.under }) }),
                saveUnder: under => keepView({ ...project.view, under }),
                ask, taskScale, taskScales, setTaskScale, ownTaskScale });
            return [editor.node];
        }
        // Drukā izvēlēto vietu un mērogu parāda arī sadaļā «Karte». Uzdevuma mērogu maina tikai dalībnieka lapa, ja tas bija izvēlēts ar roku.
        function showPrinted(place, scale, learner) {
            if (!engine.viewAt) return;
            const { taskScale: task, under } = project.view || {};
            keepView({ ...engine.viewAt(project, place, scale), ...(task && { taskScale: learner && !project.grid.simulation ? scale : task }), ...(under && { under }) }, true);
        }
        // Tā pati zīme arī sadaļās, kurās kartes nav.
        const simulationMark = () => { const s = project.grid.simulation, x = s && model.simulationText(s, lang === 'en'); return s && h('p', { class: 'map-sim' }, h('b', {}, x.mark), ' · ', x.note + '. ' + x.real + '.'); };
        function printView() {
            const issued = store.versions(project.id)[0], newer = issued && !model.sameMap(project, issued.snapshot) && h('p', { class: 'map-warn' },
                t('Karte ir mainīta pēc ' + issued.number + '. versijas publicēšanas. Šeit drukā jaunāko, vēl nepublicēto karti. ', 'The map has changed since version ' + issued.number + ' was published. This prints the newest, unpublished map. '),
                h('a', { href: versionLink(issued.id, 'participant') }, t('Drukāt izdoto versiju', 'Print the issued version')));
            editor = routeMapPrint.open({ divider, showPrinted, setTaskScale, h, t, button, field, commit, ask, say, explain, engine, assets, fileName, newer, english: () => lang === 'en', project: () => project, readOnly: () => readOnly });
            return [editor.node];
        }

        // ---- Konkrēta publicētā versija no kartītes vai aktivitātes: apskatīt, izdrukāt, labot projektā. Pati versija nemainās.
        const versionLink = (id, view = '') => '#version/' + id + (view && '/' + view);
        function versionView(id, view) {
            const version = store.version(id), { snapshot } = version;
            const linked = store.list().find(x => x.id === version.projectId && x.state === 'ok');
            if (view === 'edit') {
                if (linked) { project = null; location.replace('#' + version.projectId); say(t('Atvērts saistītais projekts. Izdotā versija nemainās: pēc labojumiem publicē jaunu versiju.', 'The linked project is open. The issued version stays as it is: publish a new version after your changes.')); return null; }
                const made = store.fromVersion(id, snapshot.name);
                location.replace('#' + made.id);
                say(t('Projekta šajā ierīcē vairs nav, tāpēc no versijas izveidots jauns.', 'The project is no longer on this device, so a new one was made from the version.'));
                return null;
            }
            const printing = ['participant', 'instructor'].includes(view) && engine.planPrint;
            project = { ...model.copy(snapshot), schema: 'map.project', v: version.v, id: version.projectId, status: 'active', revision: version.projectRevision, created: version.publishedAt, updated: version.publishedAt, copiedFrom: null };
            readOnly = true;
            if (printing) editor = printVersion(view);
            else editor = routeMapEditor.open({ divider, h, t, english: () => lang === 'en', button, field, edit, commit: () => false, undo: () => false, canUndo: () => false, say, explain, engine, assets, relink, tab: '', fixed: true, routePanel, fileName, project: () => project, route: currentRoute, readOnly: () => true, saveView() {} });
            const link = (label, to, on) => h('a', { href: versionLink(id, to), 'aria-current': on && 'page' }, label);
            return [h('div', { class: 'map-bar' }, allMaps(),
                h('div', { class: 'map-title' }, h('b', { class: 'map-name' }, snapshot.name), h('span', { class: 'chip ok' }, version.number + '. ' + t('versija', 'version'))),
                h('nav', { class: 'map-tabs', 'aria-label': t('Versijas darbības', 'Version actions') }, link(t('Skatīt karti', 'View map'), '', !printing), engine.planPrint && link(t('Drukāt dalībniekam', 'Print for participant'), 'participant', printing && view === 'participant'), engine.planPrint && link(t('Drukāt vadītājam', 'Print for instructor'), 'instructor', printing && view === 'instructor'),
                    link(linked ? t('Labot projektā', 'Edit the project') : t('Izveidot projektu no versijas', 'Make a project from the version'), 'edit'))), editor.node];
        }
        // Drukas iestatījumus šeit var pielāgot šai drukai; tos neglabā, un kartes saturs ir tieši tāds, kāds izdots.
        function printVersion(audience) {
            if (!project.printProfiles.some(p => p.audience === audience)) project.printProfiles.push(routeMapPrint.profile(project, audience, 'pp-print', audience === 'participant' ? t('Dalībnieka karte', 'Participant map') : t('Vadītāja karte', 'Instructor map')));
            project.printProfiles = project.printProfiles.filter(p => p.audience === audience);
            const change = work => { const draft = model.copy(project); work(draft); const next = { ...project, printProfiles: draft.printProfiles }; if (!attempt(() => model.validateProject(next))) return false; project = next; return true; };
            return routeMapPrint.open({ divider, h, t, button, field, commit: change, ask, say, explain, engine, assets, fileName, fixed: true, english: () => lang === 'en', project: () => project, readOnly: () => false });
        }
        // Rokturis starp karti un paneli, tāds pats kā RouteWrite: datorā maina platumu, telefonā augstumu. Izvēle paliek šajā ierīcē.
        const SPLIT = 'route-suite:v1:map-split', split = (() => { try { return JSON.parse(localStorage.getItem(SPLIT)) || {}; } catch { return {}; } })();
        const paintSplit = () => { for (const [name, key] of [['--side', 'w'], ['--tall', 'h']]) if (split[key] > 0) document.documentElement.style.setProperty(name, split[key] + 'px'); else document.documentElement.style.removeProperty(name); };
        paintSplit();
        // iPhone pārlūkā tāda pati aizsardzība kā `touch-action`: divi pirksti tuvina karti, nevis lapu.
        document.addEventListener('gesturestart', e => { if (document.querySelector('.map-page .studio, .vcm-online')) e.preventDefault(); }, { passive: false });
        let hintUntil = 0;
        function divider(panel) {
            const bar = h('div', { class: 'map-divider', role: 'separator', tabindex: 0, 'aria-label': t('Kartes un paneļa izmērs', 'Map and panel size') });
            // Uzraksts pasaka, ko rokturis maina. To rāda uz brīdi, kamēr rokturis vēl nav lietots, un vēlāk, kad uz tā uzved peli.
            const isNew = () => { try { return !localStorage.getItem(SPLIT); } catch { return false; } };
            if (isNew()) hintUntil ||= Date.now() + 15000;
            const left = hintUntil - Date.now(), label = h('span', { class: 'map-divider-label' + (isNew() && left > 0 ? ' is-new' : ''), 'aria-hidden': 'true' }, t('Pavelc: karte lielāka vai iestatījumi platāki', 'Drag: larger map or wider settings'));
            if (left > 0) setTimeout(() => label.classList.remove('is-new'), left);
            bar.append(label);
            const flat = () => getComputedStyle(bar).cursor === 'row-resize', side = () => (panel || bar.parentElement).getBoundingClientRect();
            const tell = () => { const f = flat(), box = side(); bar.setAttribute('aria-orientation', f ? 'horizontal' : 'vertical'); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', 100); bar.setAttribute('aria-valuenow', Math.round(f ? box.height / innerHeight * 100 : box.width / innerWidth * 100)); };
            const save = () => { // glabā to, kas tiešām redzams: robežas nosaka lapas stils
                const box = side();
                if (flat()) { if (split.h) split.h = Math.round(box.height); } else if (split.w) split.w = Math.round(box.width);
                paintSplit(); tell();
                try { localStorage.setItem(SPLIT, JSON.stringify(split)); } catch { /* bez krātuves izvēle paliek līdz lapas aizvēršanai */ }
            };
            let start = null;
            bar.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const box = side(); start = { x: e.clientX, y: e.clientY, w: box.width, h: box.height }; bar.setPointerCapture(e.pointerId); bar.classList.add('is-dragged'); });
            bar.addEventListener('pointermove', e => { if (!start) return; if (flat()) split.h = Math.max(1, start.h + start.y - e.clientY); else split.w = Math.max(1, start.w + start.x - e.clientX); paintSplit(); });
            bar.addEventListener('lostpointercapture', () => { if (!start) return; start = null; bar.classList.remove('is-dragged'); label.classList.remove('is-new'); save(); });
            bar.addEventListener('dblclick', () => { delete split[flat() ? 'h' : 'w']; save(); });
            bar.addEventListener('focus', tell);
            bar.addEventListener('keydown', e => {
                const f = flat(), by = (f ? { ArrowUp: 24, ArrowDown: -24 } : { ArrowLeft: 24, ArrowRight: -24 })[e.key];
                if (!by) return;
                e.preventDefault(); e.stopPropagation();
                const box = side(); split[f ? 'h' : 'w'] = Math.max(1, (f ? box.height : box.width) + by); paintSplit(); save();
            });
            return bar;
        }
        function routePicker() {
            const r = currentRoute();
            return h('div', { class: 'row map-routes' }, r && field(t('Maršruts', 'Route'), h('select', { onchange: e => { routeId = e.target.value; draw(); } }, project.routes.map(x => h('option', { value: x.id, selected: x === r }, x.name)))),
                !readOnly && button(t('Jauns maršruts', 'New route'), () => ask({ title: t('Jauns maršruts', 'New route'), value: t('Maršruts ', 'Route ') + (project.routes.length + 1), ok: t('Izveidot', 'Create'), run: name => { let id; if (commit(d => { id = routeMapEdits.addRoute(d, name); })) { routeId = id; draw(); } } })),
                r && !readOnly && button(t('Pārdēvēt', 'Rename'), () => ask({ title: t('Maršruta nosaukums', 'Route name'), value: r.name, ok: t('Saglabāt', 'Save'), run: name => { commit(d => { d.routes.find(x => x.id === r.id).name = name; }, true); } })),
                r && !readOnly && project.routes.length > 1 && button(t('Dzēst maršrutu', 'Delete route'), () => { if (commit(d => routeMapEdits.removeRoute(d, r.id))) { routeId = null; draw(); } }, 'danger'));
        }
        function points() {
            const roles = [['start', t('Starts', 'Start')], ['control', t('Kontrolpunkts', 'Control')], ['finish', t('Finišs', 'Finish')]];
            return [
                project.points.length ? h('ul', { class: 'map-list' }, project.points.map((p, i) => h('li', { class: 'card map-point' },
                    field(t('Nosaukums', 'Name'), edit({ type: 'text', maxlength: 10, named: 'point' }, x => x.points[i].name, (d, v) => { d.points[i].name = v; })),
                    field(t('Veids', 'Type'), edit({ options: roles }, x => x.points[i].role, (d, v) => { routeMapEdits.setRole(d, d.points[i].id, v); setTimeout(draw); })),
                    field(t('Simbols', 'Symbol'), edit({ options: routeMapEdits.symbolOptions(engine, lang === 'en', p.symbol) }, x => x.points[i].symbol, (d, v) => { d.points[i].symbol = v; })),
                    field(t('Leģenda', 'Description'), edit({ type: 'text', maxlength: 120 }, x => x.points[i].legend, (d, v) => { d.points[i].legend = v; })),
                    field(t('Marķējums dabā', 'Marking on site'), edit({ type: 'text', maxlength: 20 }, x => x.points[i].code, (d, v) => { d.points[i].code = v; })),
                    field(t('Piezīmes vadītājam', 'Notes for the instructor'), edit({ type: 'text', maxlength: 200 }, x => x.points[i].notes, (d, v) => { d.points[i].notes = v; }))))) : h('div', { class: 'card quiet' }, h('h2', {}, t('Kartē nav punktu', 'The map has no points'))),
                project.points.length > 0 && groups()
            ];
        }
        // Grupas ir vadītājam: drukā ar vienu pogu parāda tikai vienas grupas punktus. Dalībnieka kartē tās nenonāk.
        function groups() {
            return h('div', { class: 'card map-groups' }, h('div', { class: 'row' }, h('h2', {}, t('Punktu grupas', 'Point groups')), h('span', { class: 'spacer' }),
                !readOnly && button(t('Jauna punktu grupa', 'New point group'), () => ask({ title: t('Jauna punktu grupa', 'New point group'), value: t('Grupa ', 'Group ') + (project.groups.length + 1), ok: t('Izveidot', 'Create'), run: name => { commit(d => { routeMapEdits.addGroup(d, name); }, true); } }))),
                h('p', { class: 'muted' }, t('Drukas studijā ar grupu var izvēlēties, kurus punktus rādīt. Viens punkts drīkst būt vairākās grupās.', 'In the print studio a group chooses which points to show. A point can be in several groups.')),
                project.groups.map(g => h('div', { class: 'map-group', role: 'group', 'aria-label': g.name }, h('div', { class: 'row' }, h('b', {}, g.name), h('span', { class: 'muted' }, String(g.pointIds.length)), h('span', { class: 'spacer' }),
                    !readOnly && button(t('Pārdēvēt', 'Rename'), () => ask({ title: t('Grupas nosaukums', 'Group name'), value: g.name, ok: t('Saglabāt', 'Save'), run: name => { commit(d => { d.groups.find(x => x.id === g.id).name = name; }, true); } }), 'sm'),
                    !readOnly && button(t('Dzēst grupu', 'Delete group'), () => commit(d => { d.groups = d.groups.filter(x => x.id !== g.id); }, true), 'sm danger')),
                    h('div', { class: 'map-checks' }, project.points.map(p => { const box = h('input', { type: 'checkbox', checked: g.pointIds.includes(p.id), disabled: readOnly, onchange: () => { if (!commit(d => routeMapEdits.inGroup(d, g.id, p.id, box.checked), true)) box.checked = !box.checked; } }); return h('label', {}, box, p.name); })))));
        }
        // Maršruta režīma panelis blakus kartei: secība, nosaukumi un punktu pievienošana.
        function routePanel({ select, selected }) {
            const r = currentRoute(), names = Object.fromEntries(project.points.map(p => [p.id, p.name]));
            if (!r) return [h('p', { class: 'muted' }, t('Maršruta vēl nav. ', 'No route yet. ') + (project.points.length > 1 ? t('Izveido to no visiem punktiem vai izvēlies «Savienot» un klikšķini uz punktiem kartē.', 'Create it from all points, or choose “Connect” and click points on the map.') : t('Maršrutam vajag vismaz divus punktus.', 'A route needs at least two points.'))),
                project.points.length > 1 && !readOnly && button(t('Izveidot no visiem punktiem', 'Create from all points'), () => commit(d => { routeMapEdits.addRoute(d, t('Maršruts', 'Route'), d.points.map(p => p.id).slice(0, 61)); }, true), 'primary')];
            const change = work => commit(d => work(d.routes.find(x => x.id === r.id).pointIds), true);
            const add = h('select', { 'aria-label': t('Punkts, ko pievienot', 'Point to add') }, project.points.map(p => h('option', { value: p.id }, p.name)));
            return [
                routePicker(),
                h('h3', {}, t('Punktu secība', 'Point order')), h('p', { class: 'muted' }, t('Posmi: ', 'Legs: ') + Math.max(0, r.pointIds.length - 1) + t('. Vienu punktu drīkst iekļaut vairākkārt.', '. A point may appear more than once.')),
                h('ol', { class: 'map-order' }, r.pointIds.map((id, i) => h('li', { class: id === selected ? 'on' : '', ...dragging(i, change) }, !readOnly && h('span', { class: 'map-grip', 'aria-hidden': 'true', title: t('Pavelc, lai mainītu secību', 'Drag to change the order') }, '⠿'), button(h('b', {}, names[id]), () => select(id), 'map-order-name', { 'aria-pressed': String(id === selected) }), h('span', { class: 'spacer' }),
                    button('↑', () => change(x => x.splice(i - 1, 2, x[i], x[i - 1])), 'iconbtn', { disabled: readOnly || i === 0, 'aria-label': names[id] + ': ' + t('agrāk', 'earlier') }),
                    button('↓', () => change(x => x.splice(i, 2, x[i + 1], x[i])), 'iconbtn', { disabled: readOnly || i === r.pointIds.length - 1, 'aria-label': names[id] + ': ' + t('vēlāk', 'later') }),
                    button('×', () => change(x => x.splice(i, 1)), 'iconbtn', { disabled: readOnly, 'aria-label': names[id] + ': ' + t('izņemt no maršruta', 'remove from route') })))),
                !readOnly && project.points.length > 0 && h('div', { class: 'row map-add' }, add, button(t('Pievienot beigās', 'Add to the end'), () => change(x => x.push(add.value)), '', { disabled: r.pointIds.length > 60 })),
                !readOnly && r.pointIds.length > 0 && h('div', { class: 'map-gap' }, button(t('Pārdēvēt punktus pēc secības', 'Rename points in order'), () => renamePoints(r), 'sm'))
            ];
        }
        // Datorā punktu var pārvilkt; bultiņas paliek telefonam un tastatūrai.
        let dragged = -1;
        const dragging = (i, change) => readOnly ? {} : {
            draggable: 'true', ondragstart: e => { dragged = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); }, ondragend: () => { dragged = -1; },
            ondragover: e => { if (dragged < 0) return; e.preventDefault(); e.currentTarget.classList.toggle('drop-after', i > dragged); e.currentTarget.classList.toggle('drop-before', i < dragged); },
            ondragleave: e => e.currentTarget.classList.remove('drop-after', 'drop-before'),
            ondrop: e => { e.preventDefault(); const from = dragged; dragged = -1; e.currentTarget.classList.remove('drop-after', 'drop-before'); if (from >= 0 && from !== i) change(x => x.splice(i, 0, ...x.splice(from, 1))); }
        };
        function renamePoints(r) {
            const style = h('select', {}, [['numbers', t('Cipari: 1, 2, 3', 'Numbers: 1, 2, 3')], ['letters', t('Burti: A, B, C', 'Letters: A, B, C')]].map(([value, label]) => h('option', { value }, label))), prefix = h('input', { type: 'text', maxlength: 5, value: 'KP' });
            form({ title: t('Pārdēvēt punktus pēc secības', 'Rename points in order'), ok: t('Pārdēvēt', 'Rename'), content: [h('p', { class: 'muted' }, t('Starts kļūst par S, finišs par F. Punktus ārpus maršruta nosauc pēc tam. To var atsaukt.', 'The start becomes S and the finish F. Points outside the route are named afterwards. You can undo this.')), field(t('Kontrolpunkti', 'Controls'), style), field(t('Teksts pirms tā', 'Text before it'), prefix)], run: async () => {
                if (/[,;]/.test(prefix.value)) throw Error(t('Punkta nosaukumā nelieto komatu vai semikolu.', 'Do not use a comma or semicolon in a point name.'));
                commit(d => routeMapEdits.rename(d, r.pointIds, { style: style.value, prefix: prefix.value.trim() }), true);
            } });
        }
        // Tieši tas projekts, ko saņem dalībnieks: vadītājs redz to pašu, nevis savu karti ar paslēptām daļām.
        function participantPreview() {
            const place = h('div', {});
            const show = button(t('Apskatīt kā dalībnieks', 'View as participant'), async () => {
                show.disabled = true;
                let map, closed = false;
                editor?.close();
                editor = { close() { closed = true; map?.destroy(); map = null; } };
                try {
                    const seen = routeMapParticipant.toProject(routeMapParticipant.from(model.publishedFrom(project, { id: 'preview', number: 1, now: project.updated }), { routeId: currentRoute()?.id || null, answers: 'lks92' }).data), id = seen.source.assetId;
                    const blob = id ? await assets.get(id) : null;
                    if (closed) return;
                    if (id && !blob) { place.replaceChildren(h('p', { class: 'map-warn' }, t('Kartes fails šajā ierīcē nav atrasts.', 'The map file is not on this device.'))); return; }
                    const canvas = h('div', { class: 'map-canvas map-gap', role: 'application', 'aria-label': t('Dalībnieka karte', 'Participant map') });
                    place.replaceChildren(canvas);
                    map = engine.createMap(canvas, { project: seen, mode: 'select', selectedId: null, readOnly: true, assets: id ? { [id]: blob } : {}, ...routeMapParticipant.marks(), lang: lang === 'en' ? 'en' : 'lv' });
                } catch (e) { if (!e.code) console.error(e); if (!closed) say(e.code ? explain(e) : t('Karti neizdevās parādīt.', 'The map could not be shown.'), true); }
            });
            return h('div', { class: 'map-gap' }, show, place);
        }
        function versions() {
            const list = store.versions(project.id), current = list[0]?.projectRevision === project.revision;
            const view = [['points', t('Punkti', 'Points')], ['names', t('Punktu nosaukumi', 'Point names')], ['route', t('Maršruta līnija', 'Route line')], ['grid', t('Režģis', 'Grid')]];
            return [simulationMark(),
                h('div', { class: 'card' }, h('h2', {}, t('Ko redz dalībnieks', 'What the participant sees')), h('p', { class: 'muted' }, t('Marķējums dabā, piezīmes un aprēķini dalībnieka kartē nenonāk nekad.', 'Site markings, notes and calculations never reach the participant map.')),
                    h('p', { class: 'muted' }, t('Tas attiecas uz interaktīvo karti RouteWrite. Drukātajai kartei to nosaka drukas iestatījumi.', 'This applies to the interactive map in RouteWrite. The printed map follows its print setup.')),
                    // Maršruta līnija iet caur visiem punktiem, tāpēc ar paslēptiem punktiem tā atklātu to vietas.
                    h('div', { class: 'map-checks' }, view.map(([key, label]) => { const box = h('input', { type: 'checkbox', checked: project.participantView[key], disabled: readOnly || (key === 'route' && !project.participantView.points && !project.participantView.route) || (key === 'grid' && !model.placed(project.source)), onchange: () => { if (commit(d => { d.participantView[key] = box.checked; if (key === 'points' && !box.checked) d.participantView.route = false; })) draw(); else box.checked = !box.checked; } }); return h('label', {}, box, label); })),
                    !project.participantView.points && h('p', { class: project.participantView.route ? 'map-warn' : 'muted map-gap' }, project.participantView.route ? t('Maršruta līnija atklāj paslēpto punktu vietas. Izslēdz to.', 'The route line reveals where the hidden points are. Turn it off.') : t('Kamēr punkti ir paslēpti, maršruta līniju nerāda: tā atklātu punktu vietas.', 'While points are hidden, the route line stays off: it would reveal where they are.')),
                    project.participantView.points && h('p', { class: 'muted map-gap' }, t('Ja punkts interaktīvajā kartē ir redzams, zinošs dalībnieks tā koordinātu var izrēķināt arī ar palīgprogrammu. Pārbaudes darbam drošāka ir izdrukāta karte.', 'If a point is visible on the interactive map, a skilled participant could work out its coordinates with a tool. A printed map is safer for a test.')),
                    participantPreview()),
                h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, t('Publicētās versijas', 'Published versions')), h('span', { class: 'spacer' }),
                    button(t('Publicēt ', 'Publish version ') + ((list[0]?.number || 0) + 1) + t('. versiju', ''), () => { if (allowed('map.issue') && attempt(() => store.publish(project.id), t('Versija publicēta.', 'Version published.'))) draw(); }, 'primary', { disabled: readOnly || current })),
                    h('p', { class: 'muted' }, !list.length ? t('Publicēšana iesaldē karti. Vēlāki labojumi izdoto darbu nemaina.', 'Publishing freezes the map. Later edits do not change issued work.') : current ? t('Karte sakrīt ar jaunāko versiju.', 'The map matches the latest version.') : t('Karte ir mainīta pēc publicēšanas. Izdotās versijas palikušas, kā bija.', 'The map was changed after publishing. Issued versions are unchanged.')),
                    h('ul', { class: 'map-versions' }, list.map(v => h('li', {}, h('div', {}, h('b', {}, v.number + '. ' + t('versija', 'version')), h('span', { class: 'muted' }, ' · ' + v.snapshot.name + ' · ' + when(v.publishedAt))), h('span', { class: 'spacer' }), h('a', { class: 'btn sm', href: versionLink(v.id) }, t('Skatīt un drukāt', 'View and print')),
                        button(t('Izveidot karti no šīs versijas', 'Create a map from this version'), () => allowed('map.new') && ask({ title: t('Jauna karte no versijas', 'New map from version'), value: v.snapshot.name.slice(0, 105) + ' (' + v.number + t('. versija)', ')'), ok: t('Izveidot', 'Create'), run: name => go(store.fromVersion(v.id, name).id) }), 'sm')))))
            ];
        }
        function cards() {
            const r = currentRoute();
            rules = { ...(rules || model.copy(model.DEFAULTS)), printScale: taskScale() };
            // Ar MGRS režģi dalībnieka kartē var izsniegt kartīti, kurā koordinātas un leņķus nevērtē (attālums, leģenda, marķējums).
            const screenMgrs = project.participantView.grid && project.grid.type === 'mgrs', anyMgrs = screenMgrs || project.printProfiles.some(x => x.audience === 'participant' && x.grid.type === 'mgrs');
            const unmeasured = anyMgrs && rules.fields.from === 'off' ? { from: 'off', to: 'off', angle: 'off' } : undefined;
            rules.fields = { ...model.DEFAULTS.fields, ...unmeasured };
            let envelope;
            const version = store.versions(project.id).find(v => v.projectRevision === project.revision);
            try { if (!r) model.fail('no-route'); if (r.pointIds.length < 2) model.fail('short-route'); envelope = model.buildHandoff(project, r.id, model.measured(engine, project, r.id), { ...rules, fields: unmeasured, publishedMapId: version?.id }); }
            catch (e) { if (!e.code) throw e; return [h('div', { class: 'card quiet' }, h('h2', {}, t('Vēl nevar nodot', 'Not ready to send')), h('p', { class: 'muted' }, e.code === 'no-route' ? t('Vispirms izveido maršrutu.', 'Create a route first.') : explain(e)))]; }
            const labels = { from: t('No', 'From'), to: t('Uz', 'To'), angle: t('Direkcijas leņķis', 'Grid bearing'), distance: t('Attālums', 'Distance'), legend: t('Leģenda', 'Description'), notes: t('Piezīmes', 'Notes'), mark: t('Marķējums', 'Marking') };
            const choose = (label, value, options, set) => { const s = h('select', { onchange: () => { set(s.value); draw(); } }, options.map(([v, text]) => h('option', { value: v, selected: String(v) === String(value) }, text))); return field(label, s); };
            const p = envelope?.payload, shown = p && Object.keys(labels).filter(k => p.fields[k] !== 'off');
            // Nenoapaļotā vērtība blakus atbildei: tā paliek arī pie kartītes (`mapLink.calc.exact`).
            const exact = (k, i) => k !== 'angle' && k !== 'distance' ? null : h('span', { class: 'map-exact' }, p.exact[i][k].toFixed(k === 'angle' ? 2 : 1).replace('.', ',') + (k === 'angle' ? '°' : ' m'));
            const gaps = p ? shown.filter(k => p.fields[k] === 'grade' && p.legs.some(l => l[k] === '')) : [];
            const sure = h('input', { type: 'checkbox', onchange: () => { send.disabled = !sure.checked; } });
            // Kartīte vienmēr norāda uz konkrētu, nemainīgu versiju. Ja šis stāvoklis vēl nav publicēts, to publicē nododot.
            const send = button(simulated ? t('Pārbaudīt nodošanu (simulācija)', 'Test the handover (simulation)') : t('Izveidot kartīti RouteCards', 'Create card in RouteCards'), () => {
                if (!simulated && !allowed('card.new')) return;
                const done = attempt(() => { if (!version) envelope.payload.map.publishedMapId = store.publish(project.id).id; return handOver(envelope); });
                if (!done) return;
                if (!version) draw();
                say(done.value || '');
            }, 'primary', { disabled: true });
            const describe = {
                scale: m => m.needed ? t('Simulētajam režģim dalībnieka drukas lapai jābūt mērogā 1:', 'For the simulated grid the printed participant map must be 1:') + m.needed.toLocaleString('lv-LV') + t(', bet tā ir 1:', ', but it is 1:') + m.printed.toLocaleString('lv-LV') + '.' : t('Kartītē norādīts mērogs 1:', 'The card says 1:') + m.scale.toLocaleString('lv-LV') + t(', bet dalībnieka drukas karte ir 1:', ', but the printed participant map is 1:') + m.printed.toLocaleString('lv-LV') + '.',
                fit: () => t('Drukātajai dalībnieka kartei mērogs ir ietilpināts lapā. Drukas studijā to nofiksē un kartītē norādi to pašu.', 'The printed participant map has a fitted scale. Fix it in the print studio and use the same scale on the card.'),
                digits: m => t('Uz papīra šajā mērogā koordinātu noteicēja mazākā iedaļa ir ', 'On paper at this scale the smallest division of the coordinate reader is ') + m.division + t(' m, tāpēc ', ' m, so ') + m.precision + t(' m precizitāti nolasīt nevar. Izvēlies mazāk ciparu vai citu mērogu.', ' m precision cannot be read. Choose fewer digits or another scale.'),
                paper: m => t('Drukātā karte: ' + m.message, 'Printed map: the coordinate reader does not fit its grid.'),
                // Uz papīra dalībnieks redzētu citu režģi, nekā viņu vērtē, tāpēc tā kartīti nodot nevar. Interaktīvajā kartē režģi nomaina pati nodošana.
                mgrs: () => [t('Drukātajai dalībnieka kartei ir MGRS režģis, bet kartītes koordinātas un leņķi ir LKS-92 sistēmā. Dalībnieks mērītu vienā sistēmā, bet viņu vērtētu citā. ', 'The printed participant map has an MGRS grid, but the card’s coordinates and bearings are in LKS-92. The participant would measure in one system and be graded in another. '),
                        !readOnly && h('div', { class: 'map-gap' }, button(t('Dalībnieka izdrukai iestatīt LKS-92', 'Set LKS-92 for the participant print'), () => { if (commit(d => { for (const x of d.printProfiles) if (x.audience === 'participant' && x.grid.type === 'mgrs') x.grid.type = 'lks92'; })) draw(); }, 'sm'))],
                screen: m => project.grid.type !== 'none' && !project.participantView.grid
                    ? [t('Tavā kartē režģis ir ieslēgts, bet dalībnieka interaktīvajā kartē tas ir izslēgts, tāpēc koordinātu noteicēju tur nevarēs lietot.', 'The grid is on in your map but off on the participant’s interactive map, so the coordinate reader cannot be used there.'),
                        !readOnly && h('div', { class: 'map-gap' }, button(t('Rādīt režģi dalībniekam', 'Show the grid to the participant'), () => { if (commit(d => { d.participantView.grid = true; })) draw(); }, 'sm'))]
                    : t('Interaktīvā karte: ' + m.message, 'Interactive map: the coordinate reader needs a grid of 1 km or less.')
            }, conflicts = routeMapPrint.mismatches(project, rules, engine.checkInstruments).filter(m => m.code !== 'mgrs' || m.on === 'paper');
            const wrongGrid = conflicts.some(m => m.code === 'mgrs');
            sure.disabled = wrongGrid;
            return [simulationMark(), accuracyNote(),
                simulated && h('p', { class: 'map-warn' }, t('Šis ir izmēģinājums: nodošana RouteCards tiek tikai simulēta, un kartīte netiek izveidota.', 'This is a trial: the handover to RouteCards is only simulated and no card is created.')),
                project.routes.length > 1 && routePicker(),
                h('div', { class: 'card' }, h('h2', {}, t('Karte dalībniekam', 'Map for the participant')), version
                    ? h('p', { class: 'muted' }, t('Kartīte būs saistīta ar ' + version.number + '. versiju. Uzdevumu varēs pildīt gan ar fizisku, gan ar interaktīvu karti.', 'The card will be linked to version ' + version.number + '. The task can be done with a physical or an interactive map.'))
                    : h('div', {}, h('p', { class: 'muted' }, t('Veidojot kartīti, šis kartes stāvoklis tiks publicēts kā jauna versija. Kartīte vienmēr rādīs tieši to, arī ja karti vēlāk labosi.', 'Creating the card publishes this state of the map as a new version. The card always shows exactly that version, even if you edit the map later.')), !readOnly && h('div', { class: 'map-gap' }, button(t('Publicēt karti', 'Publish map'), () => { if (attempt(() => store.publish(project.id), t('Versija publicēta.', 'Version published.'))) draw(); })))),
                h('div', { class: 'card' }, h('h2', {}, t('Noapaļošana', 'Rounding')), h('div', { class: 'map-rules' },
                    choose(t('Koordinātu cipari', 'Coordinate digits'), rules.digits, model.DIGITS.map(d => [d, d + (d === 12 ? t(', pilna koordināta', ', full coordinate') : ', ' + 10 ** (5 - d / 2) + ' m')]), v => { rules.digits = +v; }),
                    choose(t('Leņķis', 'Bearing'), rules.angleStepDeg, [[0.1, '0,1°'], [1, '1°'], [5, '5°']], v => { rules.angleStepDeg = +v; }),
                    choose(t('Attālums', 'Distance'), rules.distanceStepM, [[1, '1 m'], [10, '10 m'], [50, '50 m']], v => { rules.distanceStepM = +v; }),
                    choose(t('Uzdevuma mērogs', 'Task scale'), rules.printScale, [...taskScales().map(s => [s, '1:' + s.toLocaleString('lv-LV')]), ...(project.grid.simulation ? [] : [['own', t('Savs mērogs…', 'Custom scale…')]])], v => v === 'own' ? ownTaskScale(draw) : setTaskScale(+v)))),
                h('div', { class: 'card' }, h('h2', {}, t('Mērogs, režģis un instrumenti', 'Scale, grid and instruments')),
                    screenMgrs && h('p', { class: 'map-grid-note' }, t('Tavā kartē ir MGRS režģis. Dalībnieks interaktīvajā kartē tā vietā redzēs LKS-92 režģi, jo uzdevuma koordinātu sistēma ir LKS-92.', 'Your map has an MGRS grid. On the interactive map the participant sees the LKS-92 grid instead, because the task’s coordinate system is LKS-92.')),
                    anyMgrs && h('div', { class: 'map-rules' }, choose(t('Koordinātas un leņķi', 'Coordinates and bearings'), unmeasured ? 'off' : 'grade', [['grade', t('Vērtēt', 'Grade')], ['off', t('Nevērtēt', 'Do not grade')]], v => { for (const k of ['from', 'to', 'angle']) rules.fields[k] = v; })),
                    conflicts.length
                    ? h('ul', { class: 'map-conflicts' }, conflicts.map(m => h('li', {}, describe[m.code](m))))
                    : h('p', { class: 'muted' }, t('Nesaderību nav: atbildes var nomērīt ar izvēlēto karti.', 'No conflicts: the answers can be measured on the chosen map.'))),
                p && h('div', { class: 'card' }, h('h2', {}, t('Aprēķinātās atbildes', 'Calculated answers')), h('p', {}, project.grid.simulation ? t('Koordinātas un attālumi ir simulētajā mācību režģī. Tajā ir gan kartītes skaitļi, gan vērtēšana. Leņķi ir tādi paši kā dabā.', 'Coordinates and distances are in the simulated training grid, for both the card and the grading. Bearings are the same as on the ground.') : t('Koordinātu sistēma: LKS-92. Tajā ir gan kartītes skaitļi, gan vērtēšana.', 'Coordinate system: LKS-92, for both the card and the grading.')), h('p', { class: 'muted' }, t('Kurus laukus vērtēt un kurus dot, izvēlies RouteCards.', 'Choose in RouteCards which fields are graded and which are given.')), h('div', { class: 'map-scroll', tabindex: 0, role: 'region', 'aria-label': t('Aprēķinātās atbildes', 'Calculated answers') }, h('table', {},
                    h('thead', {}, h('tr', {}, h('th', {}, t('Posms', 'Leg')), shown.map(k => h('th', {}, labels[k])))),
                    h('tbody', {}, p.legs.map((l, i) => h('tr', {}, h('th', { scope: 'row' }, p.pointNames[i] + ' → ' + p.pointNames[i + 1]), shown.map(k => h('td', { class: ['legend', 'notes', 'mark'].includes(k) ? '' : 'mono' }, l[k] === '' ? '–' : (k === 'angle' ? l[k].replace('.', ',') : l[k]) + (k === 'angle' ? '°' : k === 'distance' ? ' m' : ''), exact(k, i)))))))),
                    !unmeasured && h('p', { class: 'muted map-gap' }, t('Leņķis ir no LKS-92 režģa ziemeļiem. Dalībniekam jāstrādā ar karti, kurai ir tas pats režģis.', 'Bearings are from LKS-92 grid north. The participant must use a map with the same grid.')),
                    gaps.length > 0 && h('p', { class: 'map-warn' }, t('Dažiem posmiem nav atbildes laukā: ', 'Some legs have no answer for: ') + gaps.map(k => labels[k].toLowerCase()).join(', ') + t('. Tur šo lauku nevērtēs.', '. It will not be graded there.')),
                    readOnly ? h('p', { class: 'muted' }, t('Arhivētu karti nevar nodot.', 'An archived map cannot be sent.')) : h('div', { class: 'map-send' }, wrongGrid && h('p', { class: 'map-warn' }, t('Kartīti varēs izveidot, kad dalībnieka izdrukas režģis būs LKS-92 vai kad koordinātas un leņķus nevērtēs.', 'The card can be created once the participant print uses the LKS-92 grid or coordinates and bearings are not graded.')), h('label', {}, sure, t('Esmu pārbaudījis aprēķinātās atbildes', 'I have checked the calculated answers')), send))
            ];
        }

        // RouteMaster grupa, kurai karti gatavo; kartīte pēc nodošanas nonāk tieši pie tās.
        const groupLine = () => group ? h('p', { class: 'map-group' }, h('span', {}, t('Karte grupai: ', 'Map for the group: '), h('b', {}, group.activity + ' · ' + group.group)), h('a', { href: home }, t('Atpakaļ uz grupu', 'Back to the group')))
            : groupLost ? h('p', { class: 'map-warn' }, t('Grupa, kurai atvēri RouteMap, vairs nav pieejama. Karti vari veidot, un kartīti grupai iedosi RouteMaster.', 'The group you opened RouteMap for is no longer available. You can still make the map and give the card to a group in RouteMaster.')) : null;
        // Starp kartes režīmiem karti nepārzīmē: paliek tuvinājums, izvēlētais punkts un ielādētās flīzes.
        function draw(full = false) {
            const [id, tab = '', view = ''] = location.hash.slice(1).split('/');
            if (!full && editor?.show && project?.id === id && STUDIO.includes(tab)) { const next = tabs(tab); title.replaceWith(next); title = next; reveal(); editor.show(tab); return; }
            editor?.close();
            editor = null;
            let body;
            const lost = e => { if (!e.code) throw e; return [allMaps(), h('div', { class: 'card quiet' }, h('h2', {}, t('Karti nevar atvērt', 'The map cannot be opened')), h('p', { class: 'muted' }, explain(e)))]; };
            try {
                if (id === 'version') { body = versionView(tab, view); if (!body) return; }
                else if (id) { project = store.get(id); body = detail(tab); }
                else { project = null; body = library(); }
            } catch (e) { project = null; body = lost(e); }
            root.replaceChildren(...[groupLine(), ...body].filter(Boolean), status);
            reveal();
        }
        // Telefonā sadaļu rinda ritinās: atvērtajai jābūt redzamai.
        const reveal = () => { const now = root.querySelector('.map-tabs [aria-current]'), row = now?.parentElement; if (row) row.scrollLeft = now.offsetLeft - row.offsetLeft - (row.clientWidth - now.offsetWidth) / 2; };
        const place = () => { const [id, tab] = location.hash.split('/'); return id === '#version' ? id + '/' + tab : id; };
        let last = place();
        addEventListener('hashchange', () => { const now = place(), kept = last.startsWith('#version/') && status.textContent; if (now !== last) { rules = routeId = null; history = []; last = now; } if (!kept) say(''); draw(); scrollTo(0, 0); });
        draw();
        if (openNew) newMap();
        // Tēmas poga galvenē, kā RouteMaster: gaišs vai tumšs izskats visiem Route rīkiem.
        const themeButton = document.getElementById('theme');
        function paintTheme() {
            if (!themeButton) return;
            const dark = document.documentElement.dataset.theme === 'dark', name = dark ? t('Ieslēgt gaišo izskatu', 'Turn on the light theme') : t('Ieslēgt tumšo izskatu', 'Turn on the dark theme');
            themeButton.replaceChildren(routeMapIcon(dark ? 'sun' : 'moon'));
            themeButton.setAttribute('aria-label', name); themeButton.title = name;
        }
        themeButton?.addEventListener('click', () => setStyle(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
        new MutationObserver(paintTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        paintTheme();
        return { draw, setLanguage(value) { lang = value; paintTheme(); say(''); draw(true); } };
    }
    return { start, h };
})();
if (typeof module !== 'undefined') module.exports = routeMapUI;

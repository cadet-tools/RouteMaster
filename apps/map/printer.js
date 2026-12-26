// Printera testa lapas: izdruka mērīšanai ar lineālu un spriedums, ko iestatīt printerī. Karti tam nevajag, un kartes dati nemainās.
const routeMapPrinter = (() => {
    const PAGES = [['A4', 'landscape'], ['A4', 'portrait'], ['A3', 'landscape'], ['A3', 'portrait']];
    const available = engine => !!engine?.planPrinterTest;
    function open({ h, t, button, field, engine, english, fileName, page = { size: 'A4', orientation: 'landscape' } }) {
        let current = { size: page.size, orientation: page.orientation }, url = '', busy = false;
        const plans = () => engine.planPrinterTest({ ...current, lang: english() ? 'en' : 'lv', brand: 'RouteMap' });
        const sheets = h('div', { class: 'printer-sheets' }), out = h('div', { class: 'printer-out', role: 'status' }), verdict = h('div', { class: 'printer-verdict', role: 'status' }), fields = h('div', { class: 'printer-fields' });
        const number = value => { const v = value.trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };
        const percent = v => String(v).replace('.', english() ? '.' : ',') + ' %';
        const NAMES = { h: 'H', v: 'V', k40: 'K40 × 2', k20: 'K20 × 3', d: 'D' };
        let boxes = {};
        // Spriedums ir zem laukiem; ritina, lai tas būtu redzams arī zemā logā.
        const check = () => { judge(); if (verdict.firstChild) verdict.scrollIntoView({ block: 'nearest' }); };
        function judge() {
            if (!boxes.h.value.trim() || !boxes.v.value.trim()) { verdict.replaceChildren(); return; }
            const measured = Object.fromEntries(Object.entries(boxes).filter(([, x]) => x.value.trim()).map(([key, x]) => [key, number(x.value)]));
            let result;
            try { result = engine.checkPrinter(engine.printerTestSizes(current), measured); }
            catch (e) { if (!(e instanceof RangeError)) throw e; verdict.replaceChildren(h('p', { class: 'map-warn' }, t('Pārbaudi skaitļus: garumu ieraksti milimetros, piemēram, 199,75.', 'Check the numbers: enter lengths in millimetres, such as 199.75.'))); return; }
            if (result.doubtful.length) { verdict.replaceChildren(h('p', { class: 'map-warn' }, h('b', {}, t('Izmēri vēlreiz: ', 'Measure again: ') + result.doubtful.map(x => NAMES[x]).join(', ') + '. '), t('Šis mērs nesader ar H un V.', 'This does not match H and V.'))); return; }
            verdict.replaceChildren(result.status === 'ok' ? h('p', { class: 'printer-ok' }, h('b', {}, t('Printeris drukā pareizi. ', 'The printer is accurate. ')), t('Kartes drukā ar tiem pašiem iestatījumiem.', 'Print maps with the same settings.'))
                : result.status === 'scale' ? h('p', { class: 'map-warn' }, h('b', {}, t('Drukas logā iestati mērogu ', 'In the print window set the scale to ') + percent(result.scalePercent) + '. '), t('Vispirms pārbaudi, vai bija «Faktiskais izmērs» jeb 100 % un pareizais papīrs. Tad izdrukā testa lapu vēlreiz un izmēri.', 'First check that “Actual size” or 100 % and the right paper were chosen. Then print the test page again and measure it.'))
                    : h('p', { class: 'map-warn' }, h('b', {}, t('Platums un augstums atšķiras dažādi. ', 'Width and height are off by different amounts. ')), t('Ar mēroga procentiem to izlabot nevar. Izmēri vēlreiz, pārbaudi papīra izmēru printera iestatījumos vai izmanto citu printeri.', 'A scale percentage cannot fix this. Measure again, check the paper size in the printer settings or use another printer.')));
        }
        function paint() {
            const sizes = engine.printerTestSizes(current);
            sheets.replaceChildren(...plans().map(plan => { const sheet = h('div', { class: 'printer-sheet' }); engine.renderPreview(plan, sheet); return sheet; }));
            boxes = Object.fromEntries(Object.keys(NAMES).map(key => [key, h('input', { type: 'text', inputmode: 'decimal', maxlength: 7, oninput: check })]));
            fields.replaceChildren(...Object.entries(boxes).map(([key, x]) => field(NAMES[key] + t(', jābūt ', ', must be ') + String(sizes[key]).replace('.', english() ? '.' : ','), x)));
            verdict.replaceChildren(); out.replaceChildren();
        }
        async function download() {
            if (busy) return;
            busy = true; make.disabled = true;
            out.replaceChildren(t('Gatavo PDF…', 'Preparing PDF…'));
            try {
                const { pdf } = await engine.renderPdf(plans());
                if (url) URL.revokeObjectURL(url);
                url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
                const link = h('a', { href: url, download: fileName(t('Printera testa lapas ', 'Printer test pages ') + current.size) + '.pdf' }, t('Ja lejupielāde nesākās, atver failu šeit.', 'If the download did not start, open the file here.'));
                out.replaceChildren(link);
                if (dialog.open) link.click();
            } catch (e) { console.error(e); out.replaceChildren(t('PDF neizdevās izveidot.', 'The PDF could not be created.')); }
            finally { busy = false; make.disabled = false; }
        }
        const make = button(t('Lejupielādēt testa lapas (PDF)', 'Download the test pages (PDF)'), download, 'primary');
        const paper = h('select', { onchange: () => { const [size, orientation] = paper.value.split(' '); current = { size, orientation }; paint(); } }, PAGES.map(([size, orientation]) => h('option', { value: size + ' ' + orientation, selected: size === current.size && orientation === current.orientation }, size + ' ' + (orientation === 'portrait' ? t('stāvus', 'portrait') : t('guļus', 'landscape')))));
        const name = t('Printera testa lapas', 'Printer test pages');
        const step = (n, title, ...content) => h('section', { class: 'printer-step' }, h('h3', {}, n + '. ' + title), content);
        const dialog = h('dialog', { class: 'map-dialog printer-dialog', 'aria-label': name, onclose: () => { dialog.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); } },
            h('div', { class: 'row' }, h('h2', {}, name), h('span', { class: 'spacer' }), button('×', () => dialog.close(), 'iconbtn ghost', { 'aria-label': t('Aizvērt', 'Close') })),
            step(1, t('Izdrukā', 'Print'), field(t('Lapa, uz kuras drukāsi kartes', 'The page you will print maps on'), paper), h('p', { class: 'muted' }, t('Drukas logā izvēlies «Faktiskais izmērs» jeb 100 %, nevis «Ietilpināt lapā».', 'In the print window choose “Actual size” or 100 %, not “Fit to page”.')), make, out, sheets),
            step(2, t('Izmēri ar lineālu 1. lapu', 'Measure page 1 with a ruler'), h('p', { class: 'muted' }, t('Ieraksti izmērīto milimetros. H un V vajag vienmēr, pārējos pārbaudei.', 'Enter what you measured in millimetres. H and V are required, the rest are for checking.')), fields, verdict),
            step(3, t('Pārbaudi 2. lapu', 'Check page 2'), h('p', { class: 'muted' }, t('Uzliec koordinātu noteicēju režģim un pārbaudi, vai kvadrāts sakrīt un vai visas līnijas un toņi ir redzami.', 'Lay the coordinate reader on the grid and check that the square fits and that all lines and tones are visible.'))));
        document.body.append(dialog);
        paint();
        dialog.showModal();
        return dialog;
    }
    return { open, available };
})();

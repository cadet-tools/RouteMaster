// RouteTools kalkulatoru saskarne: lauki, nosacījumi, rezultāts un aprēķina gaita. Aprēķina `routeCalc`, koordinātas dod dzinējs.
const routeCalculators = (() => {
    const { t, h, icon, english: en } = routeModule, C = routeCalc;
    const n = (value, digits = 2) => C.format(value, { digits, en }), ratio = value => '1:' + n(value, 0);
    const far = metres => metres >= 1000 ? n(metres, 1) + ' m = ' + n(metres / 1000, 3) + ' km' : n(metres, 2) + ' m';
    const SCALES = typeof mapEngine === 'undefined' ? [] : mapEngine.scales.MAP_SCALES.map(value => String(value).replace(/\B(?=(\d{3})+$)/g, ' '));
    const LENGTH = [['cm', 10], ['mm', 1]], GROUND = [['m', 1], ['km', 1000]];
    const scale = { id: 'scale', label: ['Kartes mērogs 1:', 'Map scale 1:'], kind: 'scale', value: '25 000', list: SCALES };
    const step = { id: 'pace', label: ['Pārsoļa garums, m', 'Pace length, m'], value: en ? '1.5' : '1,5' };
    const clock = seconds => { const minutes = Math.round(seconds / 60); return minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min'; };
    const deg = value => n(value, 2) + '°';

    const LIST = [
        { id: 'ground', title: ['Attālums dabā', 'Ground distance'], about: ['Nogrieznis izmērīts kartē, jāatrod attālums dabā.', 'Measure a line on the map, get the ground distance.'],
            fields: [scale, { id: 'map', label: ['Attālums kartē', 'Distance on the map'], value: en ? '6.4' : '6,4', units: LENGTH }],
            run: v => { const metres = C.ground({ scale: v.scale, mapMm: v.map }); return { result: far(metres), steps: [t('1 cm kartē', '1 cm on the map') + ` = ${n(v.scale)} cm = ${n(v.scale / 100)} m`, `${n(v.map / 10)} cm × ${n(v.scale / 100)} m = ${n(metres, 2)} m`] }; } },
        { id: 'onmap', title: ['Attālums kartē', 'Distance on the map'], about: ['Attālums dabā ir zināms, jāatrod, cik garš tas ir kartē.', 'You know the ground distance, get its length on the map.'],
            fields: [scale, { id: 'ground', label: ['Attālums dabā', 'Ground distance'], value: '1600', units: GROUND }],
            run: v => { const mm = C.onMap({ scale: v.scale, metres: v.ground }); return { result: `${n(mm / 10, 2)} cm = ${n(mm, 1)} mm`, steps: [t('1 cm kartē', '1 cm on the map') + ` = ${n(v.scale / 100)} m`, `${n(v.ground)} m ÷ ${n(v.scale / 100)} m = ${n(mm / 10, 2)} cm`] }; } },
        { id: 'scale', title: ['Kartes mērogs', 'Map scale'], about: ['Zināms attālums dabā un kartē: kāds ir mērogs.', 'A known distance on the ground and on the map gives the scale.'],
            fields: [{ id: 'map', label: ['Attālums kartē', 'Distance on the map'], value: '4', units: LENGTH }, { id: 'ground', label: ['Attālums dabā', 'Ground distance'], value: '1000', units: GROUND }],
            run: v => { const value = C.scaleOf({ mapMm: v.map, metres: v.ground }); return { result: ratio(value), steps: [`${n(v.ground)} m = ${n(v.ground * 100)} cm`, `${n(v.ground * 100)} ÷ ${n(v.map / 10)} = ${n(value, 0)}`] }; } },
        { id: 'pace', title: ['Pārsoļa garums', 'Pace length'], about: ['Noejiet zināmu attālumu un saskaitiet pārsoļus. Pārsolis ir divi soļi.', 'Walk a known distance and count paces. A pace is two steps.'],
            fields: [{ id: 'ground', label: ['Nomērītais attālums, m', 'Measured distance, m'], value: '100' }, { id: 'count', label: ['Pārsoļu skaits', 'Number of paces'], value: '65' }],
            run: v => { const value = C.paceLength({ metres: v.ground, paces: v.count }); return { result: n(value, 2) + ' m', steps: [`${n(v.ground)} m ÷ ${n(v.count)} = ${n(value, 3)} m`] }; } },
        { id: 'paces', title: ['Pārsoļi attālumam', 'Paces for a distance'], about: ['Cik pārsoļu jāskaita līdz mērķim.', 'How many paces to count to the target.'],
            fields: [{ id: 'ground', label: ['Attālums dabā', 'Ground distance'], value: '450', units: GROUND }, step],
            run: v => { const value = C.paces({ metres: v.ground, paceM: v.pace }); return { result: t('ap ', 'about ') + n(value, 0) + t(' pārsoļi', ' paces'), steps: [`${n(v.ground)} m ÷ ${n(v.pace)} m = ${n(value, 1)}`], note: ['Slīpā vai aizaugušā apvidū pārsolis ir īsāks.', 'On a slope or in dense growth a pace is shorter.'] }; } },
        { id: 'paced', title: ['Noietais attālums', 'Distance walked'], about: ['Saskaitītie pārsoļi metros.', 'Counted paces in metres.'],
            fields: [{ id: 'count', label: ['Pārsoļu skaits', 'Number of paces'], value: '300' }, step],
            run: v => { const value = C.paced({ paces: v.count, paceM: v.pace }); return { result: far(value), steps: [`${n(v.count)} × ${n(v.pace)} m = ${n(value, 1)} m`] }; } },
        { id: 'time', title: ['Kustības laiks', 'Travel time'], about: ['Laiks ceļam bez pauzēm.', 'Time for the way without breaks.'],
            fields: [{ id: 'ground', label: ['Attālums dabā', 'Ground distance'], value: en ? '3.5' : '3,5', units: [...GROUND].reverse() }, { id: 'speed', label: ['Ātrums, km/h', 'Speed, km/h'], value: '4' }],
            run: v => { const value = C.seconds({ metres: v.ground, speedKmh: v.speed }); return { result: clock(value), steps: [`${n(v.ground / 1000, 3)} km ÷ ${n(v.speed)} km/h = ${n(value / 3600, 2)} h = ${n(value / 60, 1)} min`] }; } },
        { id: 'units', title: ['Leņķa vienības', 'Angle units'], about: ['Grādi, grādi ar minūtēm un mil (6400 aplī).', 'Degrees, degrees with minutes and mil (6400 in a circle).'],
            fields: [{ id: 'angle', label: ['Leņķis', 'Angle'], value: '45', units: [['°', 1], ['mil', C.fromMils(1)]], signed: true }],
            run: v => { const { d, m, s } = C.toDms(v.angle), value = C.turn(v.angle); return { result: `${n(value, 3)}° = ${n(C.toMils(value), 1)} mil`, steps: [`${d}° ${m}′ ${s}″`, `${n(value, 3)}° × 6400 ÷ 360 = ${n(C.toMils(value), 1)} mil`] }; } },
        { id: 'back', title: ['Pretējais virziens', 'Back bearing'], about: ['Virziens no mērķa atpakaļ.', 'The direction from the target back.'],
            fields: [{ id: 'angle', label: ['Virziens, °', 'Direction, °'], value: '225', signed: true }],
            run: v => { const value = C.turn(v.angle), back = C.back(value); return { result: deg(back), steps: [value >= 180 ? `${n(value)}° − 180° = ${n(back)}°` : `${n(value)}° + 180° = ${n(back)}°`] }; } },
        { id: 'directions', title: ['Direkcijas leņķis un azimuts', 'Grid bearing and azimuth'], about: ['Direkcijas leņķi mēra no režģa ziemeļiem, īsto azimutu no ģeogrāfiskajiem, bet magnētisko rāda kompasa adata.', 'A grid bearing starts at grid north, a true azimuth at true north, and a magnetic azimuth is what a compass needle shows.'],
            fields: [{ id: 'angle', label: ['Zināmais virziens, °', 'Known direction, °'], value: '80', signed: true }, { id: 'from', label: ['Tas ir', 'It is a'], kind: 'choice', value: 'grid', choices: [['grid', ['direkcijas leņķis', 'grid bearing']], ['true', ['īstais azimuts', 'true azimuth']], ['magnetic', ['magnētiskais azimuts', 'magnetic azimuth']]] },
                { id: 'convergence', label: ['Meridiānu konverģence, °', 'Grid convergence, °'], value: '0', signed: true }, { id: 'declination', label: ['Magnētiskā deklinācija, °', 'Magnetic declination, °'], value: '9', signed: true }],
            hint: ['Abas vērtības nolasa kartes malā; uz austrumiem tās ir ar plus zīmi, uz rietumiem ar mīnus. Deklinācija ar gadiem mainās. Skaitļi laukos ir tikai piemērs.', 'Read both values in the map margin; east is plus, west is minus. Declination changes over the years. The numbers in the fields are only an example.'],
            run: v => { const out = C.directions({ value: v.angle, from: v.from, convergence: v.convergence, declination: v.declination }); return { result: t('Direkcijas leņķis ', 'Grid bearing ') + deg(out.grid) + '\n' + t('Īstais azimuts ', 'True azimuth ') + deg(out.true) + '\n' + t('Magnētiskais azimuts ', 'Magnetic azimuth ') + deg(out.magnetic),
                steps: [t('īstais = direkcijas leņķis + konverģence', 'true = grid bearing + convergence'), t('magnētiskais = īstais − deklinācija', 'magnetic = true − declination')] }; } },
        { id: 'place', title: ['Koordinātu pārrēķins', 'Coordinate conversion'], about: ['LKS-92, MGRS vai WGS-84: viena vieta visos trijos veidos.', 'LKS-92, MGRS or WGS-84: one place in all three forms.'],
            fields: [{ id: 'text', label: ['Koordinātas', 'Coordinates'], kind: 'text', value: '506 399 311 781' }],
            hint: ['Piemēri: 506399 311781; 35V LD 23939 15504; 56.9496, 24.1052. LKS-92 vispirms raksta E (uz austrumiem), tad N.', 'Examples: 506399 311781; 35V LD 23939 15504; 56.9496, 24.1052. LKS-92 starts with the easting (E), then N.'],
            run: (v, engine) => { const pos = engine?.findPlace(v.text); if (!pos) throw Object.assign(Error(), { code: 'place' }); const lks = engine.toGrid(pos, 'lks92'), whole = v => engine.wholeMetres ? engine.wholeMetres(v) : Math.floor(v); // nogriež, tāpat kā MGRS
                return { result: `LKS-92  ${n(whole(lks.e), 0)}  ${n(whole(lks.n), 0)}\nMGRS  ${engine.toMgrs(pos, 5)}\nWGS-84  ${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}`, steps: [] }; } }
    ];
    const PROBLEMS = { positive: ['Ievadiet skaitli, kas lielāks par nulli.', 'Enter a number greater than zero.'], 'not-negative': ['Ievadiet skaitli, kas nav negatīvs.', 'Enter a number that is not negative.'], number: ['Ievadiet skaitli.', 'Enter a number.'],
        scale: ['Mērogam ievadiet veselu skaitli, piemēram, 25 000.', 'Enter a whole number for the scale, for example 25 000.'], place: ['Koordinātas neizdevās saprast. Skatiet piemērus.', 'The coordinates were not recognised. See the examples.'] };

    function values(form, item) {
        const out = {};
        for (const field of item.fields) {
            const input = form.querySelector('[name="' + field.id + '"]'), unit = form.querySelector('[name="' + field.id + '-unit"]');
            const fail = code => { throw Object.assign(Error(code), { code, field: field.id }); };
            if (field.kind === 'choice' || field.kind === 'text') { out[field.id] = input.value; continue; }
            const value = field.kind === 'scale' ? C.readScale(input.value) : C.read(input.value, en);
            if (!Number.isFinite(value)) fail(field.kind === 'scale' ? 'scale' : 'number');
            out[field.id] = value * (unit ? Number(unit.value) : 1);
        }
        return out;
    }
    function form(item, engine) {
        const uid = 'rcalc-' + item.id, output = h('output', { class: 'rcalc-result', id: uid + '-result' }), steps = h('ol', { class: 'rcalc-steps' }), note = h('p', { class: 'hint' });
        const field = f => {
            const id = uid + '-' + f.id, change = { oninput: run, onchange: run };
            const input = f.kind === 'choice' ? h('select', { id, name: f.id, ...change }, f.choices.map(([value, label]) => h('option', { value, selected: value === f.value }, t(...label))))
                : h('input', { id, name: f.id, value: f.value, autocomplete: 'off', inputmode: f.kind === 'text' || f.signed ? null : 'decimal', list: f.list && id + '-list', ...change });
            return h('div', { class: 'rcalc-field' }, h('label', { for: id }, t(...f.label)), h('div', { class: 'rcalc-line' }, input, f.list && h('datalist', { id: id + '-list' }, f.list.map(value => h('option', { value }))),
                f.units && h('select', { name: f.id + '-unit', 'aria-label': t('Mērvienība', 'Unit'), ...change }, f.units.map(([label, value]) => h('option', { value: String(value) }, label)))));
        };
        const box = h('form', { class: 'rcalc-form', 'data-calculator': item.id, novalidate: true, onsubmit: event => event.preventDefault() });
        function run() {
            for (const input of box.querySelectorAll('[aria-invalid]')) input.removeAttribute('aria-invalid');
            try {
                const done = item.run(values(box, item), engine);
                output.className = 'rcalc-result'; output.textContent = done.result;
                steps.replaceChildren(...done.steps.map(text => h('li', {}, text))); steps.hidden = !done.steps.length;
                note.textContent = done.note ? t(...done.note) : ''; note.hidden = !done.note;
            } catch (error) {
                if (!error.code) throw error;
                output.className = 'rcalc-result bad'; output.textContent = t(...(PROBLEMS[error.code] || PROBLEMS.number)); steps.hidden = note.hidden = true;
                if (error.field) box.querySelector('[name="' + error.field + '"]').setAttribute('aria-invalid', 'true');
            }
        }
        box.append(h('p', { class: 'muted' }, t(...item.about)), ...item.fields.map(field), item.hint ? h('p', { class: 'hint' }, t(...item.hint)) : '', h('h3', {}, t('Rezultāts', 'Result')), output, steps, note);
        run();
        return box;
    }
    // Izvēle un viens atvērtais kalkulators. `chosen` ir tā id, `changed` ziņo par izvēli.
    function mount(root, { engine = null, chosen = 'ground', changed = () => {} } = {}) {
        const list = LIST.filter(item => item.id !== 'place' || engine), body = h('div', {});
        const pick = h('select', { id: 'rcalc-choice', 'aria-label': t('Kalkulators', 'Calculator'), onchange: () => { show(pick.value); changed(pick.value); } }, list.map(item => h('option', { value: item.id }, t(...item.title))));
        const show = id => { const item = list.find(x => x.id === id) || list[0]; pick.value = item.id; body.replaceChildren(form(item, engine)); };
        root.replaceChildren(h('label', { for: 'rcalc-choice' }, t('Ko aprēķināt', 'What to calculate')), pick, body);
        show(chosen);
        return { show };
    }
    return { mount, form, list: LIST };
})();

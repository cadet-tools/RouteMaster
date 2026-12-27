// RouteMap maršruta plānotājs: pārvietošanās laiks, zonas, GPX un laika tabula. Aprēķinus veic dzinējs (`planRoute`),
// šeit ir tikai projekta izmaiņas un panelis. Iespējas un skaitļi pārņemti no Virtual Compass V1 un V2.
const routeMapPlan = (() => {
    const model = typeof module !== 'undefined' ? require('./model.js') : routeMapModel, { PLAN, TIMING } = model;
    const at = d => d.plan ||= { timings: [], zones: [] };
    const timingOf = (d, routeId) => { const { routeId: _, ...own } = d.plan?.timings.find(x => x.routeId === routeId) || {}; return { ...TIMING, ...own }; };
    // Noklusējumu neglabā: karte, kurā plānotāju nelieto, paliek tāda pati.
    function setTiming(d, routeId, patch) {
        const next = { ...timingOf(d, routeId), ...patch }, plan = at(d), i = plan.timings.findIndex(x => x.routeId === routeId);
        const plain = Object.keys(TIMING).every(key => next[key] === TIMING[key]);
        plan.timings.splice(i < 0 ? plan.timings.length : i, i < 0 ? 0 : 1, ...(plain ? [] : [{ routeId, ...next }]));
    }
    function addZone(d, { type, points }, prefix = 'Zona ') {
        const { zones } = at(d);
        if (zones.length >= PLAN.zones) return;
        let n = zones.length + 1;
        while (zones.some(z => z.id === 'zn-' + n || z.name === prefix + n)) n++;
        zones.push({ id: 'zn-' + n, name: prefix + n, type, points });
    }
    const removeZone = (d, id) => { at(d).zones = at(d).zones.filter(z => z.id !== id); };
    const zoneNames = english => english ? { restricted: 'Restricted', risk: 'Risk', task: 'Task' } : { restricted: 'Aizliegta', risk: 'Riska', task: 'Uzdevuma' };
    const MODES = { walk: 'On foot', hike: 'Hike', orienteering: 'Orienteering', game: 'Control point game', instructor: 'Instructor plan', car: 'Car', custom: 'Own values' };

    const two = n => String(n).padStart(2, '0');
    function duration(seconds) {
        const minutes = Math.round(seconds / 60);
        return !minutes && seconds > 0 ? '<1 min' : minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + two(minutes % 60) + ' min';
    }
    // Ja diena ir cita nekā startā, pieraksta arī datumu.
    function clock(date, start) {
        const time = two(date.getHours()) + ':' + two(date.getMinutes());
        return date.toDateString() === start.toDateString() ? time : two(date.getDate()) + '.' + two(date.getMonth() + 1) + '. ' + time;
    }
    const arrival = (plan, i) => plan.start ? clock(new Date(plan.start.getTime() + plan.rows[i].arriveS * 1000), plan.start) : '+' + duration(plan.rows[i].arriveS);

    // Ja maršrutam ir atrasts ceļš, attālumu un laiku rēķina pa to; pauzes un ātrums paliek no laika plāna.
    function alongPath(plan, path) {
        if (!path || path.legs.length !== plan.rows.length - 1) return plan;
        let arriveS = 0;
        const step = plan.timing.stepM, rows = plan.rows.map((r, i) => {
            if (!i) return r;
            const distance = path.legs[i - 1][0], moveS = distance / (plan.timing.speedKmh / 3.6), wait = r.arriveS - plan.rows[i - 1].arriveS - r.moveS;
            arriveS += wait + moveS;
            return { ...r, distance, moveS, arriveS, steps: distance / step };
        });
        const distance = path.legs.reduce((sum, l) => sum + l[0], 0), moveS = distance / (plan.timing.speedKmh / 3.6), totalS = plan.totalS - plan.moveS + moveS;
        let deadline = plan.deadline;
        if (deadline) { const leaveBy = new Date(deadline.at - Math.round(totalS) * 1000); leaveBy.setSeconds(0, 0); deadline = { ...deadline, spareS: (deadline.at - plan.start) / 1000 - totalS, leaveBy }; }
        return { ...plan, rows, distance, moveS, totalS, steps: distance / step, deadline };
    }

    // Laika tabula izklājlapai: semikols un komats, kā Latvijas Excel. Teksts, kas sākas kā formula, paliek teksts.
    function csv(project, route, plan, legs, english) {
        const cell = v => { const s = String(v ?? ''), safe = /^[=+\-@\t]/.test(s) ? "'" + s : s; return /[;"\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe; };
        const head = english ? ['No.', 'Point', 'Bearing, °', 'Leg, m', 'Steps', 'Leg time', 'Arrival'] : ['Nr.', 'Punkts', 'Leņķis, °', 'Posms, m', 'Soļi', 'Posma laiks', 'Ierašanās'];
        const names = new Map(project.points.map(p => [p.id, p.name])), angle = i => legs[i]?.angle == null ? '' : (Math.round(legs[i].angle * 10) / 10 % 360).toFixed(1).replace('.', ',');
        const rows = plan.rows.map((r, i) => [i + 1, names.get(route.pointIds[i]), i ? angle(i - 1) : '', i ? Math.round(r.distance) : '', i ? Math.round(r.steps) : '', i ? duration(r.moveS) : '', i || plan.start ? arrival(plan, i).replace('+', '') : '']);
        return '\ufeff' + [head, ...rows, ['', english ? 'Total' : 'Kopā', '', Math.round(plan.distance), Math.round(plan.steps), duration(plan.totalS), '']].map(row => row.map(cell).join(';')).join('\r\n') + '\r\n';
    }

    // ctx: { h, t, button, field, engine, english, project(), route(), readOnly, change, say, explain, fileName, drawing, draw(type), showZone(id), take }
    function panel(ctx) {
        const { h, t, button, field, engine, english, readOnly, change, say } = ctx, project = ctx.project(), route = ctx.route(), number = n => n.toLocaleString('lv-LV');
        const names = zoneNames(english), nameOf = id => project.points.find(p => p.id === id)?.name;
        let plan = null, problem = '';
        if (route?.pointIds.length > 1) try { plan = alongPath(engine.planRoute(project, route.id), ctx.path); } catch (e) { if (!e.code) throw e; problem = ctx.explain(e); }
        const save = (text, extension, type) => {
            const link = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: ctx.fileName(project.name) + extension });
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        };

        function times() {
            if (!route || route.pointIds.length < 2) return [h('p', { class: 'muted' }, t('Laiku aprēķina, kad maršrutā ir vismaz divi punkti.', 'Times appear once the route has two points.'))];
            if (!plan) return [h('p', { class: 'muted' }, problem)];
            const now = plan.timing, set = patch => change(d => setTiming(d, route.id, patch));
            const mode = h('select', { name: 'plan-mode', disabled: readOnly, onchange: () => { const { id, name, ...values } = engine.travelModes.find(x => x.id === mode.value); set({ mode: id, ...values }); } },
                engine.travelModes.map(x => h('option', { value: x.id, selected: x.id === now.mode }, english ? MODES[x.id] : x.name)));
            const amount = (key, label) => {
                const [min, max] = PLAN[key], show = String(now[key]).replace('.', english ? '.' : ',');
                const box = h('input', { type: 'text', inputmode: 'decimal', name: 'plan-' + key, value: show, disabled: readOnly, onchange: () => {
                    const v = Number(box.value.trim().replace(',', '.'));
                    if (!box.value.trim() || !(v >= min && v <= max)) { say(label + ': ' + t('no ', 'from ') + String(min).replace('.', english ? '.' : ',') + t(' līdz ', ' to ') + max + '.', true); box.value = show; return; }
                    set({ [key]: v, ...(key === 'speedKmh' && { mode: 'custom' }) });
                } });
                return field(label, box);
            };
            const when = (key, type, label) => { const box = h('input', { type, name: 'plan-' + key, value: now[key], disabled: readOnly, onchange: () => set({ [key]: box.value.slice(0, 16) }) }); return field(label, box); };
            const steps = now.mode !== 'car', late = plan.deadline?.spareS < 0;
            return [h('div', { class: 'map-form' }, field(t('Pārvietošanās', 'Travel'), mode),
                    h('div', { class: 'plan-pair' }, amount('speedKmh', t('Ātrums, km/h', 'Speed, km/h')), amount('pauseMin', t('Pauze punktā, min', 'Pause at a point, min'))),
                    when('start', 'datetime-local', t('Starts', 'Start')),
                    h('div', { class: 'plan-pair' }, when('deadline', 'time', t('Finišā līdz', 'Finish by')), steps && amount('stepM', t('Soļa garums, m', 'Step length, m')))),
                h('div', { class: 'plan-scroll' }, h('table', { class: 'plan-times' }, h('thead', {}, h('tr', {}, [t('Punkts', 'Point'), t('Posms', 'Leg'), steps && t('Soļi', 'Steps'), t('Laiks', 'Time'), t('Ierodas', 'Arrival')].filter(Boolean).map(x => h('th', {}, x)))),
                    h('tbody', {}, plan.rows.map((r, i) => h('tr', {}, h('th', { scope: 'row' }, nameOf(route.pointIds[i])), h('td', { class: 'mono' }, i ? number(Math.round(r.distance)) + ' m' : ''), steps && h('td', { class: 'mono' }, i ? number(Math.round(r.steps)) : ''), h('td', { class: 'mono' }, i ? duration(r.moveS) : ''), h('td', { class: 'mono' }, i || plan.start ? arrival(plan, i) : t('starts', 'start'))))),
                    h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, t('Kopā', 'Total')), h('td', { class: 'mono' }, number(Math.round(plan.distance)) + ' m'), steps && h('td', { class: 'mono' }, number(Math.round(plan.steps))), h('td', { class: 'mono' }, duration(plan.totalS)), h('td', {}))))),
                now.deadline && h('p', { class: late ? 'map-warn plan-late' : 'muted' }, !plan.deadline ? t('Lai pārbaudītu, vai finišā var būt laikā, ieraksti startu.', 'Enter the start to check whether the finish is in time.')
                    : late ? t('Finišā līdz ', 'The finish by ') + now.deadline + t(' nevar paspēt, trūkst ', ' is not possible, short by ') + duration(-plan.deadline.spareS) + t('. Vēlākais starts: ', '. Latest start: ') + clock(plan.deadline.leaveBy, plan.start) + '.'
                        : t('Finišā līdz ', 'The finish by ') + now.deadline + t(' var paspēt, rezerve ', ' is possible, spare time ') + duration(plan.deadline.spareS) + '.'),
                h('p', { class: 'muted map-gap' }, (plan.pauseS ? t('Kopējā laikā ir pauzes: ', 'The total includes pauses: ') + duration(plan.pauseS) + '. ' : '') + (ctx.path ? t('Attālums ir pa atrasto ceļu.', 'Distances follow the found path.') : t('Attālums ir taisnē starp punktiem, tāpēc pa ceļiem vai apvidū vajadzēs vairāk laika.', 'Distances are straight lines, so roads or terrain will take longer.'))
                    + (project.grid.simulation ? t(' Laiku rēķina pēc īstā attāluma dabā, nevis simulētā.', ' Times use the real distance on the ground, not the simulated one.') : ''))];
        }
        function zones() {
            const list = project.plan?.zones || [], crossed = plan?.crossings || [], type = h('select', { name: 'zone-type', 'aria-label': t('Jaunās zonas veids', 'Type of the new zone') }, PLAN.types.map(x => h('option', { value: x }, names[x])));
            const of = (d, id) => d.plan.zones.find(z => z.id === id);
            return [list.length > 0 && plan && (crossed.length ? h('div', { class: crossed.some(x => x.type !== 'task') ? 'map-warn plan-crossed' : 'muted plan-crossed' }, h('b', {}, t('Maršruts šķērso:', 'The route crosses:')), crossed.map(x => h('div', {}, x.name + ' (' + names[x.type].toLowerCase() + '): ' + x.legs.map(i => nameOf(route.pointIds[i]) + ' → ' + nameOf(route.pointIds[i + 1])).join(', '))))
                    : h('p', { class: 'muted' }, t('Maršruts nešķērso nevienu zonu.', 'The route crosses no zone.'))),
                !list.length && h('p', { class: 'muted' }, t('Zona ir vadītājam: tā brīdina, ja maršruts iet cauri. Dalībnieka kartē tās nav, ja vien to neieslēdz drukā.', 'Zones are for the instructor: they warn when the route goes through. The participant map has none unless you turn them on in print.')),
                ...list.map(z => {
                    const name = h('input', { type: 'text', maxlength: PLAN.zoneName, value: z.name, disabled: readOnly, 'aria-label': t('Zonas nosaukums', 'Zone name'), onchange: () => { if (name.value.trim()) change(d => { of(d, z.id).name = name.value.trim(); }); else name.value = z.name; } });
                    const kind = h('select', { disabled: readOnly, 'aria-label': z.name + ': ' + t('veids', 'type'), onchange: () => change(d => { of(d, z.id).type = kind.value; }) }, PLAN.types.map(x => h('option', { value: x, selected: x === z.type }, names[x])));
                    return h('div', { class: 'plan-zone' }, h('i', { style: 'background:' + engine.zoneTypes[z.type].color }), name, kind, h('div', { class: 'row' }, button(t('Rādīt', 'Show'), () => ctx.showZone(z.id), 'sm', { 'aria-label': z.name + ': ' + t('rādīt kartē', 'show on map') }),
                        !readOnly && button(t('Dzēst', 'Delete'), () => { if (change(d => removeZone(d, z.id))) say(t('Zona izdzēsta. To var atsaukt.', 'Zone deleted. You can undo this.')); }, 'sm danger', { 'aria-label': z.name + ': ' + t('dzēst', 'delete') })));
                }),
                !readOnly && !ctx.drawing && list.length < PLAN.zones && h('div', { class: 'row plan-new' }, type, button(t('Zīmēt zonu', 'Draw a zone'), () => ctx.draw(type.value)))];
        }
        function files() {
            const placed = model.placed(project.source), done = () => say(t('Fails sagatavots.', 'The file is ready.'));
            return [h('div', { class: 'row' }, !readOnly && ctx.take && button(t('Ņemt no faila vai citas kartes', 'Take from a file or another map'), ctx.take),
                placed && project.points.length > 0 && button(t('Saglabāt GPX', 'Save GPX'), () => { save(engine.toGpx(project, route?.id ?? null), '.gpx', 'application/gpx+xml'); done(); }),
                plan && button(t('Laika tabula Excel', 'Time table for Excel'), () => { const real = { ...project, grid: project.grid.type === 'none' ? { type: 'none' } : { type: 'lks92', stepM: project.grid.stepM } }; save(csv(project, route, plan, engine.measureRoute(real, route.id).legs, english), '.csv', 'text/csv'); done(); }))];
        }
        return h('div', { class: 'plan-panel' }, h('h3', {}, t('Laika plāns', 'Time plan')), times(), h('h3', {}, t('Zonas', 'Zones')), zones(), h('h3', {}, t('Faili', 'Files')), files());
    }
    return { timingOf, setTiming, addZone, removeZone, zoneNames, duration, alongPath, csv, panel };
})();
if (typeof module !== 'undefined') module.exports = routeMapPlan;

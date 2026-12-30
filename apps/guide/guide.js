// Ceļvedis (docs/USER-GUIDE.md): izvēlies vai apraksti, ko gribi izdarīt, un rīks ved pa īstajām pogām.
// Darbojas RouteMaster, RouteCards, RouteCheck, RouteMap Studio, RouteTools un RouteDemo; RouteWrite to neielādē. Saturs ir content.js.
// Aktīvais ceļš ir šīs cilnes sessionStorage (iet līdzi no lapas uz lapu), izietie scenāriji ir localStorage šajā ierīcē.
const routeGuide = (() => {
    if (window.top !== window) return null;
    const { scenarios: every, planned, needs, built } = routeGuideContent;
    const root = document.documentElement.dataset.familyRoot || (/\/(routemap|routecards|routecheck|routego|routetools|routedemo|learning|routelab-lead)\//.test(location.pathname) ? '../' : './');
    const app = /\/routemap\//.test(location.pathname) ? 'r' : /\/routecards\//.test(location.pathname) ? 'c' : /\/routecheck\//.test(location.pathname) ? 'k' : { routego: 'g', routetools: 't', routedemo: 'd', learning: 'l', 'routelab-lead': 'b' }[location.pathname.match(/\/(routego|routetools|routedemo|learning|routelab-lead)\//)?.[1]] || 'm';
    const hasMap = app === 'r' || app === 'g' || (typeof routeFamily !== 'undefined' && !!routeFamily.tools?.find(([name]) => name === 'RouteMap')?.[1]);
    const scenarios = every.filter(x => !x.tool || (x.tool === 'map' ? hasMap : built.includes(x.tool))), byId = id => scenarios.find(x => x.id === id), blocks = routeGuideContent.blocks.filter(b => scenarios.some(x => x.block === b.id));
    const en = () => document.documentElement.lang === 'en', t = pair => pair[en() ? 1 : 0], tr = (lv, english) => en() ? english : lv;
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const read = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };
    const write = (store, key, value) => { try { value === null ? store.removeItem(key) : store.setItem(key, JSON.stringify(value)); } catch { } };
    const KEY = 'route-suite:v1:guide', TOUR = 'route-suite:guide-tour';
    const state = () => { const v = read(localStorage, KEY); return { v: 1, ...v, done: { ...v?.done } }; };
    const keep = change => { const v = state(); change(v); write(localStorage, KEY, v); };

    // ---------- Vai scenārijam viss vajadzīgais jau ir ----------
    const suite = 'route-suite:v1:', items = start => Object.keys(localStorage).filter(k => k.startsWith(start)).map(k => [k.slice(start.length), read(localStorage, k)]);
    const has = {
        card: () => Object.values(read(localStorage, 'routemaster:routecards:v1:v4:workspace')?.tasks || {}).some(r => (r.refs || []).some(leg => ['from', 'to', 'angle', 'distance'].some(k => String(leg?.[k] ?? '').trim()))),
        map: () => items(suite + 'map:').some(([, p]) => p),
        works: () => items(suite + 'results:').some(([, d]) => d?.results?.length)
    };
    const missing = x => x.need && !has[x.need]() ? needs[x.need] : '';

    // ---------- Apraksta izvērtēšana ----------
    // Vārdus salīdzina bez garumzīmēm un galotnēm, ar vienu pārrakstīšanās kļūdu. Retāks vārds sver vairāk. Vispirms paņem scenāriju,
    // kas izskaidro visvairāk, tad pārējiem vārdiem meklē nākamo, tāpēc no viena teikuma sanāk vesels ceļš.
    const STOP = new Set(('un ar par no uz pie vai lai ka ko kas kur kad es man mans mana manu manas mums tu tev vins to tas ta si sis so sai sos ir bus but bija ja ne ari vel tad pec pirms ka gribu gribetu velos vajag vajadzetu varu var varetu nevaru ludzu palidzi izdarit darit dara rikot paradit radit skoleni skolens skolena skoleniem skolenu dalibnieks dalibnieki dalibnieka dalibniekiem lieto lietot noteikt ' +
        'the a an of to and or for in on at by is are be i we my our you it this that want need would like can could please how do with from').split(' '));
    const fold = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const stem = w => w.length < 5 ? w : w.replace(/(ajiem|ajam|ajai|iem|ais|as|es|is|us|am|em|im|um|ai|ei|os|a|e|i|u|s|o|t)$/, '');
    function tokens(text) {
        const out = []; let not = false;
        for (const word of String(text ?? '').normalize('NFC').split(/[^\p{L}\p{N}]+/u)) {
            const w = fold(word);
            if (!w) continue;
            if (w === 'bez' || w === 'without') { not = true; continue; }
            if (STOP.has(w) || (w.length < 2 && !/\d/.test(w))) continue;
            const x = (not ? '-' : '') + stem(w); not = false;
            if (!out.some(o => o.stem === x)) out.push({ stem: x, word });
        }
        return out;
    }
    function near(a, b) {
        if (a === b) return true;
        const long = Math.max(a.length, b.length), short = Math.min(a.length, b.length);
        if (short < 4 || (a[0] === '-') !== (b[0] === '-')) return false;
        let same = 0; while (same < short && a[same] === b[same]) same++;
        if (same >= 4 && same >= long * .75) return true;
        if (short < 6 || long - short > 1) return false;
        let tail = 0; while (tail < short - same && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
        return same + tail >= long - 1;
    }
    const index = entry => { const map = new Map(), put = (text, w) => { for (const { stem: x } of tokens(text)) map.set(x, Math.max(map.get(x) || 0, w)); };
        if (entry.goal) entry.goal.forEach(g => put(g, 1)); put(entry.words, 2); put(entry.wordsEn, 2); if (entry.title) entry.title.forEach(g => put(g, 3)); return map; };
    let book;
    function evaluate(text) {
        book ||= { main: scenarios.map(x => [x, index(x)]), later: planned.filter(x => !hasMap || x.name !== 'RouteGo').map(x => [x, index(x)]) };
        const words = tokens(text), all = [...book.main, ...book.later];
        const hit = (map, w) => { let best = 0; for (const [x, v] of map) if (v > best && near(w.stem, x)) best = v; return best; };
        const table = all.map(([x, map]) => [x, words.map(w => hit(map, w))]);
        const rare = words.map((_, i) => Math.log((all.length + 1) / (table.filter(([, h]) => h[i]).length || all.length + 1)));
        const score = (h, left) => h.reduce((sum, v, i) => sum + (left[i] ? v * rare[i] : 0), 0);
        const left = words.map(() => true), main = table.slice(0, book.main.length), picked = [];
        const later = table.slice(book.main.length).map(([x, h]) => [x, score(h, left), h]).filter(([, v]) => v >= 4.5).sort((a, b) => b[1] - a[1]).slice(0, 1);
        const laterBest = later[0]?.[1] || 0, first = Math.max(0, ...main.map(([, h]) => score(h, left)));
        // Ja lūdz to, kā rīkā vēl nav, to pasaka un piedāvā, ko var izdarīt tagad, nevis līdzīgu, bet citu lietu.
        if (later.length && laterBest >= first * .8) { for (const id of later[0][0].instead) if (byId(id)) picked.push({ id, why: [] }); words.forEach((_, i) => { if (later[0][2][i]) left[i] = false; }); }
        while (picked.length < 5) {
            const [best, h, v] = main.filter(([x]) => !picked.some(p => p.id === x.id)).map(([x, h]) => [x, h, score(h, left)]).sort((a, b) => b[2] - a[2])[0] || [];
            if (!best || v < (picked.length ? 5.3 : 3.4)) break;
            picked.push({ id: best.id, why: words.filter((_, i) => left[i] && h[i]).map(w => w.word) });
            words.forEach((_, i) => { if (h[i] >= (h.some(q => q > 1) ? 2 : 1)) left[i] = false; });
        }
        // Darbu secība ir tāda pati kā pamācībā; trūkstošo pievieno priekšā.
        const order = x => scenarios.indexOf(byId(x.id));
        picked.sort((a, b) => order(a) - order(b));
        const plan = [];
        for (const p of picked) {
            const before = missing(byId(p.id));
            if (before && byId(before) && !picked.some(q => q.id === before) && !plan.some(q => q.id === before) && !(byId(p.id).need === 'card' && picked.some(q => ['first-task', 'map-card'].includes(q.id))) && !(byId(p.id).need === 'map' && picked.some(q => q.id === 'map-own'))) plan.push({ id: before, before: true, why: [] });
            plan.push(p);
        }
        const maybe = main.map(([x, h]) => [x, score(h, words.map(() => true))]).filter(([x, v]) => v >= 2.4 && !plan.some(p => p.id === x.id || byId(p.id).or === x.id)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x.id);
        return { words: words.length, plan, maybe, later: laterBest >= first * .8 ? later.map(([x]) => x) : [] };
    }

    // ---------- Lauks «Ko gribi izdarīt?» ----------
    let asked = '';
    const examples = () => en() ? ['Send homework to a class', 'Use my own PDF map with a training grid', 'Show results on a projector', 'Work on a phone and a computer']
        : ['Nosūtīt mājasdarbu klasei', 'Sava PDF karte ar mācību režģi', 'Pirmo reizi sākt uzdevumu klasē', 'Strādāt telefonā un datorā'];
    const link = x => `<a href="${root}#guide/${x.id}">${esc(t(x.title))}</a>`;
    function answer(text) {
        if (!text.trim()) return `<div class="rg-examples"><span>${tr('Piemēram:', 'For example:')}</span>${examples().map(x => `<button type="button" class="sm" data-guide-example>${esc(x)}</button>`).join('')}</div>`;
        const r = evaluate(text), later = r.later.map(x => `<p class="rg-later">${esc(t(x.text))}</p>`).join('');
        const maybe = r.maybe.length ? `<p class="rg-maybe">${tr('Varbūt noder arī:', 'You may also need:')} ${r.maybe.map(id => link(byId(id))).join(' · ')}</p>` : '';
        if (!r.plan.length) return later + (r.words && !later ? `<p class="rg-none"><b>${tr('Tam scenāriju neatradu.', 'I found no scenario for that.')}</b> ${tr('Pamēģini nosaukt, ar ko strādā: karte, kartīte, grupa, rezultāti. Vai izvēlies bloku zemāk.', 'Try naming what you work with: map, card, group, results. Or choose a block below.')}</p>` : '') + maybe;
        const tours = r.plan.filter(p => byId(p.id).steps?.length);
        return later + `<div class="rg-plan"><h3>${r.plan.length > 1 ? tr('Ieteiktais ceļš', 'Suggested path') : tr('Ieteikums', 'Suggestion')}</h3><ol>${r.plan.map(p => { const x = byId(p.id);
            return `<li><b>${link(x)}</b><small>${esc(t(x.goal))}</small>${p.before ? `<small class="rg-why">${tr('Vispirms vajag šo: tev tā vēl nav.', 'This is needed first: you do not have it yet.')}</small>` : p.why.length ? `<small class="rg-why">${tr('Jo minēji', 'Because you wrote')}: ${p.why.map(esc).join(', ')}</small>` : ''}${other(x, r.plan)}</li>`; }).join('')}</ol>
            ${tours.length ? `<button type="button" class="primary" data-guide-start="${tours.map(p => p.id).join(',')}">${tr('Sākt un vadīt mani', 'Start and guide me')}</button>` : ''}</div>` + maybe;
    }
    // To pašu var izdarīt arī citādi: abus ceļus parāda līdzās, un katru var sākt uzreiz.
    const other = (x, plan) => x.or && !plan.some(p => p.id === x.or) ? `<div class="rg-or"><span>${tr('Vai citādi:', 'Or another way:')}</span> <b>${link(byId(x.or))}</b><small>${esc(t(byId(x.or).goal))}</small><button type="button" class="sm" data-guide-start="${x.or}">${tr('Vadi mani šādi', 'Guide me this way')}</button></div>` : '';
    const ask = () => `<form class="rg-ask" data-guide-ask><label for="rg-q">${tr('Ko gribi izdarīt?', 'What do you want to do?')}</label>
        <div class="rg-row"><textarea id="rg-q" rows="2" maxlength="600" placeholder="${tr('Apraksti saviem vārdiem', 'Describe it in your own words')}">${esc(asked)}</textarea><button type="submit" class="primary">${tr('Atrast', 'Find')}</button></div>
        <p class="rg-hint">${tr('Tekstu izvērtē šajā pārlūkā; tas nekur netiek nosūtīts.', 'The text is evaluated in this browser; it is not sent anywhere.')}</p><div class="rg-answer" aria-live="polite">${answer(asked)}</div></form>`;

    // ---------- Lapa «Ceļvedis» un dokuments ----------
    const count = n => n + ' ' + (en() ? (n === 1 ? 'step' : 'steps') : n % 10 === 1 && n % 100 !== 11 ? 'solis' : 'soļi');
    const start = (x, main) => x.steps?.length ? `<button type="button" class="${main ? 'primary' : 'sm'}" data-guide-start="${x.id}">${tr('Vadi mani', 'Guide me')}</button>` : '';
    const body = x => `<p class="rg-goal"><b>${tr('Rezultāts', 'Result')}:</b> ${esc(t(x.goal))}</p>` +
        (x.steps?.length ? `<ol class="rg-steps">${x.steps.map(q => `<li><b>${esc(t(q.do))}</b> ${esc(t(q.why))}</li>`).join('')}</ol>` : '') +
        (x.notes?.length ? `<ul class="rg-notes">${x.notes.map(n => `<li>${esc(t(n))}</li>`).join('')}</ul>` : '');
    function pageHtml(id) {
        const back = `<a class="button ghost" href="#guide">${tr('Viss ceļvedis', 'The whole guide')}</a>`, x = byId(id), done = state().done;
        const prior = `<button type="button" class="rg-back rg-noprint" data-guide-back><span aria-hidden="true">←</span> ${tr('Atpakaļ', 'Back')}</button>`;
        if (id === 'document') return prior + `<div class="page-head"><h1>${tr('Route ceļvedis', 'Route guide')}</h1><p class="muted">${tr('Versija', 'Version')} ${esc(typeof ROUTE_FAMILY_VERSION === 'undefined' ? '' : ROUTE_FAMILY_VERSION)} · ${new Date().toLocaleDateString(en() ? 'en-GB' : 'lv-LV')}</p>
            <div class="actions rg-noprint"><button type="button" class="primary" data-guide-print>${tr('Drukāt vai saglabāt PDF', 'Print or save as PDF')}</button>${back}</div></div>` +
            blocks.map(b => `<section class="card rg-doc"><h2>${esc(t(b.name))}</h2>${scenarios.filter(y => y.block === b.id).map(y => `<article><h3>${esc(t(y.title))}</h3>${body(y)}</article>`).join('')}</section>`).join('');
        if (x) { const first = byId(missing(x)), list = scenarios.filter(y => y.block === x.block && y !== x);
            return prior + `<div class="page-head"><h1>${esc(t(x.title))}</h1><div class="actions">${start(x, true)}${back}</div></div>` +
                (first ? `<div class="notice">${tr('Vispirms vajag', 'First you need')}: ${link(first)}. ${start(first)}</div>` : '') +
                `<section class="card">${body(x)}</section>` + (list.length ? `<section class="card"><h2>${esc(t(blocks.find(b => b.id === x.block).name))}</h2><ul class="rg-more">${list.map(y => `<li>${link(y)}</li>`).join('')}</ul></section>` : ''); }
        const seen = scenarios.filter(y => done[y.id]).length;
        return `<div class="page-head"><h1>${tr('Ceļvedis', 'Guide')}</h1><p class="muted">${tr('Pasaki, ko gribi izdarīt, un ceļvedis parādīs īstās pogas pa soļiem.', 'Say what you want to do and the guide shows the real buttons step by step.')}</p>
            <div class="actions"><a class="button" href="#guide/document">${tr('Atvērt kā dokumentu', 'Open as a document')}</a></div></div>
            <section class="card rg-top">${ask()}</section>
            <nav class="rg-jump" aria-label="${tr('Ceļveža bloki', 'Guide blocks')}">${blocks.map(b => `<button type="button" class="sm" data-guide-jump="${b.id}">${esc(t(b.name))}</button>`).join('')}</nav>
            <div class="rg-folds"><button type="button" class="sm" data-guide-all="1">${tr('Paslēpt visas sadaļas', 'Hide all sections')}</button><button type="button" class="sm" data-guide-all="">${tr('Atvērt visas sadaļas', 'Open all sections')}</button></div>` +
            blocks.map(b => { const list = scenarios.filter(y => y.block === b.id); return `<section class="card rg-block${state().shut?.includes(b.id) ? ' folded' : ''}" id="rg-${b.id}"><div class="rg-home-head"><h2>${esc(t(b.name))}</h2>${foldButton(state().shut?.includes(b.id), `data-guide-block="${b.id}"`)}</div><p class="muted">${esc(t(b.about))}</p><ul class="rg-list">${list.map(y =>
                `<li${done[y.id] ? ' class="done"' : ''}><div><b>${link(y)}</b><small>${esc(t(y.goal))}${y.steps?.length ? ' · ' + count(y.steps.length) : ''}${done[y.id] ? ` · <span class="rg-ok">${tr('iziets', 'completed')}</span>` : ''}</small></div>${start(y)}</li>`).join('')}</ul></section>`; }).join('') +
            (seen ? `<p class="muted rg-seen">${tr('Izieti', 'Completed')}: ${seen} ${tr('no', 'of')} ${scenarios.filter(y => y.steps?.length).length}.</p>` : '');
    }

    // ---------- Mazais logs jebkurā rīkā: tas pats lauks un šīs lapas scenāriji ----------
    let box;
    const here = () => { const at = app + ':' + place(), list = test => scenarios.filter(x => x.steps?.some(test)).slice(0, 6), exact = list(q => q.at === at); return exact.length ? exact : list(q => q.at.startsWith(app + ':')); };
    function open() {
        if (tour?.hide) return tuck(false);
        if (state().folded && document.querySelector('.rg-home')) foldHome(false);
        // Lapā lauks jau ir: to parāda, nevis atver otru tādu pašu.
        const field = [...document.querySelectorAll('#rg-q')].find(x => !box?.contains(x));
        if (field) { field.closest('section').scrollIntoView({ block: 'center' }); field.focus({ preventScroll: true }); return; }
        if (!box) {
            box = document.createElement('dialog'); box.className = 'rg-dialog'; document.body.append(box);
            box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-guide-close], a')) box.close(); });
        }
        const list = here();
        box.setAttribute('aria-label', tr('Ceļvedis', 'Guide'));
        box.innerHTML = `<div class="rg-box"><div class="rg-head"><h2>${tr('Ceļvedis', 'Guide')}</h2><button type="button" class="ghost sm" data-guide-close>${tr('Aizvērt', 'Close')}</button></div>${ask()}
            ${list.length ? `<h3>${tr('Noder šeit', 'Useful here')}</h3><ul class="rg-list">${list.map(x => `<li><div><b>${link(x)}</b><small>${esc(t(x.goal))}</small></div>${start(x)}</li>`).join('')}</ul>` : ''}
            <p><a class="button" href="${root}#guide">${tr('Atvērt visu ceļvedi', 'Open the whole guide')}</a></p></div>`;
        box.showModal(); box.querySelector('#rg-q').focus();
    }

    // ---------- Vieta rīkā ----------
    const mapTab = () => { const [id, tab] = location.hash.slice(1).split('/'); return /^map-/.test(id) ? tab || 'points' : ''; };
    const coursePlace = () => { const [id, tab] = location.hash.slice(1).split('/'); return !id ? '' : id === 'new' ? id : id === 'issue' ? 'issued' : tab || 'course'; };
    function place() {
        if (app === 'r') return mapTab();
        if (app === 'g') return coursePlace();
        if (app === 'l') { const q = new URLSearchParams(location.search); return (q.get('topic') || 'topo-maps') + '/' + (q.get('part') || 'theory'); }
        if (app === 't' || app === 'd') return '';
        if (app === 'b') return location.hash.slice(1).split('=')[0] || 'tasks';
        if (app !== 'm') return typeof page === 'string' ? page : '';
        const [view, id] = location.hash.slice(1).split('/');
        return view === 'activities' && id ? 'activity' : view || 'overview';
    }
    const at = q => { const [a, p] = q.at.split(':'); return a === app && p === place(); };
    function url(q, tour) {
        const [a, p] = q.at.split(':');
        // Atver to pašu grupas kartīti, ar kuru lietotājs šajā ceļā jau strādā.
        if (a === 'c' && tour.card) { const to = new URLSearchParams(tour.card); to.set('view', p); return root + 'routecards/?' + to; }
        if (a === 'c' || a === 'k') return root + (a === 'c' ? 'routecards/' : 'routecheck/') + '?view=' + p + '&return=overview';
        if (a === 'r') { // Laika plānam un kartītei vajag karti ar maršrutu, režģim karti ar koordinātām.
            const x = byId(tour.q[tour.i]), routed = v => x?.route && v.points?.length > 1 || x?.tied && (v.source?.kind === 'online' || v.source?.calibration && v.source.georef !== 'scaled') || x?.own && v.source?.kind !== 'online' && v.source?.calibration ? 1 : 0;
            const last = tour.map || items(suite + 'map:').filter(([, v]) => v).sort((x, y) => routed(y[1]) - routed(x[1]) || String(y[1].updatedAt || '').localeCompare(String(x[1].updatedAt || '')))[0]?.[0];
            return root + 'routemap/' + (p && last ? '#' + last + (p === 'points' ? '' : '/' + p) : ''); }
        if (a === 'g') { // Distance, ar ko lietotājs šajā ceļā jau strādā, vai pēdējā mainītā.
            const latest = (kind, by) => items(suite + kind).filter(([, v]) => v).sort((x, y) => String(y[1][by]).localeCompare(String(x[1][by])))[0]?.[0], course = tour.course || latest('go-course:', 'updated'), issue = p === 'issued' && latest('go-issue:', 'created');
            return root + 'routego/' + (p === 'new' ? '#new' : issue ? '#issue/' + issue : p && course ? '#' + course + (p === 'course' || p === 'issued' ? '' : '/' + p) : ''); }
        if (a === 't' || a === 'd') return root + (a === 't' ? 'routetools/' : 'routedemo/');
        if (a === 'b') return root + 'routelab-lead/#' + (p === 'task' ? 'tasks' : p);
        if (a === 'l') { const [topic, part] = p.split('/'); return root + 'learning/?topic=' + topic + '&part=' + part; }
        if (p === 'activity') { const id = tour.activity || read(localStorage, suite + 'master')?.activities?.filter(x => !x.archived).at(-1)?.id; return root + '#activities' + (id ? '/' + id : ''); }
        return root + '#' + p;
    }
    const PLACES = { 'm:overview': ['Pārskats', 'Overview'], 'm:activities': ['Aktivitātes', 'Activities'], 'm:activity': ['Aktivitāte', 'Activity'], 'm:inbox': ['Iesniegumi', 'Submissions'], 'm:results': ['Rezultāti', 'Results'], 'm:settings': ['Iestatījumi', 'Settings'], 'm:data': ['Dati un kopija', 'Data and backup'],
        'c:editor': ['Maršruta kartīte', 'Route card'], 'c:settings': ['Vērtēšana un laiks', 'Grading and time'], 'c:qr': ['Uzdevumu sākšana', 'Starting assignments'], 'c:student': ['Izglītojamā skats', 'Participant view'], 'c:transfer': ['Skenēt pieprasījumus', 'Scan requests'], 'c:incidents': ['Pārkāpumi', 'Incidents'], 'c:permissions': ['Atļaujas', 'Permissions'], 'c:move': ['Pārsūtīšana', 'Transfer'], 'c:retake': ['Pārkārtot darbu', 'Retake'],
        'k:transfer': ['Saņemt darbus', 'Receive works'], 'k:review': ['Rezultātu pārskats', 'Results review'], 'r:': ['Kartes', 'Maps'], 'r:points': ['Karte', 'Map'], 'r:route': ['Maršruts', 'Route'], 'r:style': ['Noformējums', 'Style'], 'r:symbols': ['Apzīmējumi', 'Symbols'], 'r:print': ['Druka', 'Print'], 'r:versions': ['Versijas', 'Versions'], 'r:cards': ['Nodot RouteCards', 'Send to RouteCards'], 'g:': ['Distances', 'Courses'], 'g:new': ['Karte un maršruts', 'Map and route'], 'g:course': ['Distance', 'Course'], 'g:signs': ['KP zīmes', 'Control signs'], 'g:issue': ['Izdošana', 'Issue'], 'g:issued': ['Izdotā distance', 'Issued course'], 't:': ['RouteTools', 'RouteTools'], 'd:': ['RouteDemo', 'RouteDemo'], 'l:scale/examples': ['Mērogs un attālumi: piemēri', 'Scale and distance: examples'], 'b:tasks': ['RouteLab: uzdotie darbi', 'RouteLab: assigned work'], 'b:new': ['RouteLab: jauns darbs', 'RouteLab: new work'], 'b:task': ['RouteLab: darbs un rezultāti', 'RouteLab: work and results'], 'b:receive': ['RouteLab: saņemt', 'RouteLab: receive'], 'b:access': ['RouteLab: piekļuve', 'RouteLab: access'] };

    // ---------- Vadīšana pa īstajām pogām ----------
    // RouteDemo tāfele ir šīs pašas vietnes rāmī: tur meklē tāpat, tikai vietu pārrēķina uz ārējo lapu.
    const board = () => { try { return document.getElementById('rdemo-board')?.contentDocument || null; } catch { return null; } };
    const inner = e => e.ownerDocument !== document;
    function rect(e) {
        const r = e.getBoundingClientRect(); if (!inner(e)) return r;
        const f = document.getElementById('rdemo-board').getBoundingClientRect();
        return { left: r.left + f.left, right: r.right + f.left, top: r.top + f.top, bottom: r.bottom + f.top, width: r.width, height: r.height };
    }
    const seen = e => e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) : !!e.getClientRects().length;
    function find(q) {
        const area = document.querySelector('dialog[open]:not(.rg-dialog)') || document;
        for (const part of q.target.split(' || ')) {
            const [path, text] = part.split('~'), names = text?.split('|'), onBoard = path.startsWith('board>'), css = onBoard ? path.slice(6) : path;
            if (onBoard && area !== document) continue;
            const list = [...((onBoard ? board() : document)?.querySelectorAll(css) || [])].filter(e => !e.closest('.rg-tour') && (!names || names.some(n => (e.textContent.trim().startsWith(n) || e.getAttribute('aria-label') === n))));
            // Mērķis aizvērtā sadaļā: sadaļu atver, lai pogu varētu redzēt.
            const shut = list.length && !list.some(seen) && list[0].closest('details:not([open])');
            if (shut && list[0].tagName !== 'SUMMARY') shut.open = true;
            const e = list.find(x => seen(x) && (area === document || area.contains(x)));
            if (e) return e;
        }
        return null;
    }
    let tour = null, view = null, timer = 0, was = '', since = 0, shown = null, mark = null, first = 0, moved = 0;
    const now = () => tour && byId(tour.q[tour.i]);
    function save() { write(sessionStorage, TOUR, tour); }
    function begin(ids) {
        const q = String(ids).split(',').filter(id => byId(id)?.steps?.length);
        if (!q.length) return;
        box?.close(); tour = { q, i: 0, s: 0 };
        const open = location.hash.slice(1).split('/')[0]; if (app === 'r' && /^map-/.test(open)) tour.map = open;
        save(); step();
        const first = byId(q[0]).steps[0];
        if (!at(first)) location.href = url(first, tour);
        run();
    }
    function end() { tour = null; save(); clearInterval(timer); timer = 0; view?.remove(); view = null; }
    function step() { since = Date.now(); shown = null; was = ''; }
    function go(to) {
        const x = now(); if (!x) return;
        tour.s = Math.max(0, Math.min(x.steps.length, to)); save(); step();
        if (tour.s === x.steps.length) keep(v => { v.done[x.id] = new Date().toISOString().slice(0, 10); });
        tick();
    }
    function next() { if (tour.i + 1 >= tour.q.length) return end(); tour.i++; tour.s = 0; save(); step(); const q = now().steps[0]; if (!at(q)) location.href = url(q, tour); tick(); }
    // Atpakaļ: iepriekšējais solis, iepriekšējā scenārija pēdējais solis vai lapa, no kuras ceļvedis sākts.
    function previous() {
        if (tour.s) return go(tour.s - 1);
        if (!tour.i) { const id = tour.q[0]; end(); location.href = root + '#guide/' + id; return; }
        tour.i--; tour.s = now().steps.length - 1; save(); step();
        const q = now().steps[tour.s]; if (!at(q)) location.href = url(q, tour); tick();
    }
    // Pogu nospiež pats lietotājs. Ja viņš jau dara kādu no nākamajiem soļiem šajā lapā, ceļvedis tiek līdzi.
    function acted(event, kind) {
        const x = now(); if (!x || tour.s >= x.steps.length || !event.target?.closest || event.target.closest('.rg-tour, .rg-dialog')) return;
        for (let i = tour.s; i < Math.min(x.steps.length, tour.s + 5); i++) {
            const q = x.steps[i];
            if (q.at !== x.steps[tour.s].at || !at(q)) break;
            if (q.act !== kind) continue;
            const e = find(q); if (!e) continue;
            const hit = kind === 'form' ? (e.form || e.closest('form')) === event.target : e.contains(event.target) || e.closest('label')?.contains(event.target);
            if (hit) { tour.s = i + 1; save(); step(); if (tour.s === x.steps.length) keep(v => { v.done[x.id] = new Date().toISOString().slice(0, 10); }); return; }
        }
    }
    addEventListener('click', e => acted(e, 'click'), true);
    addEventListener('submit', e => acted(e, 'form'), true);
    const watched = new WeakSet();
    function watchBoard() { const page = app === 'd' && board(); if (page && !watched.has(page)) { watched.add(page); page.addEventListener('click', e => acted(e, 'click'), true); } }

    function mount() {
        // Atvērts logs pārējo lapu bloķē, tāpēc ceļvedis pārceļas tajā.
        const modal = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch { return true; } }).at(-1), home = modal || document.body;
        if (!view) { view = document.createElement('div'); view.className = 'rg-tour'; view.innerHTML = '<div class="rg-ring" hidden></div><section class="rg-card" role="region"></section>'; if (view.showPopover) view.popover = 'manual';
            view.addEventListener('click', e => { const b = e.target.closest('[data-rg]'); if (!b) return; e.stopPropagation();
                ({ close: end, back: previous, next: () => go(tour.s + 1), more: next, show: () => { show(); lay(); }, hide: () => tuck(true), unhide: () => tuck(false), open: () => { const q = now().steps[tour.s]; step(); const to = new URL(url(q, tour), location.href); if (to.href === location.href) location.reload(); else location.href = to.href; } })[b.dataset.rg]?.(); }); }
        if (view.parentElement !== home) { home.append(view); was = ''; }
        if (view.showPopover && !view.matches(':popover-open')) try { view.showPopover(); } catch { }
    }
    // Paslēpts ceļvedis paliek paslēpts visās lapās un rīkos; soli tas atceras.
    function tuck(on) { if (on) tour.hide = true; else delete tour.hide; save(); step(); tick(); view?.querySelector(`[data-rg=${on ? 'unhide' : 'hide'}]`)?.focus({ preventScroll: true }); }
    function tick() {
        if (!tour) return;
        const x = now(); if (!x) return end();
        // Projektora logā un pirms darba vides izvēles ceļvedi nerāda.
        const quiet = (typeof presentWin !== 'undefined' && presentWin) || (typeof presentMode !== 'undefined' && presentMode) || document.body.classList.contains('choosing-workspace') || document.body.classList.contains('starting');
        if (quiet) { view?.remove(); view = null; since = Date.now(); return; }
        const id = location.hash.slice(1).split('/');
        if (app === 'r' && /^map-/.test(id[0]) && tour.map !== id[0]) { tour.map = id[0]; save(); }
        if (app === 'g' && /^go-/.test(id[0]) && tour.course !== id[0]) { tour.course = id[0]; save(); }
        if (app === 'm' && id[0] === 'activities' && id[1] && tour.activity !== id[1]) { tour.activity = id[1]; delete tour.card; save(); }
        const here = new URLSearchParams(location.search);
        if (app === 'c' && here.get('activity') && here.get('task') && here.get('task') !== new URLSearchParams(tour.card).get('task')) { tour.card = String(new URLSearchParams(['activity', 'group', 'task', 'return'].filter(k => here.get(k)).map(k => [k, here.get(k)]))); save(); }
        mount(); watchBoard();
        const q = x.steps[tour.s], right = q && at(q), target = right ? find(q) : null, late = Date.now() - since > 1400;
        const mode = !q ? 'end' : target ? (target.disabled ? 'off' : 'ok') : !late ? 'wait' : right ? 'lost' : 'away';
        const key = [x.id, tour.s, mode, en(), !!tour.hide].join();
        if (key !== was) { was = key; card(x, q, mode); }
        mark = target;
        // Pēc atvēršanas lapa vēl var pati pārvietoties (piemēram, uz QR), tāpēc pirmās sekundes mērķi tur redzamu, ja vien lietotājs neritina pats.
        if (target && !tour.hide) {
            if (shown !== target) { shown = target; first = Date.now(); }
            const r = rect(target);
            if (Date.now() - first < 2600 && first > moved && (r.top < 70 || Math.min(r.bottom, r.top + 200) > innerHeight - 70 || hidden(target))) show();
        }
        lay();
    }
    // Poga var būt arī aiz ritināmas tabulas malas: vai tās vidū tiešām ir tā pati poga.
    const hidden = e => { const r = e.getBoundingClientRect(); return r.height < innerHeight - 200 && !e.ownerDocument.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).some(x => e.contains(x) || x.contains(e) && x.closest('label') === x); };
    const show = () => { const r = mark && rect(mark); if (r) mark.scrollIntoView({ block: r.height > innerHeight - 200 ? 'start' : 'center', inline: hidden(mark) ? 'center' : 'nearest', behavior: 'instant' }); };
    for (const name of ['wheel', 'touchmove']) addEventListener(name, () => { moved = Date.now(); }, { capture: true, passive: true });
    function card(x, q, mode) {
        const n = x.steps.length, b = (id, label, cls = '') => `<button type="button" class="${cls}" data-rg="${id}">${label}</button>`;
        const head = `<div class="rg-head"><small>${esc(t(x.title))}${q ? ` · ${tour.s + 1}/${n}` : ''}</small><span class="rg-tools"><button type="button" class="rg-hide" data-rg="hide" title="${tr('Paslēpt visās lapās; soli ceļvedis atcerēsies', 'Hide on every page; the guide remembers the step')}">${tr('Paslēpt', 'Hide')}</button><button type="button" class="rg-x" data-rg="close" aria-label="${tr('Aizvērt ceļvedi', 'Close the guide')}">×</button></span></div><div class="rg-bar"><i style="width:${Math.round(tour.s / n * 100)}%"></i></div>`;
        const box = view.querySelector('.rg-card'); box.setAttribute('aria-label', tr('Ceļvedis', 'Guide')); box.dataset.mode = mode; box.classList.toggle('tucked', !!tour.hide); box.dataset.step = tour.i + '.' + tour.s;
        if (tour.hide) { box.innerHTML = `<button type="button" data-rg="unhide" title="${esc(t(x.title))}"><b>${tr('Ceļvedis', 'Guide')}${q ? ` ${tour.s + 1}/${n}` : ''}</b> ${tr('Atvērt', 'Open')}</button>`; return; }
        if (!q) { const after = byId(tour.q[tour.i + 1]);
            box.innerHTML = head + `<p class="rg-do" role="status">${tr('Gatavs!', 'Done!')} ${esc(t(x.goal))}</p><div class="rg-btns">${b('back', tr('Atpakaļ', 'Back'))}${after ? b('more', tr('Tālāk', 'Next') + ': ' + esc(t(after.title)), 'primary') : `<a class="button" href="${root}#guide">${tr('Izvēlēties nākamo', 'Choose another')}</a>` + b('close', tr('Pabeigt', 'Finish'), 'primary')}</div>`; return; }
        const press = q.act === 'click' || q.act === 'form', where = t(PLACES[q.at]);
        const note = mode === 'away' ? tr(`Šis solis ir lapā «${where}».`, `This step is on the page “${where}”.`)
            : mode === 'lost' ? q.lost ? esc(t(q.lost)) : q.done ? tr('Šeit šīs pogas nav: solis, visticamāk, jau ir izdarīts. Spied «Tālāk».', 'The button is not here: the step is probably done already. Press “Next”.') : tr('Šajā lapā to vēl neredzu. Pārbaudi iepriekšējo soli vai spied «Tālāk».', 'I cannot see it on this page yet. Check the previous step or press “Next”.')
            : mode === 'off' && !press ? tr('Šobrīd tas ir slēgts, piemēram, tāpēc, ka nodarbība jau ir sākta.', 'It is locked now, for example because the session has already started.') : mode === 'off' ? tr('Poga vēl nav aktīva: vispirms aizpildi, kas šajā lapā prasīts.', 'The button is not active yet: first fill in what the page asks.') : mode === 'ok' && press ? tr('Nospied izcelto pogu.', 'Press the highlighted button.') : '';
        box.innerHTML = head + `<p class="rg-do" role="status">${esc(t(q.do))}</p><p>${esc(t(q.why))}</p>${note ? `<p class="rg-note">${note}</p>` : ''}
            <div class="rg-btns">${b('show', tr('Parādīt vietu', 'Show the place'), 'rg-show')}${b('back', tr('Atpakaļ', 'Back'))}${mode === 'away' ? b('next', tr('Izlaist', 'Skip')) + b('open', tr('Atvērt lapu', 'Open the page'), 'primary') : (mode === 'ok' || mode === 'off') && press ? b('next', tr('Izlaist', 'Skip')) : b('next', tr('Tālāk', 'Next'), 'primary')}</div>`;
    }
    function lay() {
        if (!view) return;
        const ring = view.querySelector('.rg-ring'), box = view.querySelector('.rg-card'), r = mark?.isConnected ? rect(mark) : null, W = innerWidth, H = innerHeight;
        ring.hidden = tour?.hide || !r || r.bottom < 0 || r.top > H;
        const far = box.querySelector('.rg-show'); if (far) far.hidden = !r || (r.bottom > 40 && r.top < H - 40);
        if (r) { const x = Math.max(2, r.left - 6), y = Math.max(2, r.top - 6); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: Math.min(W - 2, r.right + 6) - x + 'px', height: Math.min(H - 2, r.bottom + 6) - y + 'px' }); }
        const w = box.offsetWidth, h = box.offsetHeight, gap = 16;
        if (tour?.hide) { Object.assign(box.style, { left: W - w - 12 + 'px', top: H - h - (W > 700 ? 52 : app === 'c' ? 128 : 76) + 'px' }); return; }
        if (W <= 700) { const low = r && (r.top + r.bottom) / 2 > H / 2; Object.assign(box.style, { left: '8px', top: low ? '64px' : H - h - 72 + 'px' }); return; }
        let x = W - w - 20, y = H - h - 60;
        if (r && !ring.hidden) {
            const mid = Math.min(Math.max(r.left + r.width / 2 - w / 2, 12), W - w - 12), side = Math.min(Math.max(r.top, 72), H - h - 12);
            if (r.right + gap + w < W) [x, y] = [r.right + gap, side];
            else if (r.bottom + gap + h < H) [x, y] = [mid, r.bottom + gap];
            else if (r.top - gap - h > 0) [x, y] = [mid, r.top - gap - h];
            else if (r.left - gap - w > 0) [x, y] = [r.left - gap - w, side];
        }
        Object.assign(box.style, { left: x + 'px', top: Math.max(12, Math.min(y, H - h - 12)) + 'px' });
    }
    addEventListener('scroll', () => tour && lay(), true);
    addEventListener('resize', () => tour && lay());
    function run() { if (!timer) { since = Date.now(); timer = setInterval(tick, 250); } }

    // ---------- Atpakaļ uz iepriekšējo ceļveža vietu ----------
    // Atceras lapas un to, cik tālu tās bija paritinātas, tikai šajā cilnē.
    const TRAIL = 'route-suite:v1:guide-trail', family = () => typeof routeFamily === 'undefined' ? null : routeFamily;
    const trail = list => { try { if (list) sessionStorage.setItem(TRAIL, JSON.stringify(list.slice(-30))); return list || JSON.parse(sessionStorage.getItem(TRAIL)) || []; } catch { return []; } };
    document.addEventListener('click', e => {
        const a = e.target.closest?.('a[href*="#guide"]'); if (!a || a.target) return;
        const guide = app === 'm' && location.hash.startsWith('#guide');
        if (!a.hash.startsWith('#guide/')) return trail([]);
        // Ceļvedī ienāk no citas vietas: iepriekšējais ceļš vairs neder.
        if (a.href !== location.href) trail([...(guide ? trail() : []), { url: location.href, y: family()?.scrollTop() || 0, asked }]);
    }, true);
    function backward() {
        const list = trail(), last = list.pop() || { url: root + '#guide', y: 0 }; trail(list);
        const to = new URL(last.url, location.href);
        if (to.pathname !== location.pathname || to.search !== location.search) { location.href = to.href; return; }
        if (last.asked) asked = last.asked;
        addEventListener('hashchange', () => setTimeout(() => {
            const area = document.querySelector('#rg-q'); if (area && last.asked) { area.value = last.asked; judge(area); }
            family()?.scrollTo(0, last.y);
        }), { once: true });
        location.hash = to.hash || '#overview';
    }

    // ---------- Pogas un pirmais paziņojums ----------
    document.addEventListener('click', e => {
        const b = e.target.closest?.('[data-guide-start], [data-guide-example], [data-guide-print], [data-guide-jump], [data-guide-later], [data-guide-open], [data-guide-back], [data-guide-fold], [data-guide-block], [data-guide-all]');
        if (!b) return;
        if (b.dataset.guideStart) begin(b.dataset.guideStart);
        else if ('guideOpen' in b.dataset) open();
        else if ('guideFold' in b.dataset) foldHome(!state().folded);
        else if ('guideAll' in b.dataset) foldBlocks(blocks.map(x => x.id), !!b.dataset.guideAll);
        else if (b.dataset.guideBlock) foldBlocks([b.dataset.guideBlock], b.getAttribute('aria-expanded') === 'true');
        else if ('guideBack' in b.dataset) backward();
        else if ('guidePrint' in b.dataset) print();
        else if ('guideLater' in b.dataset) { greeted(); b.closest('.rg-hello')?.remove(); document.querySelector('.rg-home')?.removeAttribute('hidden'); }
        else if (b.dataset.guideJump) foldBlocks([b.dataset.guideJump], false), document.getElementById('rg-' + b.dataset.guideJump)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        else if ('guideExample' in b.dataset) { const area = b.closest('form').querySelector('textarea'); area.value = b.textContent; judge(area); }
    });
    let wait = 0;
    const judge = area => { asked = area.value; const out = area.closest('form').querySelector('.rg-answer'); if (out) out.innerHTML = answer(asked); };
    document.addEventListener('input', e => { if (e.target.id === 'rg-q') { asked = e.target.value; clearTimeout(wait); wait = setTimeout(judge, 350, e.target); } });
    document.addEventListener('submit', e => { if (e.target.matches?.('[data-guide-ask]')) { e.preventDefault(); e.stopPropagation(); clearTimeout(wait); judge(e.target.querySelector('textarea')); } }, true);
    document.addEventListener('keydown', e => { if (e.target.id === 'rg-q' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); clearTimeout(wait); judge(e.target); } });

    const greeted = () => { keep(v => { v.greeted = true; }); };
    const foldButton = (shut, name) => `<button type="button" class="sm" ${name} aria-expanded="${!shut}">${shut ? tr('Atvērt', 'Open') : tr('Paslēpt', 'Hide')}</button>`;
    const foldMark = (section, shut) => { if (!section) return; section.classList.toggle('folded', shut); const b = section.querySelector('[aria-expanded]'); b.setAttribute('aria-expanded', !shut); b.textContent = shut ? tr('Atvērt', 'Open') : tr('Paslēpt', 'Hide'); };
    const foldHome = shut => { keep(v => { v.folded = shut; }); foldMark(document.querySelector('.rg-home'), shut); };
    const foldBlocks = (ids, shut) => { keep(v => { v.shut = blocks.map(b => b.id).filter(id => ids.includes(id) ? shut : v.shut?.includes(id)); }); for (const id of ids) foldMark(document.getElementById('rg-' + id), shut); };
    // Pārskatā ceļvedis ir vienmēr: tas pats lauks, kas ceļveža lapā.
    const homeCard = () => { const seenList = scenarios.filter(x => x.steps?.length), n = seenList.filter(x => state().done[x.id]).length; return `<section class="card rg-home${state().folded ? ' folded' : ''}"${state().greeted ? '' : ' hidden'}><div class="rg-home-head"><h2>${tr('Ceļvedis', 'Guide')}</h2><a class="button sm" href="#guide">${tr('Visi scenāriji', 'All scenarios')}${n ? ` · ${n}/${seenList.length}` : ''}</a>${foldButton(state().folded, 'data-guide-fold')}</div>${ask()}</section>`; };
    // Pirmajā reizē darba vidē: zvaniņā un pārskata augšā, līdz atver ceļvedi vai izvēlas «Vēlāk».
    const hello = () => state().greeted ? '' : `<section class="card rg-hello"><div><h2>${tr('Sāc ar ceļvedi', 'Start with the guide')}</h2><p>${tr('Uzraksti, ko gribi izdarīt, un tas parādīs īstās pogas pa soļiem.', 'Write what you want to do and it shows the real buttons step by step.')}</p></div>
        <div class="row"><a class="button primary" href="#guide">${tr('Atvērt ceļvedi', 'Open the guide')}</a><button type="button" data-guide-later>${tr('Vēlāk', 'Later')}</button></div></section>`;
    function greet() {
        // Pēc visu datu notīrīšanas pārlūkā nekas nedrīkst rasties no jauna.
        if (sessionStorage.getItem('route-guide-told')) return;
        if (app !== 'm' || state().greeted || state().noticed || typeof routeNotices === 'undefined' || !routeNotices) return;
        keep(v => { v.noticed = true; });
        routeNotices.add({ kind: 'info', id: 'guide-hello', title: tr('Sāc ar ceļvedi', 'Start with the guide'), detail: tr('Uzraksti, ko gribi izdarīt, un tas parādīs īstās pogas.', 'Write what you want to do and it shows the real buttons.'), href: '#guide', quiet: true });
    }
    // Poga galvenē visos rīkos, datorā ar nosaukumu, telefonā tikai zīme.
    function button() {
        const before = document.querySelector('.route-find-btn') || ('rgtdl'.includes(app) && document.querySelector('#theme, #language'));
        if (!before || document.querySelector('.rg-btn') || document.body.classList.contains('choosing-workspace')) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'iconbtn ghost rg-btn'; b.dataset.guideOpen = '';
        b.setAttribute('aria-label', tr('Ceļvedis', 'Guide')); b.title = tr('Ceļvedis: ko gribi izdarīt?', 'Guide: what do you want to do?');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1.9-1.1 1.8"/><path d="M12 16.8v.1"/></svg><span>' + tr('Ceļvedis', 'Guide') + '</span>';
        before.before(b);
    }
    addEventListener('DOMContentLoaded', () => {
        button(); new MutationObserver(button).observe(document.body, { childList: true, subtree: true });
        tour = read(sessionStorage, TOUR);
        if (tour && !byId(tour.q?.[tour.i])) tour = null;
        if (tour) run();
    });
    return { page: pageHtml, card: homeCard, hello, greet, open, begin, evaluate, greeted, scenarios, at: () => tour && { ...tour } };
})();

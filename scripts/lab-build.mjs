// RouteLab būve (docs/ROUTELAB-STATUS.md). Ieslēdz tikai ar ROUTE_LAB=1; bez tā būve ir tieši tāda pati kā bez RouteLab.
// Izmaiņas RouteMaster kopīgajos failos (saņemšana, kopija, apvienošana, izvēlne) ir tikai šeit kā precīzi aizvietojumi būvētajā kopijā.
import { readFile } from 'node:fs/promises';

export const labFiles = {
    ...Object.fromEntries(['symbols', 'symbols-studio', 'exercises', 'practical', 'symbols-train', 'pictures', 'terrain', 'trainer', 'topics', 'topics-more'].map(name => [name + '.js', 'apps/learning-content/' + name + '.js'])), 'learning.css': 'apps/learning-content/learning.css',
    ...Object.fromEntries(['calc.js', 'calculators.js', 'kit.js', 'tools.css'].map(name => [name, 'apps/route-tools/' + name])), 'qrcode.js': 'baseline/routecheck/js/vendor/qrcode.js'
};
export const leadFiles = Object.fromEntries(['packets.js', 'model.js', 'access.js', 'pictures-db.js', 'task.js', 'form.js', 'lab.css'].map(name => [name, 'apps/lab/' + name]).concat([['surfaces.js', 'apps/route-tools/surfaces.js']]));

// Tie paši šifrēšanas fragmenti, ko lieto RouteWrite; vienīgā atšķirība: atslēgu padod, nevis ņem no atvērtā uzdevuma.
export function packetCode(crypto, excerpt, replace) {
    let seal = excerpt(crypto, 'async function encryptPacket(', '// Mēģina atšifrēt');
    seal = replace(replace(replace(seal, 'encryptPacket(data)', 'encryptPacket(data, t)'), "    const t = task();\n", ''), "return link('submit', b64(out));", 'return b64(out);');
    return [excerpt(crypto, 'function b64(', '// Objekts'), excerpt(crypto, 'const encodeObj =', 'const EC ='), excerpt(crypto, 'const EC =', 'async function checkPrivateKey('), excerpt(crypto, 'async function aesFromShared(', '// Šifrē'), seal, excerpt(crypto, 'async function decryptPacket(', 'function link(')].join('\n');
}
// Iesūtnes klients ir tas pats, ko lieto RouteWrite un RouteCards; RouteLab savu servera kodu neraksta.
export const labServer = (family, url, testSite, excerpt) => (testSite ? 'const ROUTE_TEST_SITE = true;\n' : '') + 'const ROUTE_SHORTCODE_URL = ' + JSON.stringify(url) + ', routeDev = { on: () => false, log() { } };\n' +
    excerpt(family, 'const routeShortcode = (() => {', '/* V5.9.0: a new tool notice') + excerpt(family, 'const routeInbox = (() => {', '// V9: bind a personal code');
export const qrCode = (scanner, excerpt) => excerpt(scanner, 'function drawQR(', 'function qrCanvas(') + excerpt(scanner, 'const QR_SPLIT_AT', 'const qrSplitIn');
export const source = (root, path) => readFile(new URL(path, root), 'utf8');

// ---------- Integrācijas ielāps ----------
// Vienīgā vieta, kur RouteLab skar RouteMaster kopīgos failus. Ja teksts tajos mainās, būve apstājas, nevis klusi izlaiž.
const once = (code, old, updated) => { if (code.split(old).length !== 2) throw Error('RouteLab patch: expected one occurrence of ' + old); return code.replace(old, () => updated); };
export const patch = {
    family: code => once(code, "['RouteLab', null,", "['RouteLab', 'routelab-lead/',"),
    // `backup` un `intake` enkuri der arī ar RouteGo kodu, kas tajās pašās vietās pieliek savus ierakstus (Studio docs/INTEGRATION-PLAN.md, 3. sadaļa).
    // Pilnā kopija un Google Drive: vadītāja uzdevumi ar atslēgām, rezultāti, profili un piekļuves kodi.
    backup: (code, records) => records + '\n' + once(once(code, ' || /^managed-draft', ' || routeLabRecords.test(id) || /^managed-draft'), "} else if (id === 'inbox') {", "} else if (routeLabRecords.test(id)) {\n            routeLabRecords.validate(id,item,raw.length);\n        } else if (id === 'inbox') {"),
    // Izdots uzdevums nemainās; abu ierīču rezultāti, profili un kodi paliek visi.
    merge: code => once(code, "case 'master-profile': return", `case 'lab-lead': return ids[0] === 'results' ? [fields({entries:list('digest',(o,a,b) => { const {conflict,...x} = {...a,...b}; return {...x,receivedAt:Math.min(a.receivedAt,b.receivedAt),...(a.conflict && b.conflict && {conflict})}; },inside('work'))}),{kind:'work',id:ids[1],refs:[ids[1]]}]
                    : ids[0] === 'profiles' ? [list('id',atom,named('setting')),{kind:'setting',id:ids[0],refs:[]}]
                    : ids[0] === 'desk' ? [fields({grants:list('id',atom,named('setting'))}),{kind:'setting',id:ids[0],refs:[]}] : [atom,{kind:'card',id:ids[1],refs:[ids[1]]}];
                case 'master-profile': return`),
    intake: code => once(code, 'acceptStart(match) : acceptCard(match, token, screen)\n    }', `acceptStart(match) : acceptCard(match, token, screen)
    }, {
        // RouteLab rezultāts (docs/ROUTELAB-STATUS.md): atver tikai ar šajā ierīcē izdota darba atslēgu; saglabā pirms apstiprināšanas.
        parse: value => value.match(/(?:^|#)lab=1&submit=([\\w-]+)$/)?.[1],
        match: async token => { try { const found = await routeLabMaster.match(token), {task} = found.record; return {...found, title:task.title, activity:task.activity && typeof routeData !== 'undefined' ? routeData.activityName(task.activity) : '', group:task.group && typeof routeData !== 'undefined' ? routeData.groupName(task.group) : ''}; } catch (error) { throw fail(error?.code || 'bad-packet'); } },
        accept: async (match, token, screen) => { let got; try { got = routeLabMaster.accept({...match, serverAt:+screen?.remoteItem?.at || 0}); } catch (error) { throw fail('save-failed'); }
            return {kind:'submission', duplicate:got.kind === 'duplicate', name:match.sent.person.name, pct:routeLabMaster.pct(got.graded), href:'routelab-lead/#task=' + match.record.task.id}; }
    }`),
    entry(code) {
        // Pilnā notīrīšana dzēš arī RouteLab uzdevumu attēlus un RouteDemo atvērtās datnes: tās glabājas IndexedDB, nevis pie pārējiem ierakstiem.
        // Ja šajā pārlūkā ir noglabāts cita konta darbs (`route-suite-accounts`, apps/licence/card.js), tā uzdevumu karšu attēli paliek: bez tiem darbu vairs nevar nodot.
        code = once(code, '            wipeLocal();\n', '            wipeLocal(); await wipeLabPictures();\n');
        code = once(code, '    function wipeLocal() {\n', `    async function wipeLabPictures() {
        const open = (name, store, options) => new Promise((done, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store, options); r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => no(r.error || Error('blocked')); });
        const all = (db, store, mode, work) => new Promise((done, no) => { const tx = db.transaction(store, mode), out = work(tx.objectStore(store)); tx.oncomplete = () => done(out.result); tx.onerror = tx.onabort = () => no(tx.error); });
        try {
            let kept = '';
            if (!indexedDB.databases || (await indexedDB.databases()).some(x => x.name === 'route-suite-accounts')) { const db = await open('route-suite-accounts', 'work', { keyPath: 'id', autoIncrement: true }); try { kept = JSON.stringify((await all(db, 'work', 'readonly', s => s.getAll())).map(x => (x.entries || []).filter(([key]) => key.startsWith('route-suite:v1:lab-lead:task:')))); } finally { db.close(); } }
            if (!kept.includes('lab-lead:task:')) { indexedDB.deleteDatabase('route-lab'); return; }
            const db = await open('route-lab', 'pictures'); try { await all(db, 'pictures', 'readwrite', s => { const keys = s.getAllKeys(); keys.onsuccess = () => { for (const key of keys.result) if (!String(key).startsWith('area:') || !kept.includes(String(key).slice(5))) s.delete(key); }; return keys; }); } finally { db.close(); }
        } catch (error) { console.error(error); }
    }
    function wipeLocal() {
        try { indexedDB.deleteDatabase('route-demo-files'); } catch { }
`);
        const start = code.indexOf("            dev('RouteLab', 'sliders'"), end = code.indexOf("            '</div>');", start); if (start < 0 || end < 0) throw Error('RouteLab patch: module overview');
        code = code.slice(0, start) + `            card('RouteLab', 'routelab-lead/', 'sliders', t('Topogrāfijas treniņi: uzdod darbu, saņem un salīdzini rezultātus.','Topography training: assign work, receive and compare results.'),
                (() => { const list = routeLabMaster.tasks(); return \`<div class="mod-figures">\${figure(list.length, t('uzdotie darbi','assigned works'), 'routelab-lead/')}\${figure(list.reduce((n, x) => n + routeLabMaster.results(x.task.id).length, 0), t('saņemti rezultāti','results received'), 'routelab-lead/')}</div>\`; })() +
                links([[t('Uzdot darbu','Assign work'),'routelab-lead/#new'],[t('Dalībnieka skats','Participant view'),'routelab/']])) +
` + code.slice(end);
        const from = code.indexOf("            ${block('RouteLab', 'settings'"), to = code.indexOf('}</div>`;', from); if (from < 0 || to < 0) throw Error('RouteLab patch: results');
        return code.slice(0, from) + "            ${block('RouteLab', 'settings', t('Topogrāfijas treniņi un pārbaudes','Topography training and checks'), labResults())" + once(code.slice(to), '    function dataPage() {', `    function labResults() {
        const list = routeLabMaster.tasks().map(record => ({record, entries:routeLabMaster.results(record.task.id)})).filter(x => x.entries.length);
        return list.length ? \`<div id="lab-results">\${list.map(({record, entries}) => { const marks = entries.map(e => routeLabMaster.pct(routeLab.grade(record, e.result))); return \`<p><a href="routelab-lead/#task=\${escape(record.task.id)}">\${escape(record.task.title)}</a> · \${entries.length} \${t('rezultāti','results')} · \${t('vidēji','avg')} \${Math.round(marks.reduce((a, b) => a + b, 0) / marks.length)}%</p>\`; }).join('')}</div>\` : \`<p class="muted">\${t('Rezultātu vēl nav.','No results yet.')} <a href="routelab-lead/#new">\${t('Uzdot darbu','Assign work')}</a></p>\`;
    }
    function dataPage() {`);
    }
};
// Viss, kas RouteMaster vajadzīgs vērtēšanai, vienā slēgtā gabalā, lai nosaukumi nesajūk ar RouteMaster kodu.
export async function masterBundle(root, packets) {
    const parts = await Promise.all(['apps/route-tools/calc.js', 'apps/learning-content/terrain.js', 'apps/learning-content/symbols.js', 'apps/learning-content/exercises.js', 'apps/learning-content/practical.js', 'apps/learning-content/symbols-train.js', 'apps/lab/packets.js', 'apps/lab/model.js', 'apps/lab-lead/master.js'].map(path => source(root, path)));
    return 'const { routeLab, routeLabMaster } = (() => {\n' + once(parts.join('\n'), '/* ROUTE_PACKETS */', packets) + '\nreturn { routeLab, routeLabMaster };\n})();\n';
}

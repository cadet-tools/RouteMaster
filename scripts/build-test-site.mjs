import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { scopeRouteWrite, scopedFiles } from './routewrite-scope.mjs';
import { answerEditFiles, editAnswers } from './answer-edit.mjs';
import { engineAbout, instrumentsScript, readMapEngine } from './map-engine.mjs';
import { readDemoPack } from './demo-pack.mjs';
import { addColumns } from './columns-build.mjs';
import { addResultGroups } from './result-groups.mjs';
import { addDemo } from './demo-site.mjs';
import { addOwnSession } from './own-session.mjs';
import { labFiles, leadFiles, masterBundle, labServer, packetCode, patch, qrCode } from './lab-build.mjs';

const root = new URL('../', import.meta.url);
const source = new URL('baseline/routecheck/', root);
const target = resolve(process.argv[2] || 'dist');
const release = '5.19.0';
// The online test environment (test-env/, docs/TEST-ENV.md): its own server on the same address and a version that grows
// with every build, because pages and service workers take new files only for a new version.
const testSite = process.env.ROUTE_TEST_SITE === '1';
const licences = testSite && ['1', 'enforce'].includes(process.env.ROUTE_LICENCES) ? process.env.ROUTE_LICENCES : '';
const version = testSite && process.env.ROUTE_BUILD_VERSION || release;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Version must be MAJOR.MINOR.PATCH: ' + version);
// RouteMap preparation (docs/MAP-INTEGRATION.md): off unless ROUTE_MAP=1. Without it the build has no map scripts,
// engine or entry point. RouteWrite never gets the instructor's map scripts.
const routeMap = process.env.ROUTE_MAP === '1';
const mapCode = routeMap ? (await Promise.all(['handoff.js', 'participant.js', 'model.js', 'store.js', 'assets.js'].filter(name => existsSync(new URL('apps/map/' + name, root))).map(name => readFile(new URL('apps/map/' + name, root), 'utf8')))).join('\n') + '\n' : '';
const mapEngineCode = routeMap ? await readMapEngine({ file: process.env.ROUTE_MAP_ENGINE, lock: new URL('engine.lock.json', root), unpinned: process.env.ROUTE_MAP_ENGINE_UNPINNED === '1' }) : '';
// RouteGo (docs/ROUTEGO-STATUS.md) builds on RouteMap maps, so it exists only together with the engine.
const goCode = mapEngineCode ? (await Promise.all(['model.js', 'store.js'].map(name => readFile(new URL('apps/go/' + name, root), 'utf8')))).join('\n') + '\n' : '';
const goMaster = await readFile(new URL('apps/go/master.js', root), 'utf8') + '\n';
// RouteTools and RouteDemo (docs/ROUTETOOLS-ROUTEDEMO-STATUS.md): off unless ROUTE_TOOLS_DEMO=1, because the owner has not approved them yet.
const toolsDemo = process.env.ROUTE_TOOLS_DEMO === '1';
const demoPack = toolsDemo ? await readDemoPack({ dir: process.env.ROUTE_DEMO_PACK, lock: new URL('demo.lock.json', root), engine: engineAbout(mapEngineCode)?.version, unpinned: process.env.ROUTE_DEMO_PACK_UNPINNED === '1' }) : null;
// The guide shows the scenarios of these modules only when they are in the build.
const guideModules = toolsDemo ? ['RouteTools', ...(demoPack ? ['RouteDemo'] : []), ...(process.env.ROUTE_LAB === '1' ? ['RouteLab'] : [])] : [];
if (toolsDemo && !demoPack) console.warn('No ROUTE_DEMO_PACK: RouteDemo is not in this build.');
if (toolsDemo && !mapEngineCode) throw Error('ROUTE_TOOLS_DEMO needs ROUTE_MAP=1 and the map engine');
// RouteLab (docs/ROUTELAB-STATUS.md): off unless ROUTE_LAB=1. It shares the instruments and the learning library with RouteTools and RouteDemo.
const lab = process.env.ROUTE_LAB === '1';
if (lab && !toolsDemo) throw Error('ROUTE_LAB needs ROUTE_TOOLS_DEMO=1');
const clientId = (await readFile(new URL('js/core/cloud-config.js',source),'utf8')).match(/googleClientId:\s*'([\w.-]+\.apps\.googleusercontent\.com)'/)[1];
// A test address may keep its Drive copies apart from the public ones in the same Google account (docs/GOOGLE-SYNC.md). The public build never has a space.
const driveSpace = testSite && process.env.ROUTE_DRIVE_SPACE || '';
if (driveSpace && !/^[a-z]{3,20}$/.test(driveSpace)) throw Error('ROUTE_DRIVE_SPACE: 3 to 20 small letters');
const labRecords = lab ? await readFile(new URL('apps/lab-lead/records.js', root), 'utf8') : '';
const mergeCode = await readFile(new URL('apps/master/merge.js',root),'utf8'), backupCode = await readFile(new URL('apps/master/backup.js',root),'utf8');
const syncCode = 'const ROUTE_GOOGLE_ID = '+JSON.stringify(clientId)+', ROUTE_DRIVE_SPACE = '+JSON.stringify(driveSpace)+';\n'+(lab ? patch.merge(mergeCode) : mergeCode)+'\n'+await readFile(new URL('apps/master/sync.js',root),'utf8');
const instructorCode = mapCode+goCode+'\n'+(lab ? patch.backup(backupCode, labRecords) : backupCode)+'\n'+syncCode+"\naddEventListener('DOMContentLoaded',()=>routeDrive.start());\n";
const commonCode = await readFile(new URL('js/ui/common.js', source), 'utf8');
const icons = commonCode.match(/^const ICONS = (\{[\s\S]*?^\});/m)?.[1];
if (!icons) throw Error('RouteCheck icon definitions changed');
const brands = ['RouteMaster','RouteCards','RouteWrite','RouteCheck','RouteGo','RouteMap','RouteLab', ...(toolsDemo ? ['RouteTools','RouteDemo'] : [])];
const brandSource = name => new URL('apps/family/brand-assets/' + name.toLowerCase() + '/', root);
const logos = Object.fromEntries(await Promise.all(brands.map(async name => [name,
    (await readFile(new URL('logo.svg', brandSource(name)), 'utf8')).trim()
        .replace('role="img" aria-label="' + name + '"', 'aria-hidden="true"')
        .replace('<svg ', '<svg data-route-brand="' + name + '" ')])));
const brandIcons = ['logo.svg','glyph.svg','maskable.svg','favicon.ico','icon-16.png','icon-32.png','icon-48.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
const manifestIcons = () => [[192,'any'],[512,'any'],[512,'maskable']].map(([size,purpose]) => ({
    src: 'assets/icon-' + (purpose === 'maskable' ? 'maskable-' : '') + size + '.png?v=' + version,
    sizes: size + 'x' + size, type: 'image/png', purpose
}));
async function installBrand(dir, name, from = brandSource(name)) {
    for (const asset of brandIcons) await cp(new URL(asset, from), join(dir, 'assets', asset));
    // Keep the historical URL compatible, but never serve the old mark in the Route family.
    await cp(new URL('maskable.svg', from), join(dir, 'assets', 'home-icon.svg'));
}
function brandLinks(html) {
    return html.replace(/(href="(?:assets\/logo\.svg|assets\/icon-180\.png|manifest\.webmanifest))(?:\?v=[^"]+)?"/g, '$1?v=' + version + '"');
}
// Apps Script short code server (docs/APPS-SCRIPT.md). Empty = short codes off (the tools say so clearly).
// Deployed by the owner on 2026-12-19 (public web app URL, not a secret). ROUTE_SHORTCODE_URL='' builds without it.
const publicServer = 'https://script.google.com/macros/s/AKfycbxg7Xjq7dOzH-OA72i6HV2nWgt0VKrLnxPMtCZ77lPuIZTqe5KNLxJ-D8BIC0XupiMF/exec';
// The test environment has its own Apps Script deployment (test-env/server.json) or the server built into it, never the public one.
const testServer = process.env.ROUTE_TEST_SERVER || '/server/exec';
if (testServer !== '/server/exec' && (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{10,}\/exec$/.test(testServer) || testServer === publicServer)) throw Error('ROUTE_TEST_SERVER must be the /exec address of a separate Apps Script deployment');
const shortcodeUrl = testSite ? testServer : process.env.ROUTE_SHORTCODE_URL ?? publicServer;
const familyCode = (testSite ? 'const ROUTE_TEST_SITE = true;\n' : '') + 'const ROUTE_FAMILY_VERSION = ' + JSON.stringify(version) + ';\nconst ROUTE_SHORTCODE_URL = ' + JSON.stringify(shortcodeUrl) + ';\n' + 'const ROUTE_FAMILY_ICONS = ' + icons + ';\nconst ROUTE_BRAND_ICONS = ' + JSON.stringify(logos) + ';\n' +
    // The RouteMap page exists only in a build that has the engine.
    (await readFile(new URL('apps/family/family.js', root), 'utf8')).replace("['RouteMap', null,", () => mapEngineCode ? "['RouteMap', 'routemap/'," : "['RouteMap', null,").replace("['RouteGo', null,", () => mapEngineCode ? "['RouteGo', 'routego/'," : "['RouteGo', null,")
        // RouteTools and RouteDemo are in the list only in a build that has their pages.
        .replace(/(\['RouteLab', null, [^\]]+\])/, entry => entry + (toolsDemo ? ",\n        ['RouteTools', 'routetools/', 'calc', 'Instrumenti un kalkulatori', 'Instruments and calculators'],\n" +
            "        ['RouteDemo', " + (demoPack ? "'routedemo/'" : 'null') + ", 'monitor', 'Tāfele un projektors stundai', 'Board and projector for lessons']" : ''))
        .replace(/^[\s\S]*$/, code => lab ? patch.family(code) : code);

// Build from the frozen source. Fail when a future source update changes an integration point.
async function edit(dir, path, transform) {
    const file = join(dir, path);
    await writeFile(file, transform(await readFile(file, 'utf8')));
}
function replace(source, old, updated) {
    if (source.split(old).length !== 2) throw Error('Expected one occurrence of ' + old);
    return source.replace(old, () => updated);
}
async function scopeScripts(dir, namespace) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name !== 'vendor') await scopeScripts(join(dir, entry.name), namespace);
        if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
        await edit(dir, entry.name, code => code
            .replace(/(['"])routecheck:(?=[a-z])/g, '$1' + namespace)
            .replaceAll("'rc32-lock-'", "'" + namespace + "lock:'")
            .replaceAll("'rc-test'", "'" + namespace + "storage-test'"));
    }
}
async function buildRole(path, learner, tool) {
    const dir = join(target, path);
    const brand = learner ? 'RouteWrite' : tool === 'cards' ? 'RouteCards' : tool === 'check' ? 'RouteCheck' : 'RouteMaster';
    const namespace = 'routemaster:' + path + ':v1:';
    await mkdir(dir, { recursive: false });
    for (const entry of ['assets', 'css', 'js', 'index.html', 'sw.js', 'manifest.webmanifest', 'privatums.html', 'privacy-en.html']) {
        await cp(new URL(entry, source), join(dir, entry), { recursive: true });
    }
    for (const file of answerEditFiles) await edit(dir, file, code => editAnswers(file, code));
    await edit(dir, 'js/ui/render.js', code => replace(code, "['help', 'book', 'Instrukcija']", "['help', 'book', uiLanguage === 'en' ? 'Guide' : 'Ceļvedis']"));
    // The old standalone instructions are gone: the only instructor guide is apps/guide (docs/USER-GUIDE.md).
    await edit(dir, 'js/ui/instructor.js', code => {
        const start = code.indexOf('function helpPage() {'), end = code.indexOf('function menuPage()', start);
        if (start < 0 || end < 0) throw Error('Help page changed');
        return code.slice(0, start) + `function helpPage() { return header(uiLanguage === 'en' ? 'Guide' : 'Ceļvedis') + '<section class="card"><a class="button primary" href="../#guide">' + (uiLanguage === 'en' ? 'Open the guide' : 'Atvērt ceļvedi') + '</a></section>'; }\n` + code.slice(end);
    });
    await installBrand(dir, brand);
    await scopeScripts(join(dir, 'js'), namespace);
    await addColumns(edit, (from, to) => cp(new URL(from, root), join(dir, to)), dir, { version: '6.26.5', instructor: !learner });
    await addResultGroups(edit, dir);
    await addOwnSession(edit, dir);
    // Keep Google Drive disabled in both test entry points.
    await writeFile(join(dir, 'js/core/cloud-config.js'), 'window.ROUTECHECK_CONFIG = { googleClientId: "" };\n');
    await edit(dir, 'sw.js', code => code
        .replace('routecheck-shell-v1:', namespace + 'shell:')
        .replaceAll("'routecheck:", "'" + namespace)
        // Precache the versioned icons referenced by the manifest, not just by HTML.
        .replace("const files = new Set([...assets.map(url => url.href),", "const files = new Set([...assets.map(url => url.href), ..."+JSON.stringify(manifestIcons().map(icon=>icon.src))+".map(path => new URL(path, root).href),"));
    await edit(dir, 'index.html', html => brandLinks(html)
        .replace(/<title>[^<]+<\/title>/, '<title>' + brand + '</title>')
        .replace('name="routecheck-version" content="6.26.5"', 'name="routecheck-version" content="' + version + '"')
        .replace(/\?v=[0-9.]+/g, '?v=' + version)
        .replace(/(name="(?:apple-mobile-web-app-title|application-name)" content=")RouteCheck/g, '$1' + brand));
    await edit(dir, 'js/core/state.js', code => replace(code,
        "const VERSION = '6.26.5';", "const VERSION = '" + version + "';"));
    await edit(dir, 'manifest.webmanifest', contents => {
        const manifest = JSON.parse(contents);
        manifest.icons = manifestIcons();
        manifest.name = brand;
        manifest.short_name = brand;
        manifest.description = learner ? 'Maršruta kartīšu aizpildīšana un iesniegšana.' : 'Maršruta kartīšu, grupu un rezultātu pārvaldība.';
        return JSON.stringify(manifest, null, 2) + '\n';
    });

    if (learner) {
        await edit(dir, 'js/app.js', code => {
            code = replace(code, "else if (hash.startsWith('#submit=')) {\n        if (!(await foreignSubmission(location.href))) { standalone = true; page = 'transfer'; transfer = location.href; }",
                "else if (hash.startsWith('#submit=')) {\n        if (!(await foreignSubmission(location.href))) openStudentStart();");
            code = replace(code, "standalone = true; shareIn = location.href; page = 'shareOpen';", "openStudentStart();");
            const start = code.indexOf('        if (phoneSimulation) await loadPhoneSimulation();');
            const end = code.indexOf('    } catch (err) { qrRouteError(err); }', start);
            if (start < 0 || end < 0) throw Error('RouteWrite startup block has changed');
            return code.slice(0, start) + `        standalone = true;
        if (location.hash) await openQRRoute(location.hash);
        else if (!await restoreStudentRoute({ includeSavedWork: true })) openStudentStart();
` + code.slice(end);
        });
        await edit(dir, 'js/core/state.js', code => replace(code,
            "const previewMode = typeof location !== 'undefined' && /[?&]preview=1(&|$)/.test(location.search || '');",
            'const previewMode = false;'));
        await edit(dir, 'js/core/security.js', code => replace(code,
            "history.replaceState(null, '', location.pathname + location.search + '#task=' + encodeObj(publicTask));",
            "taskHash = '#task=' + encodeObj(publicTask);\n    replaceRoute(taskHash);\n    saveDraft(true);"));
        await edit(dir, 'js/ui/render.js', code => replace(code,
            "const studentBrand = (standalone || previewMode) && ['student', 'result', 'studentStart'].includes(page);",
            'const studentBrand = true;'));
        await edit(dir, 'js/ui/startup.js', code => code
            .replace("document.title = 'RouteCheck — route cards';", "document.title = 'RouteWrite';"));
        // The participant installs RouteWrite, not RouteCheck (tutorial home-screen hint, LV and EN).
        await edit(dir, 'js/ui/tutorial.js', code => replace(code, 'Ērtākam darbam pievieno RouteCheck sākuma ekrānam', 'Ērtākam darbam pievieno RouteWrite sākuma ekrānam'));
        await edit(dir, 'js/locales/en.js', code => replace(code, '"Ērtākam darbam pievieno RouteCheck sākuma ekrānam": "Add RouteCheck to your home screen for easy access"', '"Ērtākam darbam pievieno RouteWrite sākuma ekrānam": "Add RouteWrite to your home screen for easy access"'));
    } else if (tool) {
        await specialize(dir, tool, brand);
    } else {
        // Keep the existing instructor workspace and group selection across work areas.
        await cp(new URL('apps/instructor/navigation.js', root), join(dir, 'js/ui/route-master.js'));
        await cp(new URL('apps/instructor/navigation.css', root), join(dir, 'css/route-master.css'));
        await edit(dir, 'index.html', html => replace(replace(html, '</head>',
            '<link rel="stylesheet" href="css/route-master.css?v=' + version + '"></head>'),
            '<script src="js/app.js?v=' + version + '"></script>',
            '<script src="js/ui/route-master.js?v=' + version + '"></script>\n<script src="js/app.js?v=' + version + '"></script>'));
        await edit(dir, 'js/ui/render.js', code => {
            code = replace(code, 'const NAV = () => [', 'const NAV = () => routeMasterNavigation([');
            code = replace(code, '];\nconst TABS =', ']);\nconst TABS =');
            code = replace(code, '<b>Route<span>Check</span>', '<b>Route<span>Master</span>');
            code = replace(code, 'RouteCheck ${VERSION}</span>', 'RouteMaster ${VERSION}</span>');
            return replace(code, "$('main').innerHTML = warn +", "$('main').innerHTML = routeMasterAreaBar() + warn +");
        });
        await edit(dir, 'js/ui/instructor.js', code => replace(code, "return header(uiText('Dati un rezerves kopija'),",
            "return routeMasterBackupIntro() + header(uiText('Dati un rezerves kopija'),"));
        await edit(dir, 'js/core/store.js', code => replace(code, 'if (restoredPending) saveWorkspace();',
            'routeMasterRestorePreferences(x.workspace);\n    saveWorkspace();'));
        await edit(dir, 'js/ui/startup.js', code => replace(code,
            "document.title = 'RouteCheck — route cards';", "document.title = 'RouteMaster';"));
    }
    if (!learner) {
        // Task and feedback QR open the sibling learner entry point on the published site.
        await edit(dir, 'js/core/crypto.js', code => replace(code,
            "function link(kind, token) { return base ? base + '#' + kind + '=' + token : kind + '=' + token; }",
            `function link(kind, token) {
    const destination = base && ['task', 'result', 'unlock'].includes(kind)
        ? new URL('../routewrite/', base).href : base;
    return destination ? (kind === 'task' || kind === 'result' || kind === 'unlock' ? (window.routeShare || String)(destination) : destination) + '#' + kind + '=' + token : kind + '=' + token;
}`));
    }
    await addFamily(dir, brand, tool);
    if (learner && mapEngineCode) await addTaskMap(dir);
    if (tool) await addGuide(dir, '<script src="js/ui/common.js?v=' + version + '"></script>');
    // Preparation steps, grading approval and the buttons between the card, its grading and the start (docs/CARD-PREPARE.md).
    if (tool === 'cards') {
        await cp(new URL('apps/tools/prepare-flow.js', root), join(dir, 'js/ui/prepare-flow.js'));
        const after = '<script src="js/ui/route-tool.js?v=' + version + '-ui2"></script>\n';
        await edit(dir, 'index.html', html => replace(html, after, after + '<script src="js/ui/prepare-flow.js?v=' + version + '"></script>\n'));
    }
    if (tool === 'cards' && mapEngineCode) await addTaskMap(dir, true);
    if (tool === 'cards' && routeMap && existsSync(new URL('apps/tools/map-choice.js', root))) {
        await cp(new URL('apps/tools/map-choice.js', root), join(dir, 'js/ui/map-choice.js'));
        const after = '<script src="js/ui/route-tool.js?v=' + version + '-ui2"></script>\n';
        await edit(dir, 'index.html', html => replace(html, after, after + '<script src="js/ui/map-choice.js?v=' + version + '"></script>\n'));
    }
    if (learner) {
        await cp(new URL('apps/family/student-scope.js', root), join(dir, 'js/core/student-scope.js'));
        await edit(dir, 'index.html', html => replace(html, '<script src="js/ui/route-family.js?v=' + version + '"></script>', '<script src="js/core/student-scope.js?v=' + version + '"></script>\n<script src="js/ui/route-family.js?v=' + version + '"></script>'));
        for (const file of [...scopedFiles, 'js/ui/tutorial.js']) await edit(dir, file, code => scopeRouteWrite(file, code));
    }
}

function familyTheme(code, legacyKey) {
    code = code.replaceAll(legacyKey + 'theme', 'route-suite:v1:appearance').replaceAll(legacyKey + 'bg', 'route-suite:v1:appearance-bg');
    code = code.replace("getItem('route-suite:v1:appearance') || 'auto'", "getItem('route-suite:v1:appearance') || localStorage.getItem('" + legacyKey + "theme') || 'auto'");
    code = replace(code, "if (stu && !['auto', 'light', 'oled'].includes(p)) p = 'auto';", "")
        .replace("stu ? ['auto', 'light', 'oled'] : ", "")
        .replace("const stu = studentTheme();", "")
        .replace("Izglītojamajam: tikai pēc ierīces (noklusējums), gaišs un OLED.", "Visai saimei kopīga palete.");
    // V5.7.5: moving between Route modules in the same tab skips the start logo; a fresh open or reload shows it.
    code += "\ntry { const w = +sessionStorage.getItem('route-suite:warm'), nav = performance.getEntriesByType('navigation')[0]; if (w && Date.now() - w < 36e5 && nav?.type !== 'reload' && document.referrer && new URL(document.referrer).origin === location.origin) document.documentElement.classList.add('route-warm'); } catch { }\naddEventListener('pagehide', () => { try { sessionStorage.setItem('route-suite:warm', String(Date.now())); } catch { } });";
    code += "\naddEventListener('pageshow', applyTheme);\naddEventListener('storage', e => { if (e.key?.startsWith('route-suite:v1:appearance')) applyTheme(); });\n";
    return replace(code, "p === 'auto' || (stu && p === 'light')", "['auto', 'light', 'dark'].includes(p)")
        .replace("p === 'auto' ? sysDark : false", "p === 'auto' ? sysDark : p === 'dark'");
}

async function addFamily(dir, brand, tool) {
    await writeFile(join(dir, 'js/ui/route-family.js'), familyCode + (tool ? instructorCode : ''));
    if (tool) {
        await edit(dir,'js/ui/prefs.js', code => code.replace(/^    return header\(uiText\('Iestatījumi'\), linked .*$/m,
            `    return header(uiText('Iestatījumi')) + '<section class="card"><h2>Google Drive</h2><p data-drive-status></p><a class="btn" href="../' + (window.routeLicence && !window.ROUTE_DEMO ? '#account' : '#settings') + '">' + (uiLanguage === 'en' ? 'Manage sync in RouteMaster' : 'Pārvaldīt sinhronizāciju RouteMaster') + '</a></section>' +`));
        for (const [file,description] of [
            ['privatums.html','RouteMaster iestatījumos vadītājs var pieslēgt Google Drive. Konta ID piesaista vietējo vidi vienam kontam. E-pasts identificē sesiju. Vadītāja dati un kartīšu atslēgas tiek šifrēti pārlūkā un saglabāti Drive lietotnes mapē katrai ierīcei atsevišķi. Atvienošana kopijas nedzēš. Dalībnieku melnraksti netiek sinhronizēti.'],
            ['privacy-en.html','In RouteMaster settings instructors may enable Google Drive. The account ID binds this workspace to one account. Email identifies the session. Instructor data and card keys are encrypted locally and stored per device in Drive app data. Disconnecting keeps the copies. Participant drafts are excluded.']
        ]) await edit(dir,file,html=>html.replace(/(<h2>[^<]*Google[^<]*<\/h2>)[\s\S]*?<\/section>/,'$1<p>'+description+'</p></section>' + (file === 'privatums.html'
            ? '<section><h2>Serveris: īsie kodi un attālinātā izpilde</h2><p>CADET.LV serveris (Google Apps Script) glabā tikai to, kas jau būtu QR kodā: uzdevuma saiti un šifrētus darbus, incidentus un pieprasījumus — atšifrēt tos var tikai vadītājs. Attālinātai grupai RouteCards nodod serverim kartītes vērtēšanas datus; dalībnieka ierīce pēc iesniegšanas nosūta atbildes ar dalībnieka ID (bez vārda), un serveris atdod kopsavilkumu bez pareizajām atbildēm. Īsie kodi derīgi līdz 30 minūtēm, iesūtnes 14 dienas, vērtēšanas dati un kopsavilkumi 30 dienas. E-pasta paziņojumiem tiek glabāta apstiprinātā adrese; vēstulēs nav darba satura. Kontu, atklātu vārdu un IP adrešu serverī nav.</p></section>'
            : '<section><h2>Server: short codes and remote work</h2><p>The CADET.LV server (Google Apps Script) keeps only what a QR code would hold: the task link and encrypted work, incidents and requests — only the instructor can decrypt them. For a remote group RouteCards gives the server the card’s grading data; after submitting, the participant’s device sends the answers with a participant ID (no name) and the server returns a summary without correct answers. Short codes last up to 30 minutes, inboxes 14 days, grading data and summaries 30 days. For e-mail notices the confirmed address is kept; e-mails contain no work content. No accounts, readable names or IP addresses are kept on the server.</p></section>')));
    }
    await cp(new URL('apps/family/family.css', root), join(dir, 'css/route-family.css'));
    await edit(dir, 'index.html', html => {
        const common = '<script src="js/ui/common.js?v=' + version + '"></script>';
        html = html.replace('<html ', '<html data-family-root="../" ');
        return replace(replace(html, '</head>', '<link rel="stylesheet" href="css/route-family.css?v=' + version + '"></head>'),
            common, '<script src="js/ui/route-family.js?v=' + version + '"></script>\n' + common);
    });
    const namespace = 'routemaster:' + (tool ? brand.toLowerCase() : brand === 'RouteWrite' ? 'routewrite' : 'test-instructor') + ':v1:';
    if (tool || brand === 'RouteWrite') {
        await edit(dir, 'js/ui/prefs.js', code => {
            const i = code.indexOf('const BG_SWATCHES =');
            if (i < 0 || !code.slice(i).includes('function styleChooser()')) throw Error('Style picker changed');
            return code.slice(0,i) + "function styleChooser() { return routeFamily.stylePicker(uiLanguage === 'en'); }\n";
        });
    await edit(dir, 'js/core/locale.js', code => {
        const old = 'routemaster:' + brand.toLowerCase() + ':v1:language';
        return replace(code, "const UI_LANG_KEY = '" + old + "';", "const UI_LANG_KEY = 'route-suite:v1:ui-language';")
            .replace("localStorage.getItem(UI_LANG_KEY) === 'en'", "(localStorage.getItem(UI_LANG_KEY) || JSON.parse(localStorage.getItem('route-suite:v1:language') || 'null') || localStorage.getItem('" + old + "')) === 'en'");
    });
    }
    await edit(dir, 'js/core/theme.js', code => familyTheme(code, namespace));
    for (const privacy of ['privatums.html', 'privacy-en.html']) {
        await edit(dir, privacy, html => brandLinks(html).replace('<b>Route<span>Check</span></b>', '<b>Route<span>' + brand.slice(5) + '</span></b>'));
    }
    await edit(dir, 'js/core/qr.js', code => code
        .replace("label = mode === 'instructor' ? 'Check' : 'Write'", "label = mode === 'instructor' ? " + JSON.stringify(brand.slice(5)) + " : 'Write'")
        .replace('<div class="sc-ttl">${LOGO}', '<div class="sc-ttl">${routeFamily.brandIcon("Route" + label)}'));
    await edit(dir, 'js/ui/common.js', code => {
        code = code.replace(/^const LOGO = `[^\n]+`;/m, 'const LOGO = routeFamily.brandIcon(' + JSON.stringify(brand) + ');');
        code = code.replace('<b>Route<span>Check</span></b></span></div>', '<b>Route<span>' + brand.slice(5) + '</span></b></span></div>');
        const start = code.indexOf('function entryBrand(student) {');
        const end = code.indexOf('\nfunction presentationBrand()', start);
        if (start < 0 || end < 0) throw Error('Route startup brand anchor changed');
        return code.slice(0, start) +
            'function entryBrand(student) { return `<div class="brand entry-brand">${routeFamily.brand(student ? "RouteWrite" : "' + brand + '", uiLanguage === "en", true)}</div>`; }' +
            code.slice(end);
    });
    await edit(dir, 'js/ui/render.js', code => {
        const start = code.indexOf('    const brand = `${LOGO}${studentBrand');
        const end = code.indexOf('\n    const brandControl', start);
        if (start < 0 || end < 0) throw Error('Route toolbar brand anchor changed');
        code = code.slice(0, start) + '    const brand = routeFamily.brand(studentBrand ? "RouteWrite" : "' + brand + '", uiLanguage === "en");' + code.slice(end);
        code = code.replace('aria-label="Pārlādēt RouteCheck"', 'aria-label="${uiLanguage === \'en\' ? \'Reload ' + brand + '\' : \'Pārlādēt ' + brand + '\'}"')
            .replace("document.title = uiText('Pieteikšanās RouteCheck')", "document.title = uiLanguage === 'en' ? 'Sign in · " + brand + "' : 'Pieteikšanās " + brand + "'")
            .replace('ir RouteCheck izglītojamā darba vide', 'ir RouteMaster izglītojamā darba vide');
        const footerStart = code.indexOf('function renderFoot() {');
        const footerEnd = code.indexOf('\n// Ūdenszīme:', footerStart);
        if (footerStart < 0 || footerEnd < 0) throw Error('Route footer anchor changed');
        code = code.slice(0, footerStart) +
            "function renderFoot() { $('foot').innerHTML = routeFamily.footer('" + brand + " V' + VERSION, uiLanguage === 'en', browserLabel(), privacyControl(), standalone || previewMode); }" + code.slice(footerEnd);
        if (brand === 'RouteWrite') return code.replaceAll('RouteCheck ${VERSION}', 'RouteWrite ${VERSION}');
        const context = tool ? 'toolContext, workspace.activeId' : 'null, null';
        if (tool) code = code.replaceAll('window.scrollY', 'routeFamily.scrollTop()').replaceAll('window.scrollTo?.(', 'routeFamily.scrollTo(').replaceAll('window.scrollTo(', 'routeFamily.scrollTo(');
        if (tool) code = replace(code, '${backBtn}${brandControl}<div class="spacer">', '${(!entry && !(page === "menu" && backBtn) && !standalone && !previewMode && !presentWin && !presentMode && page !== "feedbackPresent") ? routeFamily.backLink(uiLanguage === "en", ' + context + ') : backBtn}${brandControl}<div class="spacer">');
        return replace(code, '${cloudBtn}${calcBtn}${infoBtn}${languageBtn}',
            '${cloudBtn}${calcBtn}${infoBtn}${(!standalone && !previewMode && !presentWin && !presentMode && page !== "feedbackPresent") ? routeFamily.menu("' + brand + '", uiLanguage === "en", ' + context + ') : ""}${languageBtn}');
    });
    if (brand === 'RouteCards') {
        await edit(dir, 'js/ui/prefs.js', code => code.replace('Pieteikšanās RouteCheck', 'Pieteikšanās RouteCards').replace('Šifrēta RouteCheck kartīte', 'Šifrēta RouteCards kartīte'));
        await edit(dir, 'js/ui/instructor.js', code => code.replace('RouteCheck — digitālā maršruta kartīte', 'RouteCards — digitālā maršruta kartīte')
            .replace('Kā novadīt nodarbību ar RouteCheck', 'Kā sagatavot kartīti ar RouteCards').replace('placeholder="https://cadet-tools.github.io/RouteCheck/"', 'placeholder="https://cadet-tools.github.io/RouteMaster/routecards/"'));
    }
}

// The leader's licence (docs/ACCOUNTS-LICENSING.md), only in a test site that asks for it: ROUTE_LICENCES=1 shows the state, «enforce» also asks
// before new work. The pages of participants, the tools, the demonstration board and the learning topics never have it.
async function addLicence(dir, before) {
    const name = dir === target ? '' : relative(target, dir);
    if (!licences || !['', 'routecards', 'routecheck', 'routemap', 'routego', 'routelab-lead'].includes(name)) return;
    // Where the offline copy of RouteCards and RouteCheck keeps its scripts.
    const file = ['routecards', 'routecheck'].includes(name) ? 'js/core/licence.js' : 'licence.js';
    await writeFile(join(dir, file), replace(await readFile(new URL('apps/licence/licence.js', root), 'utf8'), 'false /* ROUTE_LICENCE_ENFORCE */', String(licences === 'enforce')));
    await edit(dir, 'index.html', html => replace(html, before, '<script src="' + file + '?v=' + version + '" data-home="' + (!name ? './' : file === 'licence.js' ? '../' : '../../../') + '"' + (name ? '' : ' defer') + '></script>\n' + before));
}
// The guide (docs/USER-GUIDE.md) for the instructor tools, never for RouteWrite. It needs family.js, so it comes right after it.
async function addGuide(dir, before) {
    await addLicence(dir, before);
    for (const name of ['content.js', 'guide.js', 'guide.css']) await cp(new URL('apps/guide/' + name, root), join(dir, name.replace('content', 'guide-content')));
    if (guideModules.length) await edit(dir, 'guide-content.js', code => replace(code, 'const built = [];', 'const built = ' + JSON.stringify(guideModules) + ';'));
    await edit(dir, 'index.html', html => replace(replace(html, '</head>', '<link rel="stylesheet" href="guide.css?v=' + version + '"></head>'), before,
        '<script src="guide-content.js?v=' + version + '"></script>\n<script src="guide.js?v=' + version + '"></script>\n' + before));
}

async function specialize(dir, tool, brand) {
    if (tool === 'check') await edit(dir, 'js/core/store.js', code =>
        replace(code,'async function mergeTasks(tasks) {', `async function mergeTasks(tasks) {
    for (const record of Object.values(tasks)) {
        if (record?.keys) record.keys = { encPriv: record.keys.encPriv, encPub: record.keys.encPub };
    }`));
    if (tool === 'cards') await cp(new URL('apps/tools/migration.js', root), join(dir, 'js/ui/route-migration.js'));
    await cp(new URL('apps/tools/context.js', root), join(dir, 'js/core/route-context.js'));
    await cp(new URL('apps/tools/workspace.js', root), join(dir, 'js/ui/route-tool.js'));
    if (routeMap && tool === 'cards') await edit(dir, 'js/ui/route-tool.js', code => 'const ROUTE_MAP = true;\n' + instrumentsScript(mapEngineCode) + code);
    // V5.9.5: group rows count the work received in RouteMaster for that group (not only this tool's own copy).
    await edit(dir, 'js/ui/instructor.js', code => code
        .replace('${r.subs?.length || 0} darbi', '${routeWorkCount(r)} darbi')
        .replace('${record.subs?.length || 0} darbi', '${routeWorkCount(record)} darbi')
        // A card published directly to a RouteMaster group shows its received works too.
        .replace('${card.refs.length} posmi${count}</div>', '${card.refs.length} posmi${count}${card.routeContext && card.published ? \' · \' + routeWorkCount(card) + \' \' + uiText(\'darbi\') : \'\'}</div>'));
    await edit(dir, 'index.html', html => {
        html = replace(html, '<html lang="lv">', '<html lang="lv" data-tool="' + tool + '">');
        const nav = '<script src="js/ui/render.js?v=' + version + '"></script>';
        return replace(html, nav,
            '<script src="js/core/route-context.js?v=' + version + '"></script>\n' +
            (tool === 'cards' ? '<script src="js/ui/route-migration.js?v=' + version + '"></script>\n' : '') +
            '<script src="js/ui/route-tool.js?v=' + version + '-ui2"></script>\n' + nav);
    });
    await edit(dir, 'js/ui/instructor.js', code => {
        const start = code.indexOf('        uiText`<section class="card"><h2>Sinhronizācija ar Google Drive');
        const end = code.indexOf('        uiText`<section class="card"><h2>Dati un drošība',start);
        if (start < 0 || end < 0) throw Error('About section changed');
        code = (code.slice(0,start) + code.slice(end))
            .replace(/ Ja ieslēdz sinhronizāciju, šifrēta kopija[^<]+/, '')
            .replace(/^ +uiText.*(?:Sinhronizācijas parole ir sadaļā|Ja Google Drive ir pieslēgts|Bez Google Drive sinhronizācijas).*$/gm, '');
        return code;
    });
    await edit(dir, 'js/core/state.js', code => replace(code, "name: 'RouteCheck'", "name: '" + brand + "'"));
    // V5.8.0: task search finds a word part anywhere in card title, session, group or school, without diacritics.
    await edit(dir, 'js/ui/instructor.js', code => replace(code,
        "if (tf.q && !(workspace.tasks[cardRootId(r)]?.title || r.title || '').toLocaleLowerCase('lv').includes(tf.q.toLocaleLowerCase('lv'))) return false;",
        "if (tf.q && !routeSearch.match([workspace.tasks[cardRootId(r)]?.title, r.title, r.group, r.school, r.published?.school].join(' '), tf.q)) return false;"));
    // V5.7.5: a new delete confirmation starts with an empty code field (the old dialog kept the previous code).
    await edit(dir, 'js/ui/danger.js', code => replace(replace(code,
        "typed = $('dangerCode')?.value || ''", "typed = ($('dangerCode')?.dataset.code === d.code && $('dangerCode')?.value) || ''"),
        '<input id="dangerCode" class="danger-input"', '<input id="dangerCode" data-code="${d.code}" class="danger-input"'));
    await edit(dir, 'js/ui/common.js', code => replace(replace(code,
        "student ? 'Write' : 'Check'", "student ? 'Write' : '" + brand.slice(5) + "'"),
        // V5.7.5: the task QR presentation is for participants and opens RouteWrite.
        '<b>Route<span>Check</span></b></span></div>`; }', '<b>Route<span>' + (tool === 'cards' ? 'Write' : 'Check') + '</span></b></span></div>`; }'));
    await edit(dir, 'js/ui/startup.js', code => {
        code = replace(code, "const label = student ? 'Write' : 'Check';", "const label = student ? 'Write' : '" + brand.slice(5) + "';");
        return replace(code, "document.title = 'RouteCheck — route cards';", "document.title = '" + brand + "';");
    });
    await edit(dir, 'js/ui/render.js', code => {
        code = replace(code, 'const NAV = () => [', 'const NAV = () => toolNavigation([');
        const start = code.indexOf('];\nconst TABS = ');
        const end = code.indexOf('\nlet navCollapsed', start);
        if (start < 0 || end < 0) throw Error('Tool navigation anchor changed');
        code = code.slice(0, start) + ']);\nconst TABS = toolTabs();' + code.slice(end);
        code = replace(code, '<b>Route<span>Check</span>', '<b>Route<span>' + brand.slice(5) + '</span>');
        code = replace(code, 'RouteCheck ${VERSION}</span>', brand + ' ${VERSION}</span>');
        code = replace(code, 'function render() {', 'function render() {\n    toolEnforcePage();');
        code = replace(code, '({ home, tasks:', '({ home: toolHome, tasks:');
        code = replace(code, "$('main').innerHTML = warn +", "$('main').innerHTML = toolContextBar() + warn +");
        if (tool === 'check') {
            const start = code.indexOf(': uiText`${taskSwitcher()}\n        <details');
            const end = code.indexOf('\n    placeInstructorControls(controls);', start);
            if (start < 0 || end < 0) throw Error('Instructor creation menu anchor changed');
            code = code.slice(0, start) + ': taskSwitcher();' + code.slice(end);
        }
        return code;
    });
    await edit(dir, 'js/app.js', code => {
        code = code.replaceAll('window.scrollTo(', 'routeFamily.scrollTo(');
        code = replace(code, "let a = el.dataset.a, v = el.dataset.v; notice = ''; noticeTone = '';",
            "let a = el.dataset.a, v = el.dataset.v;\n    if (!toolAllowsAction(a, v)) return;\n    notice = ''; noticeTone = '';");
        code = replace(code, 'switch (a) {\n            case \'tutorialNext\'',
            "switch (a) {\n            case 'toolReview': toolOfferReview(); return;\n            case 'toolReviewFile': toolExportReview(); return;\n            " + (routeMap ? "case 'toolMapFile': await toolMapFile(); return;\n            " : '') + "case 'tutorialNext'");
        if (tool === 'check') {
            code = replace(code, "case 'retakeSetup':\n", "case 'retakeSetup':\n                if (!standalone && !previewMode) { toolOfferRetake(); return; }\n");
        }
        code = replace(code, 'const appReady = (async () => {',
            'const appReady = (async () => {\n    if (!previewMode && toolForwardLearnerLink(location.hash)) return;');
        code = replace(code, 'if (!hash || phoneSimulation || realPreview) return;',
            'if (!hash || phoneSimulation || realPreview || (!previewMode && toolForwardLearnerLink(hash))) return;');
        return replace(code, 'showStartup(previewMode);\n                await loadWorkspace();',
            'showStartup(previewMode);\n                await loadWorkspace();\n                try { await toolStart(); await toolReceivePacket(); } catch (error) { notice = error.message; noticeTone = \'bad\'; }');
    });
    await edit(dir, 'js/core/qr.js', code => replace(code, 'workspace.profile?.sound === false', 'profile().sound === false'));
    await edit(dir, 'js/core/qr.js', code => replace(code,
        'let r = await importSubmission(value, { quiet: true });',
        "let r = await importSubmission(value, { quiet: true, scan: true });\n            if (r?.kind === 'forwarded') return;"));
    await edit(dir, 'js/core/submissions.js', code => {
        code = replace(code, 'async function readSubmission(value, { quiet = false, acceptOther = false } = {})',
            'async function readSubmission(value, { quiet = false, acceptOther = false, scan = false, forwardedTask } = {})');
        code = replace(code, 'if (!hit) {', `if (forwardedTask && hit?.id !== forwardedTask) throw Error(uiText('Nederīgs uzdevuma kods.'));
    if (!hit) {`);
        return replace(code,
            'if (hit.id !== workspace.activeId) await activate(hit.id);\n    const o = hit.o;',
            `const o = hit.o;
    if (toolOfferPacket(o, hit.id, token, !forwardedTask && (scan || !quiet))) return {kind:'forwarded'};
    if (hit.id !== workspace.activeId) await activate(hit.id);`);
    });
    await edit(dir, 'js/app.js', code => replace(code,
        "profile()[t.id === 'profCheck' ? 'check' : 'sound'] = t.checked;",
        "const key = t.id === 'profCheck' ? 'check' : 'sound'; routeSuite.write('instructor-' + key, t.checked); profile()[key] = t.checked;"));
    await edit(dir, 'js/core/profile.js', code => replace(replace(code,
        "const profile = () => (workspace.profile ||= { name: '', check: true, sound: true });",
        `const profile = () => {
    const p = workspace.profile ||= { name: '', check: true, sound: true };
    const shared = routeSuite.read('master-profile');
    if (typeof shared === 'string') p.name = shared;
    for (const key of ['check','sound']) {
        const value = routeSuite.read('instructor-' + key);
        if (typeof value === 'boolean') p[key] = value;
    }
    return p;
};`),
        "p.mt = Date.now(); }", "p.mt = Date.now(); routeSuite.write('master-profile', p.name); }"));
    if (tool === 'cards') {
        await edit(dir, 'js/core/submissions.js', code => replace(code, 'async function publish(silent = false) {',
            'async function publish(silent = false) {\n    toolPrepareManagedPublication();'));
        await edit(dir, 'js/ui/review.js', code => replace(code,
            "return header(uiText('Pārkārtot darbu'), E(title), btn(uiText('Atpakaļ uz rezultātiem'), 'page', 'review'))",
            "return header(uiText('Pārkārtot darbu'), E(title), toolReviewReturn())"));
        await edit(dir, 'js/ui/transfer.js', code => replace(code,
            "return header(uiText('Saņemt darbus'), uiText('Skenē iesniegumu, incidentu un atļauju pieprasījumu QR'),",
            "return header(uiLanguage === 'en' ? 'Receive requests' : 'Saņemt pieprasījumus', uiLanguage === 'en' ? 'Scan an incident or permission request.' : 'Skenē incidenta vai labošanas atļaujas pieprasījuma QR.',"));
    }
    // How a stopped work ended is information in its log, not one more incident.
    await edit(dir, 'js/ui/review.js', code => replace(code, 'const isInfo = e => legacyKeyboardEvent(e) || /',
        'const isInfo = e => legacyKeyboardEvent(e) || /^Apturēts darbs iesniegts bez turpināšanas|^Stopped work submitted without continuing|'));
    await edit(dir, 'js/ui/transfer.js', code => {
        code = replace(code, 'Skenē iesniegumu, incidentu vai labošanas atļaujas pieprasījumu. Skenēšanas žurnālā vari atvērt saņemto ierakstu.',
            tool === 'cards'
                ? "${uiLanguage === 'en' ? 'Scan an incident or permission request QR.' : 'Skenē incidenta vai labošanas atļaujas pieprasījuma QR.'}"
                : "${uiLanguage === 'en' ? 'Scan a submission QR. Scan incident and permission requests in RouteCards.' : 'Skenē darba iesnieguma QR. Incidentus un atļauju pieprasījumus skenē RouteCards.'}");
        return tool === 'cards' ? replace(code,
            'Darbi tiek atšifrēti, novērtēti un saglabāti automātiski. Darbi no citiem šīs ierīces uzdevumiem tiek atpazīti paši.',
            "${uiLanguage === 'en' ? 'Use RouteCheck to receive submitted work.' : 'Darbu iesniegumus saņem ar RouteCheck.'}") : code;
    });
    await edit(dir, 'js/core/store.js', code => replace(code, 'if (restoredPending) saveWorkspace();',
        'if (Array.isArray(x.workspace.insDefault) && !workspace.insDefault?.length) workspace.insDefault = x.workspace.insDefault.filter(value => typeof value === \'string\').map(value => value.slice(0, 60));\n    if (x.workspace.profile?.name && !workspace.profile?.name) workspace.profile = { ...x.workspace.profile, name: String(x.workspace.profile.name).slice(0, 60) };\n    saveWorkspace();'));
    await edit(dir, 'js/core/store.js', code => replace(code, "if (typeof scheduleCardSyncStatus === 'function') scheduleCardSyncStatus();",
        "try { toolAfterSave(); } catch { lastSaved = ''; storageError = uiLanguage === 'en' ? 'Could not save the activity handoff.' : 'Neizdevās saglabāt aktivitātes datu nodošanu.'; }\n    if (typeof scheduleCardSyncStatus === 'function') scheduleCardSyncStatus();"));
}

await mkdir(target, { recursive: true });
if ((await readdir(target)).length) throw Error('Izvades mapei jābūt tukšai: ' + target);
await cp(new URL('apps/master/', root), target, { recursive: true });
// The licence card (docs/ACCOUNTS-LICENSING.md) is only in a test site that asks for it.
const licenceCode = licences ? '\n' + await readFile(new URL('apps/licence/card.js', root), 'utf8') : '';
await writeFile(join(target,'sync.js'),syncCode + licenceCode);
if (routeMap) {
    await edit(target, 'backup.js', code => mapCode + goCode + (goCode && goMaster) + (lab ? patch.backup(code, labRecords) : code));
}
await cp(new URL('apps/dev/', root), join(target, 'dev'), { recursive: true });
await edit(join(target, 'dev'), 'index.html', html => html.replace(/((?:src|href)="(?:\.\.\/assets\/logo\.svg|\.\.\/theme\.js|\.\.\/family\.js|dev\.js|dev\.css|\.\.\/css\/main\.css|\.\.\/css\/route-family\.css))"/g, '$1?v=' + version + '"'));
await edit(target, 'index.html', html => brandLinks(html)
    .replace('<title>RouteMaster</title>', '<meta name="routecheck-version" content="' + version + '"><title>RouteMaster</title>')
    .replace(/((?:src|href)="(?:theme\.js|family\.js|context\.js|intake\.js|backup\.js|sync\.js|entry\.js|master\.css|css\/main\.css|css\/route-family\.css))"/g, '$1?v=' + version + '"')
    .replace(/((?:src|href)="(?:entry\\.js|master\\.css)\\?v=[0-9.]+)"/g, '$1-ui1"'));
function excerpt(code,start,end) {
    const i = code.indexOf(start), j = code.indexOf(end,i);
    if (i < 0 || j <= i) throw Error('Decoder changed: ' + start);
    return code.slice(i,j);
}
const cryptoCode = await readFile(new URL('js/core/crypto.js', source),'utf8');
const scanner = await readFile(new URL('js/core/qr.js', source),'utf8');
await edit(target,'intake.js',code => replace(code,'/* ROUTE_DECODERS */',[
    excerpt(cryptoCode,'function unb64(', 'const canZip'),
    excerpt(cryptoCode,'async function unzip(', '// Objekts'),
    excerpt(cryptoCode,'const EC =', '// Ģenerē'),
    excerpt(cryptoCode,'async function aesFromShared(', '// Šifrē'),
    excerpt(cryptoCode,'async function decryptPacket(', 'function link('),
    excerpt(scanner,'const QR_SPLIT_AT', '// Izglītojamā ekrānā'),
    excerpt(scanner,'let jsQRLoading', 'async function decodeImageFile').replace('stopAlarm();','').replace("'js/vendor/jsQR.js'", "'routecheck/js/vendor/jsQR.js'")
].join('\n')));
if (lab) {
    await edit(target, 'intake.js', patch.intake);
    await edit(target, 'entry.js', patch.entry);
    await writeFile(join(target, 'lab-master.js'), await masterBundle(root, packetCode(cryptoCode, excerpt, replace)));
    await edit(target, 'index.html', html => html.replace(/<script src="intake\.js[^>]*><\/script>/, tag => '<script src="lab-master.js?v=' + version + '" defer></script>\n  ' + tag));
}
await addGuide(target, '<script src="context.js?v=' + version + '" defer></script>');
await edit(target, 'index.html', html => html.replace(/(<script src="guide[^"]+")>/g, '$1 defer>'));
await cp(new URL('apps/tools/context.js', root), join(target, 'context.js'));
await cp(new URL('assets/', source), join(target, 'assets'), { recursive: true });
await installBrand(target, 'RouteMaster');
await mkdir(join(target, 'css'));
await cp(new URL('css/main.css', source), join(target, 'css/main.css'));
await cp(new URL('apps/family/family.css', root), join(target, 'css/route-family.css'));
await writeFile(join(target, 'family.js'), familyCode);
await writeFile(join(target, 'theme.js'), 'const uiText = value => value;\n' +
    familyTheme(await readFile(new URL('js/core/theme.js', source), 'utf8'), 'routecheck:').replace("|| localStorage.getItem('routecheck:theme')", ''));
const masterManifest = JSON.parse(await readFile(new URL('manifest.webmanifest', source), 'utf8'));
await writeFile(join(target, 'manifest.webmanifest'), JSON.stringify({ ...masterManifest, icons: manifestIcons(), name: 'RouteMaster', short_name: 'RouteMaster', description: 'Route pārvaldības centrs' }, null, 2) + '\n');
await writeFile(join(target, '.nojekyll'), '');
await buildRole('routewrite', true);
await buildRole('test-instructor', false);
await buildRole('routecards', false, 'cards');
await buildRole('routecheck', false, 'check');
if (mapEngineCode) await buildMapPage();
if (mapEngineCode) await buildGoPages();
if (mapEngineCode && toolsDemo) { await buildRouteTools(); await buildLearning(); if (demoPack) await buildRouteDemo(); if (lab) await buildLab(); }

// The demonstration is a copy of everything above.
if (licences === 'enforce') await addDemo(target, new URL('apps/licence/demo/', root), version);

// RouteMap next to the other tools. apps/map/index.html is the source page with a synthetic preview; here it becomes the real page.
async function buildMapPage() {
    const dir = join(target, 'routemap');
    await mkdir(join(dir, 'assets'), { recursive: true });
    for (const name of await readdir(new URL('apps/map/', root))) if (!['preview.js', 'engine.js'].includes(name)) await cp(new URL('apps/map/' + name, root), join(dir, name), { recursive: true });
    await writeFile(join(dir, 'engine.js'), mapEngineCode);
    // The activity and group RouteMaster opened the page for (?activity=&group=), checked the same way as in the other tools.
    await cp(new URL('apps/tools/context.js', root), join(dir, 'context.js'));
    await installBrand(dir, 'RouteMap');
    // Only the shared footer: the rest of family.js acts on the pages of the other tools.
    await writeFile(join(dir, 'footer.js'), 'const routeMapFooter = { version: ' + JSON.stringify(version) + ',\n    ' + excerpt(familyCode, 'footer(name, en, browser', 'usesPanels()') + '};\n');
    await edit(dir, 'index.html', html => {
        html = replace(html, 'src="preview.js"', 'src="main.js"');
        html = replace(html, '<script src="handoff.js"></script>', '<script src="context.js"></script>\n  <script src="footer.js"></script>\n  <script src="handoff.js"></script>');
        html = replace(html, 'RouteMap priekšskatījums', 'RouteMap');
        html = html.replace(/\s*<p [^>]*id="preview-note"[^>]*>[^<]*<\/p>/, '').replaceAll('../family/brand-assets/routemap/logo.svg', 'assets/logo.svg').replaceAll('../../', '../');
        html = replace(html, 'class="brand" href="#"', 'class="brand" href="../"');
        return html.replace(/((?:src|href)="[^"?]+\.(?:js|css|svg))"/g, '$1?v=' + version + '"');
    });
    await addGuide(dir, '<script src="engine.js?v=' + version + '"></script>');
}

// A module page with the shared shell (apps/family/module-shell.js): its own files, the engine and the read-only access to Studio maps.
// With a `brand` it also gets its mark and can be installed as an app; the learning topics are a part of RouteDemo and RouteLab and have no mark.
async function buildModulePage(path, folder, extra = {}, brand = null) {
    const dir = join(target, path);
    await mkdir(dir, { recursive: true });
    for (const name of await readdir(new URL(folder, root))) await cp(new URL(folder + name, root), join(dir, name), { recursive: true });
    const shared = { 'module-shell.js': 'apps/family/module-shell.js', 'module-shell.css': 'apps/family/module-shell.css', ...extra };
    for (const [name, from] of Object.entries(shared)) await cp(new URL(from, root), join(dir, name));
    for (const name of ['handoff.js', 'participant.js', 'model.js', 'store.js', 'assets.js']) await cp(new URL('apps/map/' + name, root), join(dir, 'studio-' + name));
    await writeFile(join(dir, 'engine.js'), mapEngineCode);
    await writeFile(join(dir, 'footer.js'), 'const routeModuleFooter = { version: ' + JSON.stringify(version) + ',\n    ' + excerpt(familyCode, 'footer(name, en, browser', 'usesPanels()') + '};\n');
    const studio = ['handoff', 'participant', 'model', 'store', 'assets'].map(name => '<script src="studio-' + name + '.js"></script>').join('\n  ');
    await edit(dir, 'index.html', html => replace(html, '<script src="module-shell.js"></script>', '<script src="footer.js"></script>\n  <script src="module-shell.js"></script>\n  ' + studio)
        .replace(/((?:src|href)="[^"?:]+\.(?:js|css|svg))"/g, '$1?v=' + version + '"'));
    if (brand) {
        await mkdir(join(dir, 'assets'), { recursive: true });
        await installBrand(dir, brand.name);
        await writeFile(join(dir, 'manifest.webmanifest'), JSON.stringify({ ...masterManifest, icons: manifestIcons(), name: brand.name, short_name: brand.name, description: brand.description, background_color: '#14222B', theme_color: '#14222B' }, null, 2) + '\n');
        await edit(dir, 'index.html', html => brandLinks(replace(html, '<link rel="icon" href="data:,">', '<link rel="icon" href="assets/logo.svg" type="image/svg+xml">\n  <link rel="apple-touch-icon" href="assets/icon-180.png">\n' +
            '  <link rel="manifest" href="manifest.webmanifest">\n  <meta name="mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-title" content="' + brand.name + '">')
            .replace('<a class="brand" href="./">', '<a class="brand" href="./"><img src="assets/logo.svg?v=' + version + '" alt="" width="34" height="34">')));
    }
    if (path !== 'routelab') await addGuide(dir, '<script src="engine.js?v=' + version + '"></script>'); // the guide is for leaders; the participant page has its own help
    return dir;
}
async function buildRouteTools() {
    await addOffline(await buildModulePage('routetools', 'apps/route-tools/', { 'terrain.js': 'apps/learning-content/terrain.js' }, { name: 'RouteTools', description: 'Topogrāfijas instrumenti un kalkulatori.' }), 'routetools');
}
// The learning topics are one library for RouteDemo and RouteLab (docs/LEARNING-MATERIALS.md), so they are a page of their own.
async function buildLearning() {
    await addOffline(await buildModulePage('learning', 'apps/learning-content/', { 'calc.js': 'apps/route-tools/calc.js' }), 'learning');
}
// The participant page and the leader page are two folders: the participant never gets the leader's code.
async function buildLab() {
    const packets = packetCode(cryptoCode, excerpt, replace), qr = qrCode(scanner, excerpt);
    for (const [path, folder, extra, description] of [['routelab', 'apps/lab/', labFiles, 'Topogrāfijas teorija, treniņš un pašpārbaude.'], ['routelab-lead', 'apps/lab-lead/', { ...labFiles, ...leadFiles }, 'RouteLab uzdevumi, piekļuve un rezultāti vadītājam.']]) {
        const dir = await buildModulePage(path, folder, extra, { name: 'RouteLab', description });
        await writeFile(join(dir, 'qr.js'), qr);
        await writeFile(join(dir, 'server.js'), labServer(familyCode, shortcodeUrl, testSite, excerpt));
        await edit(dir, 'packets.js', code => replace(code, '/* ROUTE_PACKETS */', packets));
        if (path === 'routelab-lead') await rm(join(dir, 'records.js'));
        await addOffline(dir, path);
    }
}
async function buildRouteDemo() {
    const tools = name => [name, 'apps/route-tools/' + name];
    const dir = await buildModulePage('routedemo', 'apps/demo/', { 'terrain.js': 'apps/learning-content/terrain.js', ...Object.fromEntries(['surfaces.js', 'calc.js', 'calculators.js', 'tools.css'].map(tools)) }, { name: 'RouteDemo', description: 'Tāfele un projektors topogrāfijas stundai.' });
    for (const name of demoPack) { await mkdir(dirname(join(dir, 'board', name)), { recursive: true }); await cp(join(process.env.ROUTE_DEMO_PACK, name), join(dir, 'board', name)); }
    await addOffline(dir, 'routedemo');
}
// Everything the page itself needs, so that it opens without internet after the first visit.
async function addOffline(dir, name) {
    const shared = ['../css/main.css', '../theme.js', '../assets/cadet-lv.png', ...(await readdir(join(target, 'assets/fonts'))).filter(file => file.endsWith('.woff2')).map(file => '../assets/fonts/' + file)];
    const own = (await readdir(dir, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile()).map(entry => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
    const html = await readFile(join(dir, 'index.html'), 'utf8'), icons = own.includes('manifest.webmanifest') ? manifestIcons().map(icon => icon.src) : [],
        address = file => html.includes('"' + file + '?v=' + version + '"') || icons.includes(file + '?v=' + version) ? file + '?v=' + version : file;
    await writeFile(join(dir, 'sw.js'), 'const NAME = ' + JSON.stringify(name) + ', VERSION = ' + JSON.stringify(version) + ', FILES = ' + JSON.stringify([...shared, ...own].map(address)) + ';\n' + await readFile(new URL('apps/family/module-sw.js', root), 'utf8'));
}

// RouteWrite: the task map and the map panel, just before app.js. app.js starts the page and has to stay last: scripts after it
// would delay DOMContentLoaded, and on a slow connection the page would be drawn before family.js has adapted it. The engine has no script tag; the panel loads it only for a task with a map.
// RouteCards gets the same panel for the simulated participant. It has the participant map and the list of instruments already, and takes the engine from RouteWrite.
async function addTaskMap(dir, simulated = false) {
    const scripts = [['apps/map/participant.js', 'js/core/map-participant.js'], ['apps/tools/task-map.js', 'js/core/task-map.js'], ['apps/write-map/panel.js', 'js/ui/write-map.js']]
        .filter(([from]) => existsSync(new URL(from, root)) && !(simulated && from === 'apps/map/participant.js'));
    for (const [from, to] of scripts) await cp(new URL(from, root), join(dir, to));
    if (!simulated) await writeFile(join(dir, 'js/vendor/map-engine.js'), mapEngineCode);
    if (!simulated) await edit(dir, 'js/ui/write-map.js', code => instrumentsScript(mapEngineCode) + code);
    // Available offline like the QR reader.
    if (!simulated) await edit(dir, 'sw.js', code => replace(code, "new URL('js/vendor/jsQR.js', root).href]", "new URL('js/vendor/jsQR.js', root).href, new URL('js/vendor/map-engine.js', root).href]"));
    const app = '<script src="js/app.js?v=' + version + '"></script>', style = existsSync(new URL('apps/write-map/panel.css', root));
    if (style) await cp(new URL('apps/write-map/panel.css', root), join(dir, 'css/write-map.css'));
    await edit(dir, 'index.html', html => {
        html = replace(html, app, scripts.map(([, to]) => '<script src="' + to + '?v=' + version + '"></script>\n').join('') + app);
        return style ? replace(html, '</head>', '<link rel="stylesheet" href="css/write-map.css?v=' + version + '"></head>') : html;
    });
}

// RouteGo: the leader's page and, separately, the page of the participant and the placer (run/). The second one gets only the
// participant map code and works without internet: its service worker holds exactly the files listed here.
async function buildGoPages() {
    const dir = join(target, 'routego'), run = join(dir, 'run'), at = '?v=' + version, engineAt = '?v=' + createHash('sha256').update(mapEngineCode).digest('hex').slice(0, 12);
    await mkdir(join(dir, 'assets'), { recursive: true }); await mkdir(run);
    for (const name of ['index.html', 'go.css', 'ui.js', 'model.js', 'store.js', 'analysis.js', 'map-link.js', 'leader.js', 'run/index.html', 'run/session.js', 'run/run.js', 'run/sw.js']) await cp(new URL('apps/go/' + name, root), join(dir, name));
    // The leader sets practical tasks and checks the answers; RouteGo participants get none of this.
    for (const [from, to] of [['apps/action-demo/tasks.js', 'action-tasks.js'], ['apps/action-demo/answers.js', 'action-answers.js']]) await cp(new URL(from, root), join(dir, to));
    await cp(new URL('apps/tools/context.js', root), join(dir, 'context.js'));
    await cp(new URL('js/vendor/qrcode.js', source), join(dir, 'qrcode.js'));
    await cp(new URL('js/vendor/jsQR.js', source), join(dir, 'jsQR.js'));
    await cp(new URL('js/vendor/jsQR.LICENSE', source), join(dir, 'jsQR.LICENSE'));
    await cp(new URL('apps/map/participant.js', root), join(dir, 'map-participant.js'));
    await cp(new URL('apps/tools/task-map.js', root), join(dir, 'task-map.js'));
    await writeFile(join(dir, 'map.js'), mapCode);
    await installBrand(dir, 'RouteGo');
    const footer = excerpt(familyCode, 'footer(name, en, browser', 'usesPanels()');
    // The RouteGo test address (ROUTE_GO_DEMO) is RouteGo alone: its participant page then runs every course itself.
    const alone = process.env.ROUTE_GO_DEMO === '1', toPlay = path => alone ? {} : { play: path };
    // `at` is where the page is: RouteGo's leader and participant pages, and RoutePlay beside them.
    const kit = (learner, place = { jsQR: '../jsQR.js', engine: '../../routemap/engine.js', links: toPlay('../../routeplay/') }) => [
        // theme.js already gives uiText.
        'const routeDev = { on: () => false, log() { } };', 'function stopAlarm() { }',
        testSite ? 'const ROUTE_TEST_SITE = true;' : '', 'const ROUTE_SHORTCODE_URL = ' + JSON.stringify(shortcodeUrl) + ';',
        excerpt(cryptoCode, 'function b64(', '// Objekts'), excerpt(cryptoCode, 'function decodeObj(', '// Ģenerē'), excerpt(cryptoCode, 'async function aesFromShared(', '// Šifrē'),
        // The same packet as a RouteWrite submission; only the key and the address come from the course.
        replace(replace(replace(excerpt(cryptoCode, 'async function encryptPacket(', '// Mēģina'), 'encryptPacket(data)', 'encryptPacket(data, t)'), 'const t = task();', ''), "return link('submit', b64(out));", 'return b64(out);'),
        excerpt(scanner, 'function drawQR(', 'function qrCanvas()'), excerpt(scanner, 'const QR_SPLIT_AT', '// Izglītojamā ekrānā'),
        replace(excerpt(scanner, 'let jsQRLoading', 'async function decodeImageFile'), "'js/vendor/jsQR.js'", "'" + place.jsQR + at + "'"),
        excerpt(familyCode, 'const routeShortcode =', '/* V5.9.0: a new tool notice'), learner ? '' : excerpt(familyCode, 'const routeInbox =', '// V9: bind a personal code'),
        'const routeGoKit = { version: ' + JSON.stringify(version) + ', engine: ' + JSON.stringify(place.engine + engineAt) + Object.entries(place.links).map(([k, v]) => ', ' + k + ': new URL(' + JSON.stringify(v) + ', location.href).href').join('') + ', b64, packObj, unpackObj, encryptPacket, takeSplitPart, startScanner,\n    ' + (learner ? replace(footer, 'Dati paliek tavā ierīcē', 'Dati paliek Jūsu ierīcē') : footer) + '};', ''
    ].join('\n');
    await writeFile(join(dir, 'kit.js'), kit(false, { jsQR: '../jsQR.js', engine: '../../routemap/engine.js', links: toPlay('../routeplay/') })); await writeFile(join(run, 'kit.js'), kit(true));
    const stamp = html => html.replace(/((?:src|href)="[^"?#]+\.(?:js|css|svg|png))"/g, '$1' + at + '"');
    await edit(dir, 'index.html', html => replace(stamp(replace(html, '<script src="leader.js">', '<script src="action-tasks.js"></script>\n  <script src="action-answers.js"></script>\n  <script src="leader.js">')), 'href="#"', 'href="../"'));
    await edit(run, 'index.html', stamp);
    const css = await readFile(join(target, 'css/main.css'), 'utf8');
    // Everything the participant page needs without internet; the paths are as the page itself writes them.
    async function offline(page, up, more, engine, names = code => code) {
        const html = await readFile(join(page, 'index.html'), 'utf8'), fonts = [...css.matchAll(/url\(\.\.\/(assets\/fonts\/[^)]+)\)/g)].map(m => up + m[1]);
        const files = [...new Set([...[...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]), ...more, ...fonts])];
        await edit(page, 'sw.js', code => names(replace(replace(replace(code, '/* ROUTE_VERSION */', version), '/* ROUTE_FILES */', files.map(f => JSON.stringify(f)).join(', ')), '/* ROUTE_ENGINE */', engine + engineAt)));
    }
    // Ready-made courses and the simulated GPS (docs/ROUTEGO-STATUS.md, 11) are only in a build that asks for them; an ordinary build has neither.
    // The script goes into the page itself, so that its service worker keeps it for work without internet.
    if (process.env.ROUTE_GO_DEMO === '1') {
        const sim = await readFile(new URL('test-env/routego/sim.js', root), 'utf8'), demo = join(dir, 'paraugi');
        await edit(run, 'index.html', html => replace(html, '<script src="kit.js', '<script>' + sim + '</script>\n  <script src="kit.js'));
        await cp(new URL('test-env/routego/paraugi/', root), demo, { recursive: true });
        await edit(demo, 'index.html', html => replace(stamp(html), '<html lang="lv">', '<html lang="lv" data-build="' + version + (process.env.ROUTE_BUILD_COMMIT ? ' (' + process.env.ROUTE_BUILD_COMMIT + ')' : '') + '">'));
    }
    await offline(run, '../../', ['../jsQR.js' + at], '../../routemap/engine.js');

    const guide = () => addGuide(dir, '<script src="../routemap/engine.js' + at + '"></script>');
    if (alone) return guide();
    // RoutePlay: a separate participant page with its own address, manifest and service worker (docs/ROUTEPLAY-STATUS.md). The course logic is RouteGo's own files.
    const play = join(target, 'routeplay'), here = { jsQR: '../routego/jsQR.js', engine: '../routemap/engine.js', links: { home: '../' } };
    await mkdir(join(play, 'assets'), { recursive: true });
    for (const name of ['index.html', 'play.css', 'play.js', 'action.js', 'compass.js', 'tools-base.js', 'calculators.js']) await cp(new URL('apps/play/' + name, root), join(play, name));
    for (const [from, to] of [['calc.js', 'calc.js'], ['calculators.js', 'route-calculators.js']]) await cp(new URL('apps/route-tools/' + from, root), join(play, to));
    await cp(new URL('apps/action-demo/tasks.js', root), join(play, 'action-tasks.js'));
    await cp(new URL('apps/go/run/sw.js', root), join(play, 'sw.js'));
    await installBrand(play, 'RoutePlay', new URL('apps/play/brand/', root));
    await writeFile(join(play, 'kit.js'), kit(true, here));
    await writeFile(join(play, 'manifest.webmanifest'), JSON.stringify({ ...JSON.parse(await readFile(new URL('apps/play/manifest.webmanifest', root), 'utf8')), icons: manifestIcons() }, null, 2) + '\n');
    await edit(play, 'index.html', html => stamp(html).replace('manifest.webmanifest"', 'manifest.webmanifest' + at + '"'));
    // Ready-made courses and the simulated GPS are only in a build that asks for them (docs/ROUTEPLAY-STATUS.md); an ordinary build has neither.
    if (process.env.ROUTE_PLAY_DEMO === '1') {
        const sim = await readFile(new URL('test-env/routego/sim.js', root), 'utf8'), demo = join(play, 'demo');
        await edit(play, 'index.html', html => replace(html, '<script src="kit.js', '<script>' + sim + '</script>\n  <script src="kit.js'));
        await cp(new URL('test-env/routeplay/demo/', root), demo, { recursive: true });
        await edit(demo, 'index.html', stamp);
    }
    await offline(play, '../', ['../routego/jsQR.js' + at, 'assets/icon-192.png' + at, 'assets/icon-512.png' + at], '../routemap/engine.js',
        code => replace(replace(replace(code, "'route-go-run:'", "'route-play-run:'"), "'route-go-engine:'", "'route-play-engine:'"), '/^route-go-(run|engine):/', '/^route-play-(run|engine):/'));
    await guide();
}

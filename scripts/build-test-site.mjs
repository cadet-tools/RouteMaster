import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = new URL('../', import.meta.url);
const source = new URL('baseline/routecheck/', root);
const target = resolve(process.argv[2] || 'dist');
const version = '0.2.0';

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
async function buildRole(path, learner) {
    const dir = join(target, path);
    const brand = learner ? 'RouteWrite' : 'RouteMaster';
    const namespace = 'routemaster:' + path + ':v1:';
    await mkdir(dir, { recursive: false });
    for (const entry of ['assets', 'css', 'js', 'index.html', 'sw.js', 'manifest.webmanifest', 'privatums.html', 'privacy-en.html']) {
        await cp(new URL(entry, source), join(dir, entry), { recursive: true });
    }
    await scopeScripts(join(dir, 'js'), namespace);
    // Keep Google Drive disabled in both test entry points.
    await writeFile(join(dir, 'js/core/cloud-config.js'), 'window.ROUTECHECK_CONFIG = { googleClientId: "" };\n');
    await edit(dir, 'sw.js', code => code
        .replace('routecheck-shell-v1:', namespace + 'shell:')
        .replaceAll("'routecheck:", "'" + namespace));
    await edit(dir, 'index.html', html => html
        .replace(/<title>[^<]+<\/title>/, '<title>' + brand + '</title>')
        .replace('name="routecheck-version" content="6.26.5"', 'name="routecheck-version" content="' + version + '"')
        .replace(/\?v=[0-9.]+/g, '?v=' + version)
        .replace(/(name="(?:apple-mobile-web-app-title|application-name)" content=")RouteCheck/g, '$1' + brand));
    await edit(dir, 'js/core/state.js', code => replace(code,
        "const VERSION = '6.26.5';", "const VERSION = '" + version + "';"));
    await edit(dir, 'manifest.webmanifest', contents => {
        const manifest = JSON.parse(contents);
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
        // Task and feedback QR open the sibling learner entry point on the published site.
        await edit(dir, 'js/core/crypto.js', code => replace(code,
            "function link(kind, token) { return base ? base + '#' + kind + '=' + token : kind + '=' + token; }",
            `function link(kind, token) {
    const destination = base && ['task', 'result', 'unlock'].includes(kind)
        ? new URL('../routewrite/', base).href : base;
    return destination ? destination + '#' + kind + '=' + token : kind + '=' + token;
}`));
    }
}

await mkdir(target, { recursive: true });
if ((await readdir(target)).length) throw Error('Izvades mapei jābūt tukšai: ' + target);
await cp(new URL('apps/master/', root), target, { recursive: true });
await writeFile(join(target, '.nojekyll'), '');
await buildRole('routewrite', true);
await buildRole('test-instructor', false);

// Build only RouteWrite's scoped local persistence; the frozen RouteCheck baseline is untouched.
export const scopedFiles = ['js/app.js','js/core/security.js','js/core/crypto.js','js/core/student-retention.js','js/core/receipt-return.js','js/core/feedback.js','js/core/submissions.js','js/core/field-limits.js','js/ui/startup.js'];
function replaceOne(code, from, to) {
    if (code.split(from).length !== 2) throw Error('RouteWrite scope anchor changed: ' + from);
    return code.replace(from, () => to);
}
export function scopeRouteWrite(path, code) {
    if (path === 'js/ui/tutorial.js') return replaceOne(code,
        '<p class="mt-s">Parādi iesnieguma QR 10 minūšu laikā. Kopsavilkumu vari skatīt 10 minūtes pēc tā saņemšanas.</p>',
        `\${t.rm === 1 ? '<p class="mt-s">' + (uiLanguage === 'en' ?
            (t.am === 'codes' ? 'Your points, percentage and level appear after submission.' : 'Your points, percentage and level are available after the group ends. Until then you see the remaining time.') + ' ' + (t.am === 'codes' && t.af === 'now' ? 'The detailed summary is available immediately.' : t.af === 'approve' ? 'The instructor unlocks the detailed summary.' : 'The detailed summary is available after the group ends.') :
            (t.am === 'codes' ? 'Punkti, procenti un līmenis būs redzami pēc iesniegšanas.' : 'Punkti, procenti un līmenis būs pieejami pēc grupas beigām. Līdz tam būs redzams atlikušais laiks.') + ' ' + (t.am === 'codes' && t.af === 'now' ? 'Detalizētais kopsavilkums būs pieejams uzreiz.' : t.af === 'approve' ? 'Detalizēto kopsavilkumu atvērs vadītājs.' : 'Detalizētais kopsavilkums būs pieejams pēc grupas beigām.')) + '</p>' : uiText\`<p class="mt-s">Parādi iesnieguma QR 10 minūšu laikā. Kopsavilkumu vari skatīt 10 minūtes pēc tā saņemšanas.</p>\`}`);
    if (!scopedFiles.includes(path)) return code;
    code = code.replace(/\blocalStorage\b/g, 'routeStudentStorage');
    if (path === 'js/core/security.js') {
        code = code.replace(/\be\.key(?= === lockKey\(\)| !== draftKey\(\))/g, 'routeStudentStorage.eventKey(e.key)');
        code = replaceOne(code, "taskHash = '#task=' + encodeObj(publicTask);", "taskHash = '#task=' + encodeObj(publicTask);\n    routeStudentStorage.remember(taskHash, routeStudentStorage.scope());");
    }
    if (path === 'js/core/receipt-return.js') code = replaceOne(code, "taskHash = draft.th; publicTask = t;", "taskHash = draft.th; routeStudentStorage.remember(taskHash, routeStudentStorage.scope()); publicTask = t;");
    if (path === 'js/app.js') {
        code = code.replace(/\be\.key\?\.startsWith\(COMPLETION_PREFIX\)/g, 'routeStudentStorage.eventKey(e.key)?.startsWith(COMPLETION_PREFIX)');
        code = replaceOne(code, "function replaceRoute(hash) {", "function replaceRoute(hash) {\n    if (hash.startsWith('#receipt=')) routeStudentStorage.remember(hash, routeStudentStorage.scope());");
        code = replaceOne(code, "    t ??= await readTaskLink(hash);", `    t ??= await readTaskLink(hash);
    const nextScope = await routeStudentStorage.forTask(hash);
    if (routeStudentStorage.scope() !== nextScope) {
        if (lockedUntil > Date.now() && standalone && page === 'student') {
            replaceRoute(taskHash);
            notice = uiText('Vispirms lūdz nodarbību vadītājam atbloķēt iesākto darbu.');
            return;
        }
        clearStudentWorkMemory();
        completionView = null;
        routeStudentStorage.use(nextScope);
    }
    routeStudentStorage.remember(hash, nextScope);`);
        code = replaceOne(code, "    if (hash.startsWith('#task=')) await openStudentTask(hash);", `    if (/^#(?:receipt|result|unlock)=/.test(hash)) {
        const nextScope = await routeStudentStorage.forRoute(hash);
        if (routeStudentStorage.scope() !== nextScope && !(lockedUntil > Date.now() && standalone && page === 'student')) {
            clearStudentWorkMemory(); completionView = null; routeStudentStorage.use(nextScope);
        }
    }
    if (hash.startsWith('#task=')) await openStudentTask(hash);`);
        code = replaceOne(code, "        if (!previewMode && !presentWin && !feedbackPresent) {\n            migrateStudentCompletions();", `        routeStudentStorage.use(await routeStudentStorage.forRoute(location.hash));
        if (!previewMode && !presentWin && !feedbackPresent) {
            migrateStudentCompletions();`);
        code = replaceOne(code, "        if (location.hash) await openQRRoute(location.hash);\n        else if (!await restoreStudentRoute({ includeSavedWork: true })) openStudentStart();", `        // A short link is an explicit new navigation: never replace it with a previous receipt while resolving it.
        const resolvingShort = /^(?:#c=|$)/i.test(location.hash) && (/^#c=/i.test(location.hash) || new URLSearchParams(location.search).has('c'));
        if (resolvingShort) page = 'studentStart';
        else if (location.hash) await openQRRoute(location.hash);
        else if (!await restoreStudentRoute({ includeSavedWork: true })) openStudentStart();`);
    }
    if (path === 'js/app.js') {
        code = replaceOne(code, "        const hash = assignmentEntryHash(raw);", `        const hash = assignmentEntryHash(raw);
        let personal = '';
        try { const u = new URL(raw, location.href); if (u.origin === location.origin && u.pathname === location.pathname) personal = routePersonalCode.from(u.search); } catch { }
        routePersonalCode.remember(hash, personal);
        routeStudentStorage.remember(hash, '');
        history.replaceState(null, '', location.pathname + (personal ? '?k=' + encodeURIComponent(personal) : '') + location.hash);`);
        code = replaceOne(code, "                hash = '#task=' + extract(value, 'task');", `                hash = '#task=' + extract(value, 'task');
                let personal = '';
                try { const u = new URL(value, location.href); if (u.origin === location.origin && u.pathname === location.pathname) personal = routePersonalCode.from(u.search); } catch { }
                routePersonalCode.remember(hash, personal); routeStudentStorage.remember(hash, '');
                history.replaceState(null, '', location.pathname + (personal ? '?k=' + encodeURIComponent(personal) : '') + location.hash);`);
    }
    return code;
}


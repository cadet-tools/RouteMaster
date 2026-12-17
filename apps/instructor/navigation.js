const routeMasterAreas = [
    { name: 'RouteMaster', home: 'home', views: ['home', 'tasks', 'data', 'move', 'workspace', 'prefs', 'help', 'about'] },
    { name: 'RouteCards', home: 'editor', views: ['editor', 'settings', 'qr', 'student', 'incidents', 'permissions', 'retake'] },
    { name: 'RouteCheck', home: 'transfer', views: ['transfer', 'review'] }
];

function routeMasterNavigation(groups) {
    const entries = new Map(groups.flatMap(([, items]) => items).map(item => [item[0], item]));
    return routeMasterAreas.map(area => [area.name, area.views.filter(view => entries.has(view)).map(view => entries.get(view))]);
}

function routeMasterAreaBar() {
    if (standalone || previewMode || presentWin || presentMode || page === 'feedbackPresent') return '';
    const current = routeMasterAreas.find(area => area.views.includes(page));
    const label = uiLanguage === 'en' ? 'RouteMaster work areas' : 'RouteMaster darba sadaļas';
    const tabs = routeMasterAreas.map(area =>
        `<button type="button" class="${current === area ? 'primary' : ''}" data-a="page" data-v="${area.home}" ${current === area ? 'aria-current="true"' : ''}>${area.name}</button>`
    ).join('');
    return `<nav class="route-areas" aria-label="${label}">${tabs}<a class="button" href="../routewrite/" target="_blank" rel="noopener">RouteWrite ↗</a></nav>`;
}

function routeMasterBackupIntro() {
    const note = uiLanguage === 'en'
        ? 'To bring over your existing cards and results, choose a RouteCheck backup JSON file. Your RouteMaster workspace will merge the records.'
        : 'Lai pārnestu savas kartītes un rezultātus, ielādē RouteCheck rezerves kopijas JSON failu. Ierakstus apvienos ar RouteMaster darba vidi.';
    return `<p class="notice">${note}</p>`;
}

function routeMasterRestorePreferences(source) {
    if (Array.isArray(source.insDefault)) {
        const names = source.insDefault.filter(value => typeof value === 'string').map(value => value.trim().slice(0, 60)).filter(Boolean);
        workspace.insDefault = [...new Set([...(workspace.insDefault || []), ...names])];
    }
    const profile = source.profile;
    if (profile && typeof profile.name === 'string' && profile.name.trim() && !workspace.profile?.name) {
        workspace.profile = {
            name: profile.name.trim().slice(0, 60),
            check: profile.check !== false,
            sound: profile.sound !== false,
            mt: Number.isSafeInteger(profile.mt) ? profile.mt : 0
        };
    }
}

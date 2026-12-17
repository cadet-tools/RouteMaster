// Izvēle pieder cilnei. Jaunā sesijā to piemēro automātiski tikai ar lietotāja piekrišanu.
const WORKSPACE_SELECTION_KEY = 'routemaster:test-instructor:v1:workspace-selection';
const RECENT_GOOGLE_WORKSPACE_KEY = 'routemaster:test-instructor:v1:recent-google-workspace';
const LOCAL_WS_KEY = 'routemaster:test-instructor:v1:v4:workspace';
function googleWorkspaceAccount(value) {
    if (typeof value?.sub !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value.sub) || typeof value.email !== 'string' || !value.email.trim()) return null;
    return { sub: value.sub, email: value.email.trim().slice(0, 254) };
}
function readWorkspaceSelection(storage) {
    try {
        const value = JSON.parse(storage.getItem(WORKSPACE_SELECTION_KEY) || 'null');
        if (typeof value?.chosen !== 'boolean') return null;
        const account = googleWorkspaceAccount(value.account);
        return value.account && !account ? null : { chosen: value.chosen, account, remember: value.remember === true };
    } catch { return null; }
}
function loadWorkspaceSelection() {
    let selection;
    try { selection = readWorkspaceSelection(sessionStorage); } catch { }
    if (!selection) {
        const saved = readWorkspaceSelection(localStorage);
        if (saved?.chosen && saved.remember) selection = saved;
    }
    selection ||= { chosen: false, account: null, remember: false };
    try { sessionStorage.setItem(WORKSPACE_SELECTION_KEY, JSON.stringify(selection)); } catch { }
    return selection;
}
const workspaceSelection = loadWorkspaceSelection();
const workspaceAccount = workspaceSelection.account;
function workspaceStorageKey(key, account = workspaceAccount) {
    return account ? key + ':google:' + account.sub : key;
}
function recentGoogleWorkspace() {
    try {
        const account = googleWorkspaceAccount(JSON.parse(localStorage.getItem(RECENT_GOOGLE_WORKSPACE_KEY) || 'null'))
            || readWorkspaceSelection(localStorage)?.account;
        return account && localStorage.getItem(workspaceStorageKey(LOCAL_WS_KEY, account)) ? account : null;
    } catch { return null; }
}
function chooseWorkspace(account, remember = false) {
    const selection = { chosen: true, account, remember };
    const value = JSON.stringify(selection);
    // Pēc pārlādes jāielasa tieši šīs cilnes izvēle.
    if (account || workspaceAccount) sessionStorage.setItem(WORKSPACE_SELECTION_KEY, value);
    else {
        Object.assign(workspaceSelection, selection);
        try { sessionStorage.setItem(WORKSPACE_SELECTION_KEY, value); } catch { }
    }
    try {
        const recent = account || recentGoogleWorkspace();
        if (recent) localStorage.setItem(RECENT_GOOGLE_WORKSPACE_KEY, JSON.stringify(recent));
        if (remember) localStorage.setItem(WORKSPACE_SELECTION_KEY, value);
        else localStorage.removeItem(WORKSPACE_SELECTION_KEY);
    } catch { }
}
function workspaceEntryUrl(login) {
    const url = new URL(location.href);
    if (login) url.searchParams.set('login', '1');
    else url.searchParams.delete('login');
    url.hash = '';
    return url.href;
}
function exitWorkspace() {
    sessionStorage.setItem(WORKSPACE_SELECTION_KEY, JSON.stringify({ chosen: false, account: null, remember: false }));
    location.replace(workspaceEntryUrl(true));
}

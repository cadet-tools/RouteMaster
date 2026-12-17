// Lejupielādē izmaiņas fonā un gaida drošu brīdi nodarbību vadītāja pārskatā.
let readyUpdate = '', lastUpdateActivity = Date.now(), updateActions = 0;
const noteUpdateActivity = () => { lastUpdateActivity = Date.now(); };
function trackUpdateAction(handler) {
    return async event => {
        updateActions++;
        try { await handler(event); }
        finally { updateActions--; noteUpdateActivity(); }
    };
}

function applyReadyUpdate() {
    if (!readyUpdate || connectionUnavailable() || standalone || previewMode || presentWin || presentMode ||
        page !== 'home' || location.hash || updateActions || scanOv || calc.open ||
        confirmAction || openSelectMenu ||
        Date.now() - lastUpdateActivity < 15000 || ['before', 'running'].includes(phaseOf(publicTask))) return;
    try {
        const key = 'routemaster:test-instructor:v1:auto-update';
        // Cita cilne var būt saglabājusi jaunākus datus. Šajā gadījumā atstājam saglabāšanu lietotāja darbplūsmai.
        if (sessionStorage.getItem(key) === readyUpdate || storageError || !workspace.activeId ||
            localStorage.getItem(WS_KEY) !== lastSaved) return;
        saveWorkspace();
        if (storageError || localStorage.getItem(WS_KEY) !== lastSaved) return;
        sessionStorage.setItem(key, readyUpdate);
        location.reload();
    } catch { }
}

function startBackgroundUpdates() {
    const workers = navigator.serviceWorker;
    if (!workers || previewMode) return;
    const check = () => {
        if (!connectionUnavailable()) workers.controller?.postMessage({ type: 'routemaster:test-instructor:v1:check-update', version: readyUpdate || VERSION });
    };
    workers.addEventListener('message', event => {
        const data = event.data;
        if (event.source === workers.controller && data?.type === 'routemaster:test-instructor:v1:update-ready' &&
            /^\d+\.\d+\.\d+$/.test(data.version) && data.version.localeCompare(readyUpdate || VERSION, 'en', { numeric: true }) > 0) {
            readyUpdate = data.version;
            applyReadyUpdate();
        }
    });
    for (const event of ['pointerdown', 'keydown', 'input']) document.addEventListener(event, noteUpdateActivity, true);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('online', check);
    workers.addEventListener('controllerchange', check);
    setInterval(check, 60000);
    setInterval(applyReadyUpdate, 1000);
    check();
}

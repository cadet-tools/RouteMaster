// The demonstration (docs/ACCOUNTS-LICENSING.md, section 5): the same pages in their own address `…/demo/`, with a ready made-up sample.
// This file runs before any other script of the page and gives it a storage of its own, so the demonstration can neither read nor change
// the leader's work, and nothing leaves the device: no server, no Drive, no file. The modules themselves are not changed.
(() => {
    const PREFIX = 'route-demo:', ACTIVE = 'route-demo-active', HOURS = 24, home = new URL('./', document.currentScript.src), real = window.localStorage, realSession = window.sessionStorage;
    const started = Number(real.getItem(ACTIVE)), starting = location.pathname === new URL('start.html', home).pathname;
    const wipeStorage = store => { for (const k of Object.keys(store)) if (k.startsWith(PREFIX)) store.removeItem(k); };
    const factory = IDBFactory.prototype, openBase = factory.open, deleteBase = factory.deleteDatabase, listBases = factory.databases;
    const wipe = async () => {
        real.removeItem(ACTIVE); wipeStorage(real); wipeStorage(realSession);
        const names = listBases ? (await listBases.call(indexedDB)).map(d => d.name).filter(n => n.startsWith(PREFIX)) : ['route-suite-map', 'route-suite-lab'].map(n => PREFIX + n);
        await Promise.all(names.map(n => new Promise(done => { const r = deleteBase.call(indexedDB, n); r.onsuccess = r.onerror = r.onblocked = done; })));
    };
    window.ROUTE_DEMO = { home: home.href, wipe, begin: () => { real.setItem(ACTIVE, String(Date.now())); } };
    // Without a start, or a day after it, every page of the demonstration leads to its first page.
    if (!starting && !(started && Date.now() - started < HOURS * 36e5)) { location.replace(new URL('start.html', home)); document.write('<plaintext hidden>'); return; }

    const own = store => new Proxy({}, {
        get(_, name) {
            const at = k => PREFIX + k, keys = () => Object.keys(store).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length));
            if (name === 'getItem') return k => store.getItem(at(k)); if (name === 'setItem') return (k, v) => store.setItem(at(k), v); if (name === 'removeItem') return k => store.removeItem(at(k));
            if (name === 'key') return i => keys()[i] ?? null; if (name === 'length') return keys().length; if (name === 'clear') return () => wipeStorage(store); if (typeof name === 'symbol') return undefined;
            return store.getItem(at(name)) ?? undefined;
        },
        set(_, name, value) { store.setItem(PREFIX + name, value); return true; },
        deleteProperty(_, name) { store.removeItem(PREFIX + name); return true; },
        has: (_, name) => store.getItem(PREFIX + String(name)) !== null,
        ownKeys: () => Object.keys(store).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length)),
        getOwnPropertyDescriptor(_, name) { const value = typeof name === 'string' ? store.getItem(PREFIX + name) : null; return value === null ? undefined : { value, writable: true, enumerable: true, configurable: true }; }
    });
    for (const [name, store] of [['localStorage', real], ['sessionStorage', realSession]]) Object.defineProperty(window, name, { value: own(store), configurable: true });
    addEventListener('storage', event => {
        if (!event.isTrusted) return; event.stopImmediatePropagation();
        if (event.key === ACTIVE && event.newValue === null) return location.replace(new URL('start.html', home));
        if (event.key?.startsWith(PREFIX)) dispatchEvent(new StorageEvent('storage', { key: event.key.slice(PREFIX.length), oldValue: event.oldValue, newValue: event.newValue, url: event.url }));
    }, true);
    factory.open = function (name, ...rest) { return openBase.call(this, PREFIX + name, ...rest); };
    factory.deleteDatabase = function (name) { return deleteBase.call(this, PREFIX + name); };
    if (listBases) factory.databases = async function () { return (await listBases.call(this)).filter(d => d.name.startsWith(PREFIX)).map(d => ({ ...d, name: d.name.slice(PREFIX.length) })); };
    if (navigator.locks) { const ask = LockManager.prototype.request; LockManager.prototype.request = function (name, ...rest) { return ask.call(this, PREFIX + name, ...rest); }; }
    if (window.BroadcastChannel) { const Base = BroadcastChannel; window.BroadcastChannel = class extends Base { constructor(name) { super(PREFIX + name); } }; }
    // No app of its own and no files for offline use: the demonstration needs the page only while it is open.
    const none = { register: () => Promise.reject(Error('demo')), getRegistration: async () => undefined, getRegistrations: async () => [], ready: new Promise(() => { }), controller: null, addEventListener() { }, removeEventListener() { }, startMessages() { } };
    try { Object.defineProperty(navigator, 'serviceWorker', { value: none, configurable: true }); } catch { }
    if (window.caches) Object.defineProperty(window, 'caches', { value: { open: async () => ({ match: async () => undefined, put: async () => { }, addAll: async () => { }, add: async () => { }, keys: async () => [], delete: async () => false }), keys: async () => [], delete: async () => false, match: async () => undefined, has: async () => false }, configurable: true });

    const en = () => real.getItem(PREFIX + 'route-suite:v1:ui-language') === 'en', tr = (lv, english) => en() ? english : lv;
    let note = null; const say = text => { if (!document.body) return; note?.remove(); note = document.createElement('div'); note.className = 'route-demo-note'; note.setAttribute('role', 'status'); note.textContent = text; document.body.append(note); const mine = note; setTimeout(() => mine.remove(), 6000); };
    // What would leave the device. Said aloud only after a press; what runs by itself is quietly refused, as without internet.
    const outside = address => { const url = new URL(address, location.href); return url.origin === location.origin ? /^\/(server|licences)\//.test(url.pathname) : /(^|\.)(script\.google|googleapis|googleusercontent|accounts\.google)\.com$/.test(url.hostname); };
    let pressed = -1e9; for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { pressed = performance.now(); }, true);
    const refuse = () => { if (performance.now() - pressed < 3000) say(tr('Demonstrācijā nekas netiek nosūtīts uz serveri vai Google.', 'The demo sends nothing to a server or Google.')); };
    const fetchBase = window.fetch; window.fetch = function (input, init) { if (outside(input instanceof Request ? input.url : input)) { refuse(); return Promise.reject(new TypeError('Failed to fetch')); } return fetchBase.call(this, input, init); };
    const xhr = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (method, address, ...rest) { if (outside(address)) { refuse(); address = 'data:,'; } return xhr.call(this, method, address, ...rest); };
    navigator.sendBeacon = () => false;
    const file = () => say(tr('Demonstrācijā failus nesaglabā. Ar izmēģinājumu vari saglabāt un izdot savu darbu.', 'The demo saves no files. With the trial you can save and issue your own work.'));
    const press = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { return this.hasAttribute('download') ? file() : press.call(this); };
    addEventListener('click', event => { if (event.target.closest?.('a[download]')) { event.preventDefault(); event.stopImmediatePropagation(); file(); } }, true);

    // The mark on every page: what this is, and the three ways on.
    const style = document.createElement('style');
    style.textContent = `html::after{content:none!important}.route-beta-mark{display:none!important}.route-demo-mark{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483000;visibility:visible!important;font:700 10px/13px system-ui,sans-serif}.route-demo-mark>button{visibility:visible!important;display:block;margin:0 auto;min-height:0;width:auto;padding:1px 10px 3px;border:0;border-radius:0 0 7px 7px;background:#8a4b00;color:#fff;font:inherit;letter-spacing:.05em;cursor:pointer}
.route-demo-box{visibility:visible!important;margin:6px auto 0;width:min(20rem,calc(100vw - 24px));box-sizing:border-box;padding:12px;border-radius:12px;background:#fff;color:#18211c;box-shadow:0 8px 30px #0006;font-size:14px;line-height:1.4}.route-demo-box p{margin:0 0 10px}.route-demo-box button{display:block;width:100%;min-height:44px;margin-top:6px;padding:8px;border:1px solid #b6c2b6;border-radius:9px;background:#fff;color:#18211c;font:inherit;cursor:pointer}.route-demo-box button.first{background:#2e6b45;border-color:#2e6b45;color:#fff}
.route-demo-note{position:fixed;left:50%;bottom:max(84px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;width:max-content;max-width:min(30rem,calc(100vw - 24px));box-sizing:border-box;padding:10px 14px;border-radius:10px;background:#18211c;color:#fff;font:14px/1.4 system-ui,sans-serif}
@media print{.route-demo-mark>button,.route-demo-box,.route-demo-note{display:none}.route-demo-mark{position:fixed;inset:0;transform:none;display:grid;place-items:center}.route-demo-mark::before{content:"DEMO · RouteMaster";font-size:64px;color:#0003;transform:rotate(-30deg)}}`;
    document.head.append(style);
    if (!starting && window === window.top) addEventListener('DOMContentLoaded', () => {
        const mark = document.createElement('div'), open = document.createElement('button'); mark.className = 'route-demo-mark'; open.type = 'button'; open.textContent = tr('DEMONSTRĀCIJA', 'DEMO'); open.setAttribute('aria-expanded', 'false');
        open.onclick = () => {
            const have = mark.querySelector('.route-demo-box'); if (have) { have.remove(); open.setAttribute('aria-expanded', 'false'); return; }
            const box = document.createElement('div'), text = document.createElement('p'); box.className = 'route-demo-box'; text.textContent = tr('Izdomāts paraugs. Vari spiest visu: nekas netiek nosūtīts, un tavu īsto darbu tas neskar.', 'A made-up sample. Press anything: nothing is sent and your real work is not touched.'); box.append(text);
            const go = (label, path, first) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (first) b.className = 'first'; b.onclick = async () => { b.disabled = true; await wipe(); location.href = new URL(path, home).href; }; box.append(b); };
            go(tr('Sākt izmēģinājumu (30 dienas)', 'Start the trial (30 days)'), '../#settings', true); go(tr('Sākt demonstrāciju no jauna', 'Start the demo again'), 'start.html#again'); go(tr('Beigt demonstrāciju', 'Leave the demo'), '../'); mark.append(box); open.setAttribute('aria-expanded', 'true');
        };
        mark.append(open); document.body.append(mark);
    });
})();

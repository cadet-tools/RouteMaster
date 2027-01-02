'use strict';
// Runs the existing Chromium browser tests in Firefox or WebKit (Safari's engine) without changing them:
//   TEST_BROWSER=webkit NODE_OPTIONS="--require <this file>" node <test> <arguments>
// The browsers must match the installed Playwright; see README.md beside this file.
//
// What differs from a plain launch, and why:
// - Firefox has no `isMobile`; the phone size and touch stay.
// - WebKit opens a normal window with its own profile, because a private window cannot store files (Blobs) in
//   IndexedDB. TEST_PRIVATE=1 keeps the private window.
// - WebKit: service workers are off, because their requests do not reach the test's imitated servers.
//   TEST_SERVICE_WORKERS=1 leaves them on. Then setOffline cuts a relay between the browser and the site, because
//   Playwright's offline mode also stops the service worker (in Firefox too).
// - Phones have no fullscreen for a page, as on an iPhone. Firefox without a screen would widen the phone to 1366 px.
//   TEST_NO_FULLSCREEN=1 does the same for computers.
// - WebKit sends Blobs as buffers, because Playwright does not show a sent Blob to the test.
// - Chromium's touch commands become pointer and touch events made in the page. They reach the app's own
//   handlers, but the browser's own gestures (scrolling, pinch zoom of the page, touch-action) are not tested.
// This is the browser engine in a container, not a real iPhone.
const name = process.env.TEST_BROWSER;
if (name === 'firefox' || name === 'webkit') {
    const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), Module = require('node:module');
    const load = Module._load;
    let swapped = null;
    Module._load = function (id, ...rest) {
        const found = load.call(this, id, ...rest);
        if (found === swapped || !/(^|[\\/])playwright(-core|[\\/]test)?([\\/]index\.m?js)?$/.test(id) || !found?.[name]) return found;
        swapped = found;
        const real = found[name];
        found.chromium.launch = async ({ executablePath, args, channel, ...options } = {}) => wrap(await real.launch(options), real, options);
        return found;
    };

    // Playwright's own offline mode also stops the service worker in both engines, so a page that works offline would not open.
    // With TEST_SERVICE_WORKERS=1 the test reaches its site through this relay instead, and offline cuts it for one device:
    // each context has its own mark at the end of the browser's name.
    let line = null;
    if (process.env.TEST_SERVICE_WORKERS && /^http:\/\/127\.0\.0\.1:\d+\//.test(process.argv[2] || '')) {
        const net = require('node:net'), site = new URL(process.argv[2]), target = +site.port, port = 20000 + process.pid % 20000;
        line = { cut: new Set(), last: 0, origin: 'http://127.0.0.1:' + port, agent: '' };
        net.createServer(from => {
            let head = '';
            from.on('error', () => {});
            from.on('data', function first(data) {
                head += data.toString('latin1');
                if (!head.includes('\r\n\r\n')) return;
                from.off('data', first);
                if (line.cut.has(+/ TestDevice\/(\d+)/.exec(head)?.[1])) return from.destroy();
                const to = net.connect(target, '127.0.0.1'); to.on('error', () => from.destroy()); from.on('error', () => to.destroy());
                // One request for each connection, so that every request is asked again whether the line is cut.
                to.write(Buffer.from(head.replace(/\r\nConnection: [^\r]*/i, '').replace('\r\n', '\r\nConnection: close\r\n'), 'latin1')); from.pipe(to).pipe(from);
            });
        }).listen(port, '127.0.0.1').unref();
        site.port = port; process.argv[2] = site.href;
    }
    async function offline(context, device, on) {
        line.cut[on ? 'add' : 'delete'](device);
        for (const page of context.pages()) await page.evaluate(on => { if (on) Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); else delete navigator.onLine; dispatchEvent(new Event(on ? 'offline' : 'online')); }, on).catch(() => {});
    }
    // WebKit hides from the test what a page with a service worker asks other servers. Those requests go through the test itself,
    // to the same imitated servers; what no test answers, fails.
    async function otherServers(context) {
        const routes = [], route = context.route.bind(context), unroute = context.unroute.bind(context);
        const fits = (rule, url) => typeof rule === 'function' ? rule(new URL(url)) : rule instanceof RegExp ? rule.test(url) : RegExp('^' + rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '.*') + '$').test(url);
        context.route = (rule, handler, options) => { routes.unshift([rule, handler]); return route(rule, handler, options); };
        context.unroute = (rule, handler) => { const at = routes.findIndex(([r, h]) => r === rule && (!handler || h === handler)); if (at >= 0) routes.splice(at, 1); return unroute(rule, handler); };
        await context.exposeBinding('testServer', async (_, { url, method, body, device }) => {
            if (line.cut.has(device)) return null;
            const request = { url: () => url, method: () => method, postData: () => body, resourceType: () => 'fetch', headers: () => ({}) };
            context.emit('request', request);
            for (const [rule, handler] of routes) {
                if (!fits(rule, url)) continue;
                let out; const next = {};
                await handler({ request: () => request, fulfill: async answer => { out = answer; }, abort: async () => { out = null; }, continue: async () => { out = null; }, fallback: async () => { out = next; } }, request);
                if (out === next) continue;
                return out && { status: out.status || 200, headers: { ...(out.contentType && { 'content-type': out.contentType }), ...out.headers }, body: Buffer.from(out.body ?? '').toString('base64') };
            }
            return null;
        });
        await context.addInitScript(() => {
            const real = window.fetch;
            window.fetch = async (input, options = {}) => {
                const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
                if (!/^http/.test(url.protocol) || url.origin === location.origin) return real(input, options);
                const ask = window.testServer({ url: url.href, method: options.method || 'GET', body: typeof options.body === 'string' ? options.body : null, device: +/TestDevice\/(\d+)/.exec(navigator.userAgent)?.[1] });
                const stop = new Promise((_, bad) => options.signal?.addEventListener('abort', () => bad(new DOMException('Aborted', 'AbortError'))));
                const answer = await Promise.race([ask, stop]);
                if (!answer) throw new TypeError('Load failed');
                return new Response([204, 304].includes(answer.status) ? null : Uint8Array.from(atob(answer.body), c => c.charCodeAt(0)), { status: answer.status, headers: answer.headers });
            };
        });
    }

    function wrap(browser, real, launchOptions) {
        const plain = browser.newContext.bind(browser), closeBrowser = browser.close.bind(browser), profiles = [];
        const normalWindow = name === 'webkit' && !process.env.TEST_PRIVATE;
        browser.newContext = async (options = {}) => {
            const settings = { ...options };
            // Firefox and WebKit know other permission names; the location is the same in all.
            if (settings.permissions?.includes('geolocation')) settings.permissions = ['geolocation']; else delete settings.permissions;
            if (name === 'firefox') delete settings.isMobile;
            if (name === 'webkit' && !process.env.TEST_SERVICE_WORKERS) settings.serviceWorkers ??= 'block';
            let context, device = 0;
            if (line) {
                if (!line.agent) { const one = await plain(), page = await one.newPage(); line.agent = await page.evaluate(() => navigator.userAgent); await one.close(); }
                device = ++line.last; settings.userAgent = (settings.userAgent || line.agent) + ' TestDevice/' + device;
            }
            if (normalWindow && !settings.storageState) {
                const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'test-webkit-'));
                context = await real.launchPersistentContext(dir, { ...launchOptions, ...settings });
                const close = context.close.bind(context);
                context.close = async () => { await close(); fs.rmSync(dir, { recursive: true, force: true }); };
                profiles.push(context);
            } else context = await plain(settings);
            if (process.env.TEST_NO_FULLSCREEN || (settings.hasTouch && settings.viewport?.width < 900)) await context.addInitScript(() => {
                for (const key of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) delete Element.prototype[key];
            });
            // Phones report five touch points; both engines report none here even with a touch screen.
            if (settings.hasTouch) await context.addInitScript(() => { if (!navigator.maxTouchPoints) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true }); });
            if (line) { context.setOffline = async on => { await offline(context, device, on); }; if (name === 'webkit') await otherServers(context); }
            ownFiles(context);
            const openPage = context.newPage.bind(context);
            context.newPage = async () => {
                const page = await openPage();
                ownFiles(page);
                if (name === 'webkit') {
                    // A request cut off because the page is closing or moving on is reported by WebKit as a page error.
                    const on = page.on.bind(page);
                    // With a service worker the imitated map pictures do not reach the page either; that is the test's limit, not the app's.
                    const own = text => !/due to access control checks|is not allowed by Access-Control-Allow-Origin/.test(text);
                    page.on = (event, handler) => on(event, event === 'pageerror' ? error => { if (own(error.message)) handler(error); } : event === 'console' ? message => { if (!line || own(message.text())) handler(message); } : handler);
                }
                return page;
            };
            if (name === 'webkit') await context.addInitScript(() => {
                // Playwright does not show the test a Blob that WebKit sends; the same bytes in a buffer it does.
                const send = window.fetch;
                window.fetch = async (url, options) => {
                    if (!(options?.body instanceof Blob)) return send(url, options);
                    const headers = new Headers(options.headers);
                    if (options.body.type && !headers.has('content-type')) headers.set('content-type', options.body.type);
                    return send(url, { ...options, headers, body: await options.body.arrayBuffer() });
                };
            });
            context.newCDPSession = async page => ({ send: (command, data) => imitate(page, command, data), detach: async () => {} });
            return context;
        };
        browser.newPage = async options => {
            const context = await browser.newContext(options), page = await context.newPage();
            page.close = () => context.close();
            return page;
        };
        browser.close = async () => {
            for (const context of profiles) await context.close().catch(() => {});
            return closeBrowser();
        };
        return browser;
    }

    // WebKit also offers the page's own blob: files to the test's imitated server, which does not know them.
    function ownFiles(target) {
        if (name !== 'webkit') return;
        const route = target.route.bind(target), unroute = target.unroute.bind(target), kept = new Map();
        target.route = (url, handler, options) => {
            const own = kept.get(handler) ?? ((r, request) => request.url().startsWith('blob:') ? r.continue() : handler(r, request));
            kept.set(handler, own);
            return route(url, own, options);
        };
        target.unroute = (url, handler) => unroute(url, handler && (kept.get(handler) ?? handler));
    }

    async function imitate(page, command, data) {
        if (command === 'Emulation.setDeviceMetricsOverride') return page.setViewportSize({ width: data.width, height: data.height });
        if (command === 'Input.dispatchTouchEvent') return page.evaluate(touch, data);
        throw Error(command + ' has no counterpart in ' + name);
    }

    // Runs in the page. Chromium's command lists the fingers that are down after the event.
    function touch({ type, touchPoints }) {
        const FIRST = 7000, fingers = window.testFingers ??= new Map();
        if (!window.testCapture) {
            window.testCapture = new Map();
            for (const [key, own] of [['setPointerCapture', (el, id) => testCapture.set(id, el)], ['releasePointerCapture', (el, id) => testCapture.delete(id)], ['hasPointerCapture', (el, id) => testCapture.get(id) === el]]) {
                const native = Element.prototype[key];
                Element.prototype[key] = function (id) { return id >= FIRST ? own(this, id) : native.call(this, id); };
            }
        }
        const pointer = (kind, id, finger) => (testCapture.get(id) ?? finger.target).dispatchEvent(new PointerEvent(kind, { pointerId: id, pointerType: 'touch', isPrimary: id === FIRST,
            clientX: finger.x, clientY: finger.y, screenX: finger.x, screenY: finger.y, button: kind === 'pointermove' ? -1 : 0, buttons: kind === 'pointerup' ? 0 : 1,
            width: 20, height: 20, pressure: kind === 'pointerup' ? 0 : .5, bubbles: true, cancelable: true, composed: true }));
        const touches = (kind, changed) => {
            // WebKit has touch events, but a page cannot construct them: a plain event gets the same lists.
            const make = ([id, f]) => { const x = { identifier: id, target: f.target, clientX: f.x, clientY: f.y, pageX: f.x + scrollX, pageY: f.y + scrollY }; try { return new Touch(x); } catch { return x; } };
            for (const target of new Set(changed.map(([, f]) => f.target))) {
                const all = [...fingers].map(make), options = { bubbles: true, cancelable: true, composed: true };
                const lists = { touches: all, targetTouches: all.filter(t => t.target === target), changedTouches: changed.filter(([, f]) => f.target === target).map(make) };
                let event;
                try { event = new TouchEvent(kind, { ...options, ...lists }); }
                catch { event = Object.defineProperties(new Event(kind, options), Object.fromEntries(Object.entries(lists).map(([key, value]) => [key, { value }]))); }
                target.dispatchEvent(event);
            }
        };
        const now = new Map(touchPoints.map((p, i) => [FIRST + (p.id ?? i), p]));
        const added = [], moved = [], gone = [];
        for (const [id, p] of now) {
            const known = fingers.get(id);
            if (!known) { const finger = { x: p.x, y: p.y, target: document.elementFromPoint(p.x, p.y) }; fingers.set(id, finger); added.push([id, finger]); }
            else if (known.x !== p.x || known.y !== p.y) { known.x = p.x; known.y = p.y; moved.push([id, known]); }
        }
        for (const [id, finger] of [...fingers]) if (!now.has(id)) { fingers.delete(id); gone.push([id, finger]); }
        for (const [id, f] of added) pointer('pointerdown', id, f);
        if (added.length) touches('touchstart', added);
        for (const [id, f] of moved) pointer('pointermove', id, f);
        if (moved.length) touches('touchmove', moved);
        for (const [id, f] of gone) { pointer(type === 'touchCancel' ? 'pointercancel' : 'pointerup', id, f); testCapture.delete(id); }
        if (gone.length) touches(type === 'touchCancel' ? 'touchcancel' : 'touchend', gone);
    }
}

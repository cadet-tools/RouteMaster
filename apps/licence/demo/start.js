// The first page of the demonstration: says what it is and lays the sample (sample-lv.json, sample-en.json) into the separate storage.
addEventListener('DOMContentLoaded', () => {
    const key = 'route-suite:v1:ui-language', $ = id => document.getElementById(id); let busy = false;
    const device = () => { let saved = localStorage.getItem(key); if (!saved) { const r = new URLSearchParams(location.search).get('lang'); saved = r || (/^lv/i.test(navigator.language) ? 'lv' : 'en'); } return saved === 'en'; };
    let en = device(), note = '';
    const t = (lv, english) => en ? english : lv;
    function draw() {
        document.documentElement.lang = en ? 'en' : 'lv'; document.title = t('RouteMaster demonstrācija', 'RouteMaster demo'); $('language').textContent = en ? 'EN' : 'LV'; $('language').setAttribute('aria-label', t('Mainīt valodu', 'Change language'));
        const list = [[t('Gatava nodarbība', 'A ready lesson'), t('grupas, karte, maršruta kartīte, saņemti un novērtēti darbi', 'groups, a map, a route card, received and graded work')], ['RouteGo · RoutePlay', t('izdomātas distances un rezultāti', 'made-up courses and results')], ['RouteMap · RouteLab · RouteTools', t('vari brīvi izmēģināt', 'try them freely')]];
        $('main').innerHTML = `<section class="card demo-start"><h1>${t('RouteMaster demonstrācija', 'RouteMaster demo')}</h1><p class="muted">${t('Viss paraugs ir izdomāts. Konts nav vajadzīgs.', 'The whole sample is made up. No account is needed.')}</p><ul>${list.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join('')}</ul>
            <p>${t('Demonstrācija ir nodalīta no tava darba: to nesaglabā, neizdod dalībniekiem un nesinhronizē, un pēc 24 stundām tā beidzas. Savam darbam izmanto bezmaksas 30 dienu izmēģinājumu.', 'The demo is separate from your work: it is not saved, issued to participants or synced, and it ends after 24 hours. For your own work use the free 30-day trial.')}</p>
            <div class="tools"><button type="button" class="primary" id="begin"${busy ? ' disabled' : ''}>${busy ? t('Sagatavo…', 'Preparing…') : t('Sākt demonstrāciju', 'Start the demo')}</button><a class="button" href="../">${t('Atpakaļ uz RouteMaster', 'Back to RouteMaster')}</a></div><p role="alert">${note}</p></section>`;
        $('begin').onclick = begin;
    }
    const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
    const put = ({ name, version, store, rows }) => new Promise((done, fail) => {
        const r = indexedDB.open(name, version); r.onerror = () => fail(r.error); r.onupgradeneeded = () => r.result.createObjectStore(store);
        r.onsuccess = () => { const db = r.result, x = db.transaction(store, 'readwrite'); for (const row of rows) x.objectStore(store).put({ type: row.type, bytes: bytes(row.data).buffer }, row.key); x.oncomplete = () => { db.close(); done(); }; x.onerror = () => { db.close(); fail(x.error); }; };
    });
    async function begin() {
        if (busy) return; busy = true; note = ''; draw();
        try {
            const r = await fetch('sample-' + (en ? 'en' : 'lv') + '.json'); if (!r.ok) throw Error('sample'); const sample = await r.json();
            await ROUTE_DEMO.wipe(); for (const base of sample.bases) await put(base);
            for (const [k, v] of Object.entries(sample.local)) localStorage.setItem(k, v);
            localStorage.setItem(key, en ? 'en' : 'lv'); sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); localStorage.setItem('route-suite:entry', '{"mode":"local","remember":true}');
            ROUTE_DEMO.begin(); location.href = './';
        } catch (error) { console.error(error); await ROUTE_DEMO.wipe().catch(() => { }); busy = false; note = error?.name === 'QuotaExceededError' ? t('Pārlūka krātuvē nepietiek vietas paraugam. Tavs darbs nav mainīts.', 'There is no room for the sample in the browser storage. Your work has not been changed.') : t('Neizdevās ielādēt paraugu. Pārbaudi internetu un mēģini vēlreiz.', 'Could not load the sample. Check the internet and try again.'); draw(); }
    }
    $('language').onclick = () => { en = !en; localStorage.setItem(key, en ? 'en' : 'lv'); draw(); };
    draw(); if (location.hash === '#again') begin();
});

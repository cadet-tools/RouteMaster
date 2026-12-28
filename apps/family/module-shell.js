// Kopīgais apvalks lapām, kas strādā bez aktivitātes un konta (RouteTools, RouteDemo): valoda, tēma, galvene un kājene.
// Kājenes tekstu un versiju būve paņem no apps/family/family.js (`routeModuleFooter`).
const routeModule = (() => {
    const LANGUAGE = 'route-suite:v1:ui-language';
    const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
    const english = read(LANGUAGE) === 'en';
    const t = (lv, en) => english ? en : lv;
    const PATHS = {
        sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
        moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z', back: 'M15 5l-7 7 7 7',
        compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z', coordinateScale: 'M5 4v15h15M5 8h3M5 12h3M9 19v-3M13 19v-3',
        ruler: 'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3', protractor: 'M3 17a9 9 0 0 1 18 0zM12 17v-3M7 12l1.5 1.5M17 12l-1.5 1.5',
        measure: 'M5 19 19 5M5 19h.01M19 5h.01M12 12h.01M3 21h4v-4M17 7h4V3', calculator: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
        lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', unlock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.7-1.5', fit: 'M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M12 5v14',
        reset: 'M4 5v5h5M4.6 10a8 8 0 1 1-.6 4', method: 'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7zM4 13h7v7H4z', whole: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
        close: 'M6 6l12 12M18 6L6 18', map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
        book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 19V5', board: 'M3 4h18v12H3zM8 21l4-5 4 5', next: 'M9 5l7 7-7 7', play: 'M7 4l13 8-13 8z', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'
    };
    const icon = name => {
        const box = document.createElement('span');
        box.className = 'rm-icon'; box.setAttribute('aria-hidden', 'true');
        box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (PATHS[name] || PATHS.map) + '"/></svg>';
        return box;
    };
    // Elements ar atribūtiem un bērniem; teksts vienmēr ir teksts, nevis HTML.
    function h(tag, attributes, ...children) {
        const element = document.createElement(tag);
        for (const [key, value] of Object.entries(attributes || {})) {
            if (value === undefined || value === null || value === false) continue;
            if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
            else if (key === 'value' || key === 'checked') element[key] = value;
            else element.setAttribute(key, value === true ? '' : value);
        }
        element.append(...children.flat(Infinity).filter(child => child !== undefined && child !== null && child !== false));
        return element;
    }
    const button = (name, label, onclick, extra = {}) => h('button', { type: 'button', title: label, ...extra, onclick }, name && icon(name), h('span', {}, label));
    const store = {
        read(key) { try { return JSON.parse(localStorage.getItem('route-suite:v1:' + key)); } catch { return null; } },
        write(key, value) { try { localStorage.setItem('route-suite:v1:' + key, JSON.stringify(value)); return true; } catch { return false; } }
    };
    // `name` ir pilns moduļa nosaukums, piemēram, RouteTools. Zīmi moduļiem apstiprina īpašnieks, līdz tam ir tikai nosaukums.
    function start(name) {
        document.documentElement.lang = english ? 'en' : 'lv';
        const language = document.getElementById('language'), theme = document.getElementById('theme'), top = document.querySelector('.top');
        language.textContent = english ? 'EN' : 'LV';
        language.setAttribute('aria-label', t('Mainīt valodu', 'Change language')); language.title = t('Mainīt valodu', 'Change language');
        language.addEventListener('click', () => { try { localStorage.setItem(LANGUAGE, english ? 'lv' : 'en'); } catch { } location.reload(); });
        const paint = () => {
            const dark = document.documentElement.dataset.theme === 'dark', label = dark ? t('Gaišā tēma', 'Light theme') : t('Tumšā tēma', 'Dark theme');
            theme.replaceChildren(icon(dark ? 'sun' : 'moon')); theme.setAttribute('aria-label', label); theme.title = label;
        };
        theme.addEventListener('click', () => setStyle(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
        new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        paint();
        // Pēc pirmās atvēršanas lapa strādā arī bez interneta (apps/family/module-sw.js).
        if (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker?.register('sw.js').catch(() => { });
        top.prepend(h('a', { class: 'rm-back', href: '../', title: t('Atpakaļ uz RouteMaster', 'Back to RouteMaster'), 'aria-label': t('Atpakaļ uz RouteMaster', 'Back to RouteMaster') }, icon('back'), h('span', {}, 'RouteMaster')));
        if (typeof routeModuleFooter !== 'undefined') {
            const ua = navigator.userAgent, browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : t('Pārlūks nav noteikts', 'Unknown browser');
            const foot = h('footer', { class: 'foot', id: 'foot' });
            foot.innerHTML = routeModuleFooter.footer(name + ' V' + routeModuleFooter.version, english, browser, '<a href="../#about">' + t('Par rīku', 'About') + '</a><a class="privacy-trigger" href="../#privacy">' + t('Privātuma politika', 'Privacy policy') + '</a>');
            document.getElementById('main').after(foot);
        }
    }
    return { english, lang: english ? 'en' : 'lv', t, h, icon, button, store, start };
})();

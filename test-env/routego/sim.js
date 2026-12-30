// Tikai RouteGo testa vidē (test-env/build.mjs ieliek to dalībnieka lapā): simulēts GPS un pārtīts laiks pārbaudei pie galda.
// Ieslēdz paraugu lapā; kamēr nav ieslēgts, telefons lieto īsto GPS un šis kods neko nemaina.
(() => {
    const KEY = 'routego-tests:sim', RUNS = 'routemaster:routego:v1:run:';
    // Paraugu lapā ieslēdz vai izslēdz: jau atvērta dalībnieka lapa pārlādējas.
    addEventListener('storage', e => { if (e.key === KEY && !!e.newValue !== !!state?.on) location.reload(); });
    let state; try { state = JSON.parse(localStorage.getItem(KEY)); } catch { }
    if (!state?.on) return;
    const watchers = new Map(); let last = 0, task = null, shown = '';
    const send = one => { if (Number.isFinite(state.lat)) for (const f of one ? [one] : watchers.values()) f({ coords: { latitude: state.lat, longitude: state.lng, accuracy: state.accuracy }, timestamp: Date.now() }); };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(f) { watchers.set(++last, f); setTimeout(send, 50, f); return last; }, clearWatch(id) { watchers.delete(id); }, getCurrentPosition(f) { setTimeout(send, 50, f); } } });
    setInterval(send, 3000);
    const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
    const keep = () => localStorage.setItem(KEY, JSON.stringify(state)), run = () => { const id = /^#run\/([\w-]+)$/.exec(location.hash)?.[1]; try { return id && { key: RUNS + id, value: JSON.parse(localStorage.getItem(RUNS + id)) }; } catch { return null; } };
    document.addEventListener('DOMContentLoaded', () => {
        const choose = (name, label, options, value) => el('label', {}, label, el('select', { name, onchange: move }, ...options.map(([v, text]) => el('option', { value: v, textContent: text, selected: String(v) === String(value) }))));
        const box = el('details', { className: 'card', id: 'sim', open: true }), spot = el('div');
        box.style.cssText = 'max-width:640px;margin:12px auto;border-style:dashed'; spot.style.cssText = 'display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:10px 0';
        const where = el('p', { className: 'muted' });
        const jump = el('button', { type: 'button', textContent: 'Pārtīt laiku par 5 min', onclick() { const r = run(); if (r?.value?.run?.status !== 'running') { where.textContent = 'Laiku var pārtīt, kad distance ir sākta.'; return; } r.value.run.started -= 300000; localStorage.setItem(r.key, JSON.stringify(r.value)); location.reload(); } });
        const off = el('button', { type: 'button', textContent: 'Izslēgt simulāciju', onclick() { localStorage.removeItem(KEY); location.reload(); } });
        box.append(el('summary', { textContent: 'Izmēģinājums pie galda: simulēts GPS un laiks' }), spot, where, el('div', { className: 'row' }, jump, off));
        document.querySelector('header').after(box);
        function move() {
            const get = n => spot.querySelector(`[name=${n}]`)?.value, p = task?.p[+get('point')];
            if (!p?.g) return;
            // Attālumu mēra uz ziemeļiem no punkta.
            Object.assign(state, { lat: p.g[0] + get('away') / 111195, lng: p.g[1], accuracy: +get('accuracy'), away: +get('away'), point: p.n || '' }); keep(); send();
            where.textContent = 'Telefons domā, ka ir ' + (state.away ? state.away + ' m no punkta ' : 'pie punkta ') + (p.n || '') + ', precizitāte ' + state.accuracy + ' m.';
        }
        setInterval(() => {
            const next = run()?.value?.task || null, mark = next?.id || ''; if (mark === shown) return; shown = mark; task = next;
            // Telefons paliek pie tā paša punkta arī pēc pārlādes vai citas distances atvēršanas.
            const places = (task?.p || []).map((p, i) => [i, p.n || 'KP' + i, p.g]).filter(p => p[2]);
            spot.replaceChildren(...places.length ? [choose('point', 'Esmu pie punkta', places, places.find(p => p[1] === state.point)?.[0] ?? 0), choose('away', 'Attālums no tā', [[0, '0 m'], [20, '20 m'], [45, '45 m'], [150, '150 m']], state.away ?? 0), choose('accuracy', 'GPS precizitāte', [[5, '5 m'], [12, '12 m'], [20, '20 m'], [60, '60 m']], state.accuracy ?? 5)] : []);
            where.textContent = places.length ? '' : task ? 'Šajā distancē GPS nelieto; te var pārtīt laiku.' : 'Atver paraugu distanci.'; if (places.length) move();
        }, 300);
    });
})();

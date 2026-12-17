// Pasaules pulkstenis: laiku nolasa no servera atbildes „Date” galvenes (GitHub Pages), nevis no ierīces pulksteņa.
// Visiem izglītojamajiem un nodarbību vadītājam sākuma un beigu laiks ir vienāds, pat ja telefona pulkstenis ir nepareizs.
let clockOffset = 0, clockSource = 'device', clockSyncing = null;
const now = () => Date.now() + clockOffset;
async function syncClock() {
    if (clockSyncing) return clockSyncing;
    if (typeof fetch !== 'function' || !/^https?:$/.test(location.protocol) || connectionUnavailable()) return;
    clockSyncing = (async () => {
        let best = null;
        for (let i = 0; i < 3; i++) {
            try {
                const t0 = Date.now(), r = await fetch(location.origin + location.pathname + '?t=' + t0, { method: 'HEAD', cache: 'no-store' }), t1 = Date.now();
                const d = Date.parse(r.headers.get('date') || '');
                // Galvene ir ar sekundes precizitāti: pieskaita pussekundi; ņem paraugu ar mazāko aizturi.
                if (Number.isFinite(d) && (!best || t1 - t0 < best.rtt)) best = { rtt: t1 - t0, off: d + 500 - (t0 + t1) / 2 };
            } catch { }
        }
        if (best) { clockOffset = Math.abs(best.off) < 1500 ? 0 : Math.round(best.off); clockSource = 'server'; }
    })();
    try { await clockSyncing; } finally { clockSyncing = null; }
}
const clockTime = ms => new Date(ms).toLocaleTimeString('lv-LV', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const clockHM = ms => new Date(ms).toLocaleTimeString('lv-LV', { hour: '2-digit', minute: '2-digit' });
// Uzdevuma laika logs (ja nodarbību vadītājs to sācis): sākums un beigas pēc pasaules pulksteņa.
const windowOf = t => t && t.limit && t.start && t.end ? { start: +t.start, end: +t.end } : null;
function phaseOf(t) { const w = windowOf(t); if (!w) return 'open'; const n = now(); return n < w.start ? 'before' : n < w.end ? 'running' : 'ended'; }

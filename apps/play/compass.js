// Telefona kompass: virziens no ierīces sensora. Pārņemts no VK2 `index.html` (`c0a975e`: smoothAngle, circularMean, stableCompassHeading, orientationHandler).
// Atšķirība no VK2: neder `alpha` bez `absolute`, jo tas skaita no nejauša virziena, nevis no ziemeļiem. Ja sensora nav, virzienu nerāda.
// Manuālais kompass ir karšu dzinēja instruments; te ir tikai sensors. Arī ripu zīmē dzinējs (`mapEngine.compassDial`).
const routePlayCompass = (() => {
    const turn = v => (v % 360 + 360) % 360, gap = (from, to) => (to - from + 540) % 360 - 180;
    function mean(list) {
        const x = list.reduce((n, d) => n + Math.cos(d * Math.PI / 180), 0), y = list.reduce((n, d) => n + Math.sin(d * Math.PI / 180), 0);
        return { deg: turn(Math.atan2(y, x) * 180 / Math.PI), steady: Math.hypot(x, y) / list.length };
    }
    // Magnētiskais virziens, uz ko rāda ekrāna augša, vai null. `screen`: cik ekrāns pagriezts pret telefonu.
    function read(e, screen = 0) {
        if (Number.isFinite(e.webkitCompassHeading) && !(e.webkitCompassAccuracy < 0)) return { deg: turn(e.webkitCompassHeading + screen), accuracy: Number.isFinite(e.webkitCompassAccuracy) ? e.webkitCompassAccuracy : null };
        return e.absolute === true && Number.isFinite(e.alpha) ? { deg: turn(360 - e.alpha + screen), accuracy: null } : null;
    }
    /** Stāvoklis: off, asking, waiting, ok, weak (svārstās vai zema precizitāte), tilted, lost, denied, none. */
    function create(onChange) {
        let state = 'off', deg = null, accuracy = null, samples = [], seen = 0, timer = 0, listening = false;
        const set = next => { state = next; onChange?.(); };
        const handler = e => {
            const got = read(e, screen.orientation?.angle ?? (+window.orientation || 0));
            if (!got) return;
            seen = Date.now(); accuracy = got.accuracy; samples = [...samples, got.deg].slice(-10);
            const { deg: target, steady } = mean(samples), diff = deg === null ? 0 : gap(deg, target);
            deg = deg === null ? target : Math.abs(diff) < 1.2 ? deg : turn(deg + diff * (Math.abs(diff) > 30 ? .5 : .16));
            const flat = !(Math.abs(e.beta) > 55 || Math.abs(e.gamma) > 55);
            set(!flat ? 'tilted' : accuracy > 25 || samples.length > 5 && steady < .985 ? 'weak' : 'ok');
        };
        function listen(on) {
            if (on === listening) return; listening = on;
            for (const name of ['deviceorientationabsolute', 'deviceorientation']) window[on ? 'addEventListener' : 'removeEventListener'](name, handler, true);
        }
        async function start() {
            if (listening) return;
            if (typeof DeviceOrientationEvent === 'undefined') return set('none');
            // iPhone atļauju prasa tikai pēc pieskāriena.
            if (typeof DeviceOrientationEvent.requestPermission === 'function') {
                set('asking');
                try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return set('denied'); } catch { return set('denied'); }
            }
            deg = null; samples = []; seen = Date.now(); set('waiting'); listen(true);
            clearInterval(timer); timer = setInterval(() => { if (Date.now() - seen > 3000 && !['none', 'lost'].includes(state)) { const never = deg === null; deg = null; samples = []; set(never ? 'none' : 'lost'); } }, 500);
        }
        function stop() { listen(false); clearInterval(timer); deg = null; samples = []; if (state !== 'off') set('off'); }
        return { start, stop, get state() { return state; }, get deg() { return deg; }, get accuracy() { return accuracy; } };
    }
    return { create, read, mean, gap, turn };
})();
if (typeof module !== 'undefined') module.exports = routePlayCompass;

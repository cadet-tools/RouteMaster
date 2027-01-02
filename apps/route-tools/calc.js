// RouteTools kalkulatori: tikai aprēķini un to gaita, bez lapas. Tos pašus lieto RouteDemo un mācību bibliotēka.
// Karšu un instrumentu ģeometrija šeit nav: to dara dzinējs. Skaitļi nav noapaļoti, noapaļo tikai `format`.
const routeCalc = (() => {
    const MILS = 6400, FULL = 360;
    const need = (ok, code) => { if (!ok) throw Object.assign(Error(code), { code }); };
    const positive = value => need(Number.isFinite(value) && value > 0, 'positive');
    const notNegative = value => need(Number.isFinite(value) && value >= 0, 'not-negative');
    const finite = value => need(Number.isFinite(value), 'number');

    // Cilvēka rakstīts skaitlis: komats vai punkts, tūkstošus drīkst atdalīt ar atstarpi; mīnuss arī tāds, kādu raksta `format`. Citam tekstam NaN.
    // Angliski (`en`) «1,600» ir tūkstoš seši simti, jo tur decimāldaļu atdala ar punktu.
    const read = (text, en = false) => {
        let plain = String(text ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(/^[\u2212\u2013]/, '-');
        if (en && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(plain)) plain = plain.replace(/,/g, '');
        plain = plain.replace(',', '.');
        return /^[+-]?\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
    };
    // „1:25 000”, „25000”, arī „25.000” un „25,000”: mērogs ir vesels skaitlis, tāpēc punkts vai komats pirms trim cipariem atdala tūkstošus.
    const readScale = text => { const plain = String(text ?? '').replace(/^\s*1\s*:/, '').trim(), value = read(/^\d{1,3}([.,]\d{3})+$/.test(plain) ? plain.replace(/[.,]/g, '') : plain); return Number.isInteger(value) && value > 0 ? value : NaN; };
    function format(value, { digits = 2, en = false } = {}) {
        const rounded = Number(value.toFixed(digits)), [whole, part] = String(Math.abs(rounded)).split('.');
        return (rounded < 0 ? '\u2212' : '') + whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (part ? (en ? '.' : ',') + part : '');
    }

    const turn = degrees => { finite(degrees); const value = degrees % FULL; return value < 0 ? value + FULL : value + 0; };
    const toMils = degrees => degrees * MILS / FULL;
    const fromMils = mils => mils * FULL / MILS;
    // Grādi, minūtes un sekundes; noapaļo līdz sekundei, lai nekad nav 60 minūšu vai sekunžu.
    function toDms(degrees) {
        const total = Math.round(turn(degrees) * 3600) % (FULL * 3600);
        return { d: Math.floor(total / 3600), m: Math.floor(total % 3600 / 60), s: total % 60 };
    }
    function fromDms({ d, m = 0, s = 0 }) {
        for (const value of [d, m, s]) notNegative(value);
        need(m < 60 && s < 60, 'minutes');
        return d + m / 60 + s / 3600;
    }
    // Īsākais loks starp diviem virzieniem, tāpēc 359° un 1° atšķiras par 2°.
    const difference = (a, b) => { const gap = Math.abs(turn(a) - turn(b)); return Math.min(gap, FULL - gap); };

    return {
        read, readScale, format, turn, toMils, fromMils, toDms, fromDms, difference,
        // Mērogs un attālums: 1 cm kartē ir scale / 100 metri dabā.
        ground: ({ scale, mapMm }) => { positive(scale); notNegative(mapMm); return mapMm * scale / 1000; },
        onMap: ({ scale, metres }) => { positive(scale); notNegative(metres); return metres * 1000 / scale; },
        scaleOf: ({ mapMm, metres }) => { positive(mapMm); positive(metres); return metres * 1000 / mapMm; },
        // Pārsoļi: soļa vai pārsoļa garumu nosaka lietotājs, to nomērot zināmā attālumā.
        paceLength: ({ metres, paces }) => { positive(metres); positive(paces); return metres / paces; },
        paces: ({ metres, paceM }) => { notNegative(metres); positive(paceM); return metres / paceM; },
        paced: ({ paces, paceM }) => { notNegative(paces); positive(paceM); return paces * paceM; },
        seconds: ({ metres, speedKmh }) => { notNegative(metres); positive(speedKmh); return metres * 3.6 / speedKmh; },
        // Direkcijas leņķis no režģa ziemeļiem, īstais azimuts no ģeogrāfiskajiem, magnētiskais no kompasa adatas.
        // Konverģence un deklinācija ir pozitīvas uz austrumiem. Vērtības ievada lietotājs no kartes.
        directions({ value, from, convergence, declination }) {
            for (const item of [value, convergence, declination]) finite(item);
            need(['grid', 'true', 'magnetic'].includes(from), 'from');
            const real = from === 'true' ? value : from === 'grid' ? value + convergence : value + declination;
            return { grid: turn(real - convergence), true: turn(real), magnetic: turn(real - declination) };
        },
        // Meridiānu konverģence vietā: `toGrid` ir dzinēja koordinātas, te ir tikai leņķis starp diviem tuviem punktiem uz meridiāna.
        convergence(toGrid, { lat, lng }, type) { const [south, north] = [-1e-4, 1e-4].map(by => toGrid({ lat: lat + by, lng }, type)); return Math.atan2(south.e - north.e, north.n - south.n) * 180 / Math.PI; },
        back: degrees => turn(degrees + 180)
    };
})();
if (typeof module !== 'undefined') module.exports = routeCalc;

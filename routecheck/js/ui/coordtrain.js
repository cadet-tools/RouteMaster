// Koordinātu atkārtojums — interaktīva „tuvināšanas” spēle (pēc CADET.LV nodarbības „Topogrāfija: koordinātes”).
// Izglītojamais trīs reizes pieskaras šūnai, kurā ir objekts: kilometra kvadrāts → 100 m daļa → 10 m daļa.
// Pēc katra pareiza pieskāriena izceļas līnija pa kreisi (X, sarkana) un zem (Y, zila), cipari aizpildās,
// un karte plūstoši tuvinās. Beigās izglītojamais ieraksta 8 ciparus. Atsevišķs solis — objekta noteikšanas punkts.

// ---------- Uzdevuma dati ----------
// kx, ky — objekta kvadrāta vieta 5×5 km kartē; sx, sy — šī kvadrāta līniju numuri; cx/cy — 100 m; fx/fy — 10 m.
function newCoordEx() { const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); return { sx: r(12, 86), sy: r(12, 86), kx: r(1, 3), ky: r(1, 3), cx: r(2, 7), cy: r(2, 7), fx: r(3, 6), fy: r(3, 6), q: r(0, 8), seed: r(1, 9999) }; }
let coordEx = newCoordEx(), coordTries = 0, coordShow = false;
let game = { stage: 1, miss: 0, wrong: null, msg: '', pt: null, ptTries: 0, busy: false, found: false, inX: '', inY: '' };
function resetGame() { game = { stage: 1, miss: 0, wrong: null, msg: '', pt: null, ptTries: 0, busy: false, found: false, inX: '', inY: '' }; }
function coordAnswer(k, e = coordEx) { return k === 'c4' ? `${e.sx}${e.sy}` : k === 'c6' ? `${e.sx}${e.cx}${e.sy}${e.cy}` : `${e.sx}${e.cx}${e.fx}${e.sy}${e.cy}${e.fy}`; }
function coordFeedback(k, v) {
    const want = coordAnswer(k), half = want.length / 2;
    if (v.length !== want.length) return `Vajag ${want.length} ciparus (tagad ${v.length}).`;
    if (v === want.slice(half) + want.slice(0, half)) return uiText('Secība nav pareiza: vispirms X (pa labi), tad Y (uz augšu).');
    const xOk = v.slice(0, half) === want.slice(0, half), yOk = v.slice(half) === want.slice(half);
    if (xOk && !yOk) return uiText('X daļa ir pareiza. Pārbaudi Y daļu (uz augšu).');
    if (!xOk && yOk) return uiText('Y daļa ir pareiza. Pārbaudi X daļu (pa labi).');
    return uiText('Nav pareizi. Salīdzini ar cipariem virs ievades lauka.');
}

// ---------- Ģeometrija (metros; kartes izmērs 5000 × 5000 m, ziemeļi augšā) ----------
const CZ = 5000;
const czE = (e = coordEx) => ({ kx: e.kx ?? 1, ky: e.ky ?? 1 });
const objM = (e = coordEx) => { const { kx, ky } = czE(e); return { x: kx * 1000 + e.cx * 100 + e.fx * 10 + 5, y: ky * 1000 + e.cy * 100 + e.fy * 10 + 5 }; };
// Fokusa šūna katrā līmenī: [x0, y0, izmērs] metros (apakšējais kreisais stūris).
function czFocus(level, e = coordEx) {
    const { kx, ky } = czE(e);
    if (level === 0) return [0, 0, CZ, 1000];
    if (level === 1) return [kx * 1000, ky * 1000, 1000, 100];
    return [kx * 1000 + e.cx * 100, ky * 1000 + e.cy * 100, 100, 10];
}
// SVG viewBox katram līmenim (y ass apgriezta: svgY = CZ − y).
function czView(level, e = coordEx) {
    const [x0, y0, s] = czFocus(level, e), pad = level === 0 ? 0 : s * 0.14;
    return [x0 - pad, CZ - (y0 + s) - pad, s + 2 * pad, s + 2 * pad];
}
const czLevel = () => Math.min(2, game.stage - 1);

// ---------- Karte ----------
function czTerrain(e = coordEx) {
    let s = e.seed || 1; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280, o = objM(e), Y = y => CZ - y;
    const far = (x, y, d) => Math.hypot(x - o.x, y - o.y) > d;
    let out = '';
    // Augstumlīknes ap pauguru, kas ir tālu no objekta.
    let hx, hy; do { hx = 600 + rnd() * 3800; hy = 600 + rnd() * 3800; } while (!far(hx, hy, 1500));
    for (let k = 1; k <= 7; k++) { const rx = 160 * k + 60, ry = 120 * k + 40, rot = rnd() * 40 - 20; out += `<ellipse cx="${hx}" cy="${Y(hy)}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${hx} ${Y(hy)})" class="cz-contour${k % 5 === 0 ? ' thick' : ''}"/>`; }
    // Meži.
    for (let i = 0; i < 7; i++) {
        let fx, fy, n = 0; do { fx = rnd() * CZ; fy = rnd() * CZ; } while (!far(fx, fy, 650) && ++n < 30);
        const r = 260 + rnd() * 360, pts = []; for (let a = 0; a < 9; a++) { const ang = a / 9 * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); pts.push([fx + Math.cos(ang) * rr, Y(fy + Math.sin(ang) * rr)]); }
        const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(0)} ${((p[1] + q[1]) / 2).toFixed(0)}`;
        out += `<path class="cz-forest" d="M${mid(pts[pts.length - 1], pts[0])}${pts.map((p, j) => `Q${p[0].toFixed(0)} ${p[1].toFixed(0)} ${mid(p, pts[(j + 1) % pts.length])}`).join('')}Z"/>`;
    }
    // Ezers.
    let lx, ly; do { lx = 400 + rnd() * 4200; ly = 400 + rnd() * 4200; } while (!far(lx, ly, 900));
    out += `<ellipse class="cz-lake" cx="${lx}" cy="${Y(ly)}" rx="${180 + rnd() * 120}" ry="${110 + rnd() * 80}" transform="rotate(${rnd() * 60 - 30} ${lx} ${Y(ly)})"/>`;
    // Upe — pa to kartes pusi, kur objekta nav.
    const rv = o.x > 2500 ? 300 + rnd() * 500 : 4200 - rnd() * 500;
    out += `<path class="cz-river" d="M${rv} 0C${rv + 500} ${CZ * .3} ${rv - 500} ${CZ * .6} ${rv + 200} ${CZ}"/>`;
    // Ceļš un mājas.
    const ry0 = o.y > 2500 ? 500 + rnd() * 400 : 4100 + rnd() * 400;
    const road = `M0 ${Y(ry0)}C${CZ * .3} ${Y(ry0 + 300)} ${CZ * .6} ${Y(ry0 - 300)} ${CZ} ${Y(ry0 + 120)}`;
    out += `<path class="cz-road-case" d="${road}"/><path class="cz-road" d="${road}"/>`;
    for (let i = 0; i < 6; i++) { const bx = 300 + rnd() * 4400, by = ry0 + (rnd() > .5 ? 90 : -150); if (far(bx, by, 400)) out += `<rect class="cz-house" x="${bx}" y="${Y(by) - 60}" width="70" height="50" rx="6"/>`; }
    return `<g class="cz-terrain" pointer-events="none">${out}</g>`;
}
// Vietējās detaļas metros no 100 m kvadrāta augšējā kreisā stūra.
// Orientieri saglabā savas kartes koordinātes visos mērogos.
function czTerrainDetail(level, e) {
    const [x0, y0, size] = czFocus(2, e);
    const origin = `translate(${x0} ${CZ - y0 - size})`;
    return `<g class="cz-terrain cz-detail" data-local-terrain transform="${origin}" pointer-events="none">
        <path class="cz-field" d="M-715 160Q-420 20 -250 38Q-76 52 12 86Q162 76 274 116L374 382Q155 475 -60 351Q-344 387 -715 335Z"/>
        <path class="cz-forest" d="M-620 -350Q-320 -458 -142 -274Q-72 -199 -87 -113Q-79 -59 -28 -45Q30 -25 36 -1Q42 22 22 33Q4 44 -18 31Q-52 27 -80 60Q-151 131 -233 75Q-349 82 -428 -21Q-528 -29 -620 -107Z"/>
        <path class="cz-forest" d="M152 -392Q324 -495 498 -332Q608 -284 554 -130Q527 -33 418 -8Q345 13 277 -47Q150 -40 143 -129Q94 -244 152 -392Z"/>
        <path class="cz-pond" d="M259 -116C291 -174 391 -180 431 -155S470 -79 422 -66S294 -41 267 -72Q248 -92 259 -116Z"/>
        <path class="cz-track" d="M-695 185C-403 164 -238 126 -171 96S-37 74 7 68C42 58 76 81 110 68S261 64 342 117S526 190 698 101"/>
        <g data-terrain-level="1" opacity="${level >= 1 ? 1 : 0}">
            ${[0, 24, 48, 72].map(dy => `<path class="cz-contour" transform="translate(0 ${dy})" d="M-336 -177C-237 -135 -217 -51 -125 -33S-11 -3 47 -26S130 -65 218 -40"/>`).join('')}
            <rect class="cz-house" x="-185" y="115" width="30" height="19" transform="rotate(-16 -170 124)"/>
            <rect class="cz-house" x="-147" y="104" width="22" height="14" transform="rotate(-16 -136 111)"/>
            <rect class="cz-house" x="170" y="40" width="26" height="15" transform="rotate(18 183 48)"/>
        </g><g data-terrain-level="2" opacity="${level >= 2 ? 1 : 0}">
            <path class="cz-pond" d="M69 12Q76 5 88 8Q104 10 101 19Q99 26 88 26Q79 29 73 23Q63 20 69 12Z"/>
            <path class="cz-footpath" d="M14 66Q14 50 21 41T28 28M58 69Q65 57 74 46L86 29"/>
            <path class="cz-fence" d="M55 92L59 82H88L91 94Z"/>
            <rect class="cz-house" x="69" y="83" width="11" height="7" transform="rotate(-9 74 86)"/>
            <rect class="cz-house" x="80" y="86" width="6" height="4"/>
            <path class="cz-stone" d="M35 88l4 -3l3 2l-1 3h-5z"/>
            ${[[7, 9], [19, 16], [11, 27], [28, 5], [90, 40], [96, 48], [16, 86]].map(([x, y]) =>
                `<path class="cz-tree" transform="translate(${x} ${y})" d="M0 -3.2L2.6 1.8H-2.6ZM0 1.8V3.5"/>`).join('')}
        </g>
    </g>`;
}
// Režģis un uzraksti konkrētajam līmenim (izmēri pielāgoti tuvinājumam, lai teksts vienmēr ir vienāda lieluma).
function czOverlay(level, e = coordEx) {
    const [x0, y0, s, step] = czFocus(level, e), V = czView(level, e), u = V[2] / 340, Y = y => CZ - y;
    const { kx, ky } = czE(e);
    let g = '';
    // Kilometru tīkls vienmēr redzams.
    for (let i = 1; i < 5; i++) g += `<line x1="${i * 1000}" y1="0" x2="${i * 1000}" y2="${CZ}" class="cz-km"/><line x1="0" y1="${i * 1000}" x2="${CZ}" y2="${i * 1000}" class="cz-km"/>`;
    // Smalkās iedaļas fokusa šūnā.
    if (level > 0) { g += `<rect x="${x0}" y="${Y(y0 + s)}" width="${s}" height="${s}" class="cz-focus"/>`; for (let i = 1; i < 10; i++) { const p = i * step; g += `<line x1="${x0 + p}" y1="${Y(y0)}" x2="${x0 + p}" y2="${Y(y0 + s)}" class="cz-sub${i === 5 ? ' mid' : ''}"/><line x1="${x0}" y1="${Y(y0 + p)}" x2="${x0 + s}" y2="${Y(y0 + p)}" class="cz-sub${i === 5 ? ' mid' : ''}"/>`; } }
    // Pieskaramās šūnas.
    const n = level === 0 ? 5 : 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g += `<rect data-cell="${i},${j}" x="${x0 + i * step}" y="${Y(y0 + (j + 1) * step)}" width="${step}" height="${step}" class="cz-cell${game.wrong && game.wrong[0] === i && game.wrong[1] === j ? ' wrong' : ''}"/>`;
    // Mājiens pēc 2 kļūdām.
    const want = czWant(level, e);
    if (game.miss >= 2) g += `<rect x="${x0 + want[0] * step}" y="${Y(y0 + (want[1] + 1) * step)}" width="${step}" height="${step}" class="cz-hint" pointer-events="none"/>`;
    // Uzraksti: līniju numuri apakšā un kreisajā malā (pilītes).
    const tag = (x, y, t, cls = '') => { const w = (String(t).length * 7.6 + 12) * u, h = 19 * u; return `<g class="cz-tag ${cls}" pointer-events="none"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}"/><text x="${x}" y="${y + 4.6 * u}" font-size="${13 * u}">${t}</text></g>`; };
    const bot = V[1] + V[3] - 13 * u, left = V[0] + 6 * u;
    if (level === 0) {
        for (let i = 1; i < 5; i++) g += tag(i * 1000, bot, e.sx - kx + i) + tag(left + 16 * u, Y(i * 1000), e.sy - ky + i);
    } else {
        const bx = level === 1 ? String(e.sx) : `${e.sx}${e.cx}`, by = level === 1 ? String(e.sy) : `${e.sy}${e.cy}`;
        for (let i = 0; i <= 10; i++) { const lab = i === 0 ? bx : i === 10 ? (level === 1 ? String(e.sx + 1) : `${e.sx}${e.cx + 1}`) : i; if (i === 0 || i === 10 || i % 1 === 0) g += tag(x0 + i * step, bot, lab, i === 0 || i === 10 ? 'big' : 'sm'); }
        for (let j = 0; j <= 10; j++) { const lab = j === 0 ? by : j === 10 ? (level === 1 ? String(e.sy + 1) : `${e.sy}${e.cy + 1}`) : j; g += tag(left + (j === 0 || j === 10 ? 22 : 10) * u, Y(y0 + j * step), lab, j === 0 || j === 10 ? 'big' : 'sm'); }
    }
    return `<g class="cz-overlay" stroke-width="1">${g}</g>`;
}
// Atrastās šūnas līnijas: X (pa kreisi, sarkana) un Y (zem, zila) ar cipariem.
// Objekta šūnas līnijas: X (pa kreisi, sarkana) un Y (zem, zila). Tuvinājumos tās paliek kvadrāta robežās.
function czLines(level, e = coordEx, anim = false) {
    const [x0, y0, s, step] = czFocus(level, e), V = czView(level, e), u = V[2] / 340, w = czWant(level, e), Y = y => CZ - y;
    const lx = x0 + w[0] * step, ly = y0 + w[1] * step;
    const xa = level === 0 ? V[1] + V[3] - 25 * u : Y(y0), xb = level === 0 ? V[1] : Y(y0 + s), ya = level === 0 ? V[0] + 34 * u : x0, yb = level === 0 ? V[0] + V[2] : x0 + s;
    // Animācija ar SVG <animate> (darbojas arī iPhone): X līnija izaug no apakšas, Y līnija no kreisās puses, šūnā izplešas aplis.
    // Aizture caur „values”, lai līnija līdz savam brīdim nav redzama (begin > 0 rādītu gatavo līniju).
    const A = (attr, from, to, delay = 0, dur = 0.45) => { if (!anim) return ''; const T = delay + dur, k = (delay / T).toFixed(3); return `<animate attributeName="${attr}" values="${from};${from};${to}" keyTimes="0;${k};1" dur="${T}s" fill="freeze" calcMode="spline" keySplines="0 0 1 1;.2 .8 .2 1"/>`; };
    const cx = lx + step / 2, cy = Y(ly + step / 2);
    return `<g class="cz-found${anim ? ' anim' : ''}" pointer-events="none"><rect x="${lx}" y="${Y(ly + step)}" width="${step}" height="${step}" class="cz-okcell">${A('opacity', 0, 1, 0, 0.3)}</rect>` +
        (anim ? `<circle cx="${cx}" cy="${cy}" r="${step * 0.3}" class="cz-ring" opacity="0"><animate attributeName="r" from="${step * 0.3}" to="${step * 1.6}" dur="0.7s" fill="freeze"/><animate attributeName="opacity" values=".9;0" dur="0.7s" fill="freeze"/></circle>` : '') +
        `<line x1="${lx}" y1="${xa}" x2="${lx}" y2="${xb}" class="cz-lx">${A('y2', xa, xb, 0.1)}</line><line x1="${ya}" y1="${Y(ly)}" x2="${yb}" y2="${Y(ly)}" class="cz-ly">${A('x2', ya, yb, 0.3)}</line></g>`;
}
// Objekts: ģeodēziskā punkta apzīmējums; punkts (koordināšu vieta) ir trīsstūra centrā.
// Tuvinājumos izmērs ir šūnas daļa, lai apzīmējums paliek savā šūnā un nepārklāj līnijas.
function czObject(level, e = coordEx) {
    const o = objM(e), u = czView(level, e)[2] / 340, x = o.x, y = CZ - o.y;
    const s = level === 0 ? 30 * u : (level === 1 ? 100 : 10) * 0.9, up = 0.36 * s, dn = 0.18 * s, hw = 0.3 * s, sw = level === 0 ? 2.4 * u : 0.045 * s, r = level === 0 ? 2.6 * u : 0.06 * s;
    return `<g class="cz-obj" pointer-events="none">${level === 0 && !czReduceMotion() ? `<circle cx="${x}" cy="${y}" r="${16 * u}" class="cz-pulse"><animate attributeName="r" values="${8 * u};${30 * u}" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="1.8s" repeatCount="indefinite"/></circle>` : ''}<path d="M${x} ${y - up}L${x + hw} ${y + dn}H${x - hw}Z" class="cz-tri" stroke-width="${sw}"/><circle cx="${x}" cy="${y}" r="${r}" class="cz-dot"/></g>`;
}
const czWant = (level, e = coordEx) => level === 0 ? [czE(e).kx, czE(e).ky] : level === 1 ? [e.cx, e.cy] : [e.fx, e.fy];
// Animācija tikai pirmajā zīmējumā pēc pieskāriena (ne katrā pārzīmēšanā).
function czFresh() { const f = !!game.fresh && game.found && !game.busy; game.fresh = false; return f; }
function czSvg(level = czLevel(), e = coordEx) {
    const V = czView(level, e), done = game.stage > level + 1 || game.busy || game.found;
    return `<svg class="cz-map" id="czMap" viewBox="${V.map(n => +n.toFixed(2)).join(' ')}" role="img" aria-label="Karte ar koordinātu tīklu; pieskaries šūnai, kurā ir objekts" data-level="${level}" font-family="Barlow,system-ui,sans-serif"><rect x="-2000" y="-2000" width="${CZ + 4000}" height="${CZ + 4000}" class="cz-bg"/>${czTerrain(e)}${czTerrainDetail(level, e)}${czOverlay(level, e)}${done ? czLines(level, e, czFresh() && !czReduceMotion()) : ''}${czObject(level, e)}</svg>`;
}

// ---------- Cipari ----------
function czDigits(e = coordEx) {
    const st = 1 + (game.stage > 3 ? 3 : game.got || 0), d = (v, on, cls) => `<span class="cz-d ${on ? 'on ' + cls : ''}">${on ? v : ''}</span>`;
    const x = [d(String(e.sx)[0], st > 1, 'x'), d(String(e.sx)[1], st > 1, 'x'), d(e.cx, st > 2, 'x'), d(e.fx, st > 3, 'x')].join('');
    const y = [d(String(e.sy)[0], st > 1, 'y'), d(String(e.sy)[1], st > 1, 'y'), d(e.cy, st > 2, 'y'), d(e.fy, st > 3, 'y')].join('');
    return uiText`<div class="cz-digits" aria-live="polite"><div class="cz-grp"><span class="cz-ax x">X → pa labi</span><div>${x}</div></div><div class="cz-grp"><span class="cz-ax y">Y ↑ uz augšu</span><div>${y}</div></div></div>`;
}

// ---------- Solis ----------
const CZ_TEXT = [
    [uiText('Kilometra kvadrāts'), uiText('Pieskaries kvadrātam, kurā ir objekts △.'), uiText('Nolasi malā sarkanās līnijas numuru (X) un zilās līnijas numuru (Y).')],
    [uiText('100 m daļa'), uiText('Kvadrāts sadalīts 10 daļās. Pieskaries daļai, kurā ir objekts.'), uiText('Nolasi iedaļu numurus: sarkanā līnija (X) apakšā, zilā (Y) kreisajā malā.')],
    [uiText('10 m daļa'), uiText('Vēl 10 iedaļas — kā koordināšu noteicējā. Pieskaries daļai ar objekta punktu.'), uiText('Nolasi iedaļu numurus: sarkanā līnija (X) un zilā (Y).')],
];
function gameStep() {
    const st = game.stage, steps = [1, 2, 3].map(n => `<span class="cz-pip ${n < st ? 'done' : n === st ? 'now' : ''}"></span>`).join('');
    if (st <= 3) {
        const [t, lead, read] = CZ_TEXT[st - 1], n = st === 1 ? 2 : 1;
        const form = game.found && !game.busy ? `<div class="cz-read"><label class="x" for="czX">X<input id="czX" class="mono" inputmode="numeric" maxlength="${n}" ${LEARNER_ENTRY_ATTR} placeholder="${'·'.repeat(n)}" value="${E(game.inX)}"></label><label class="y" for="czY">Y<input id="czY" class="mono" inputmode="numeric" maxlength="${n}" ${LEARNER_ENTRY_ATTR} placeholder="${'·'.repeat(n)}" value="${E(game.inY)}"></label>${btn(uiText('Pārbaudīt'), 'czCheck', '', 'primary')}</div>` : '';
        return `<div class="cz"><div class="cz-head"><div class="cz-pips">${steps}</div><h2>${t}</h2><p>${game.busy ? uiText('Pietuvina izvēlēto kvadrātu…') : game.found ? read : lead}</p></div><div class="cz-stage">${czSvg()}${game.found || game.busy ? '' : tapHint(st === 1 ? uiText('Pieskaries kvadrātam ar objektu') : uiText('Pieskaries daļai ar objektu'))}</div>${form}${czDigits()}${game.msg ? `<div class="cz-msg" role="alert">${E(game.msg)}</div>` : ''}</div>`;
    }
    return uiText`<div class="cz"><div class="cz-head"><div class="cz-pips">${steps}</div><h2>8 ciparu koordinātes</h2><p>Šajā vingrinājumā ieraksti 8 ciparus bez atstarpēm, vispirms X, tad Y. Kartītē izmanto uzdevumā norādīto ciparu skaitu.</p></div><div class="cz-stage">${czSvg(2)}</div>${czDigits()}<label for="tCoord" class="mt">Ieraksti koordinātes</label><input id="tCoord" class="mono cz-in" inputmode="numeric" maxlength="8" ${LEARNER_ENTRY_ATTR} placeholder="8 cipari" value="${E(tutorialCoord)}"></div>`;
}
// Pieskāriens šūnai (i, j) pašreizējā līmenī. Atgriež true, ja pareizi.
function gameTap(i, j) {
    if (game.stage > 3 || game.busy || game.found) return false;
    const level = czLevel(), w = czWant(level);
    if (i === w[0] && j === w[1]) { game.msg = ''; game.wrong = null; game.miss = 0; game.found = true; game.fresh = true; game.inX = ''; game.inY = ''; return true; }
    game.miss++; game.wrong = [i, j];
    const dx = i - w[0], dy = j - w[1];
    game.msg = uiText`Objekts nav šeit — tas ir ${dx > 0 ? uiText('vairāk pa kreisi') : dx < 0 ? uiText('vairāk pa labi') : ''}${dx && dy ? ' un ' : ''}${dy > 0 ? uiText('zemāk') : dy < 0 ? uiText('augstāk') : ''}.${game.miss >= 2 ? uiText(' Pareizā šūna iezīmēta.') : ''}`;
    return false;
}
const CZ_ZOOM_MS = 1400, CZ_ZOOM_PAUSE_MS = 250;
function czReduceMotion() { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
// Mērogs mainās vienmērīgi, objekta punkts paliek atskaites vietā un parādās smalkākās detaļas.
function czZoom(level, done) {
    const svg = $('czMap');
    if (!svg || typeof requestAnimationFrame === 'undefined' || czReduceMotion()) { done(); return; }
    const from = czView(level), to = czView(level + 1), { x, y } = objM(), cy = CZ - y;
    const detail = svg.querySelector(`[data-terrain-level="${level + 1}"]`);
    const marker = svg.querySelector('.cz-obj');
    const sizeRatio = to[2] / from[2], started = performance.now();
    const startX = (x - from[0]) / from[2], endX = (x - to[0]) / to[2];
    const startY = (cy - from[1]) / from[2], endY = (cy - to[1]) / to[2];
    svg.classList.add('zooming');
    const step = frame => {
        if (!svg.isConnected) { done(); return; }
        const t = Math.max(0, Math.min(1, (frame - started) / CZ_ZOOM_MS)), k = t * t * (3 - 2 * t);
        const ratio = sizeRatio ** k, size = from[2] * ratio;
        const left = x - size * (startX + (endX - startX) * k);
        const top = cy - size * (startY + (endY - startY) * k);
        svg.setAttribute('viewBox', `${left} ${top} ${size} ${size}`);
        marker?.setAttribute('transform', `translate(${x} ${cy}) scale(${ratio}) translate(${-x} ${-cy})`);
        detail?.setAttribute('opacity', String(Math.max(0, (k - .25) / .75)));
        if (t < 1) requestAnimationFrame(step);
        else done();
    };
    requestAnimationFrame(step);
}
// Izglītojamā nolasīto ciparu pārbaude pēc atrastās šūnas.
function czCheck() {
    const st = game.stage, e = coordEx, wx = String(st === 1 ? e.sx : st === 2 ? e.cx : e.fx), wy = String(st === 1 ? e.sy : st === 2 ? e.cy : e.fy), x = game.inX.trim(), y = game.inY.trim();
    if (!x || !y) { game.msg = 'Ieraksti abus: X un Y.'; return false; }
    if (x === wx && y === wy) { game.msg = ''; return true; }
    if (x === wy && y === wx) game.msg = uiText('Sajaukta secība: X ir sarkanā līnija (pa labi), Y — zilā (uz augšu).');
    else if (x !== wx && y !== wy) game.msg = uiText('Abi nav pareizi. Skaties uz izceltajām līnijām un to numuriem malā.');
    else if (x !== wx) game.msg = uiText`X nav pareizs. Sarkanā līnija ir pa kreisi no objekta — nolasi tās numuru ${st === 1 ? uiText('apakšējā malā') : uiText('uz apakšējās skalas')}.`;
    else game.msg = uiText`Y nav pareizs. Zilā līnija ir zem objekta — nolasi tās numuru ${st === 1 ? uiText('kreisajā malā') : uiText('uz kreisās skalas')}.`;
    return false;
}
function czAdvance() {
    const current = game, level = czLevel();
    current.got = level + 1; current.found = false; current.inX = ''; current.inY = '';
    try { navigator.vibrate?.(25); } catch { }
    const finish = () => {
        if (game !== current || current.stage !== level + 1) return;
        current.busy = false; current.stage++;
        saveDraft();
        if (subview === 'tutorial' && tutorialKey() === 'game') render();
    };
    if (level === 2 || czReduceMotion()) {
        finish();
        if (level === 2) setTimeout(() => $('tCoord')?.focus?.(), 60);
        return;
    }
    current.busy = true;
    saveDraft();
    render();
    setTimeout(() => {
        if (game !== current || current.stage !== level + 1) return;
        if (subview === 'tutorial' && tutorialKey() === 'game') czZoom(level, finish);
        else finish();
    }, CZ_ZOOM_PAUSE_MS);
}

// ---------- Objekta noteikšanas punkts ----------
// Apzīmējumi un to noteikšanas punkti (pēc nodarbības slaidiem).
const RULE_C = uiText('figūras ģeometriskajā centrā'), RULE_B = uiText('apzīmējuma pamatnes vidū'), RULE_A = uiText('taisnā leņķa virsotnē pie pamatnes'), RULE_L = uiText('apakšējās figūras ģeometriskajā centrā');
const POINT_Q = [
    [uiText('ģeodēziskajam punktam'), RULE_C, 'geo'], [uiText('bākai'), RULE_C, 'baka'], ['bedrei', RULE_C, 'bedre'],
    [uiText('dūmenim'), RULE_B, 'chim'], [uiText('vējdzirnavām'), RULE_B, 'mill'],
    [uiText('atsevišķam kokam'), RULE_A, 'tree'], [uiText('vēja dzinējam'), RULE_A, 'turbine'],
    ['tornim', RULE_L, 'tower'], ['transformatoram', RULE_L, 'trafo'],
];
// Simboli 200×200 laukā; „p” — pareizais punkts.
const SK = 'fill="none" stroke="currentColor" stroke-linejoin="round"';
const SYMBOLS = {
    geo: { p: [100, 117], d: `<path d="M100 50 160 152H40Z" ${SK} stroke-width="9"/><circle cx="100" cy="117" r="6" fill="currentColor"/>` },
    baka: { p: [100, 108], d: `<path d="M100 54l13 38h40l-32 24 12 38-33-23-33 23 12-38-32-24h40z" ${SK} stroke-width="8"/>` },
    bedre: { p: [100, 104], d: `<g class="cz-red"><circle cx="100" cy="104" r="30" ${SK} stroke-width="9"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return `<path d="M${(100 + c * 38).toFixed(1)} ${(104 + s * 38).toFixed(1)}L${(100 + c * 56).toFixed(1)} ${(104 + s * 56).toFixed(1)}" stroke="currentColor" stroke-width="7"/>`; }).join('')}</g>` },
    chim: { p: [100, 166], d: '<path d="M90 48h20v104H90z" fill="currentColor"/><path d="M48 150h104v16H48z" fill="currentColor"/>' },
    mill: { p: [100, 166], d: `<path d="M84 166 95 96h10l11 70Z" ${SK} stroke-width="7"/><path d="M68 46l64 54M132 46l-64 54" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M100 40v30" stroke="currentColor" stroke-width="7"/><path d="M80 166h40" stroke="currentColor" stroke-width="7"/>` },
    tree: { p: [100, 166], d: '<path d="M100 166V44" stroke="currentColor" stroke-width="8"/><path d="M96 166h46" stroke="currentColor" stroke-width="8"/><path d="M78 66l22-16 22 16M78 88l22-16 22 16M78 110l22-16 22 16" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="miter"/>' },
    turbine: { p: [100, 166], d: '<path d="M100 166V72" stroke="currentColor" stroke-width="10"/><path d="M95 166h47" stroke="currentColor" stroke-width="10"/><path d="M70 44l60 50M130 44l-60 50" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>' },
    tower: { p: [100, 150], d: `<circle cx="100" cy="150" r="19" ${SK} stroke-width="8"/><path d="M100 36 86 132h28Z" ${SK} stroke-width="7"/>` },
    trafo: { p: [100, 148], d: '<circle cx="100" cy="148" r="24" fill="currentColor"/><path d="M100 124V100h14V82h-8V66" fill="none" stroke="currentColor" stroke-width="7"/>' },
};
// Precizitāte: pieskārienam jābūt ne tālāk par 12 vienībām (~6 % no simbola lauka) no īstā punkta.
const PT_TOL = 12, PT_NEAR = 26;
const ptDist = () => { const S = SYMBOLS[POINT_Q[coordEx.q][2]]; return game.pt ? Math.hypot(game.pt[0] - S.p[0], game.pt[1] - S.p[1]) : Infinity; };
const pointOk = () => ptDist() <= PT_TOL;
// Norāde, kur var pieskarties: ārpus mērķa, kartes stūrī — roka un teksts.
const tapHint = t => `<div class="cz-taphint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.9-2.6L4.3 15a1.5 1.5 0 0 1 2.4-1.8L9 15"/></svg><span>${t}</span></div>`;
function pointStep() {
    const [what, where, key] = POINT_Q[coordEx.q], S = SYMBOLS[key], hit = game.pt, ok = pointOk();
    return uiText`<div class="cz"><div class="cz-head"><div class="cz-pips"><span class="cz-pip ${ok ? 'done' : 'now'}"></span></div><h2>Noteikšanas punkts</h2><p>Koordinātes nosaka vienam konkrētam apzīmējuma punktam. Pieskaries punktam, no kura nosaka koordinātes <b>${E(what)}</b>.</p></div>` +
        uiText`<div class="cz-stage cz-sym"><svg viewBox="0 0 200 200" class="cz-map" data-cg="symbol" role="img" aria-label="Topogrāfiskais apzīmējums"><rect width="200" height="200" class="cz-bg"/><g class="cz-symbol" pointer-events="none">${S.d}</g>${hit && !ok && game.ptTries >= 2 ? `<circle cx="${S.p[0]}" cy="${S.p[1]}" r="${PT_TOL}" class="cz-hintdot" pointer-events="none"/>` : ''}${hit ? (ok ? `<g class="cz-snap" pointer-events="none"><path d="M${S.p[0] - 16} ${S.p[1]}h32M${S.p[0]} ${S.p[1] - 16}v32"/><circle cx="${S.p[0]}" cy="${S.p[1]}" r="6" class="cz-tap ok"/></g>` : `<circle cx="${hit[0]}" cy="${hit[1]}" r="7" class="cz-tap bad" pointer-events="none"/>`) : ''}</svg>${hit ? '' : tapHint(uiText('Pieskaries apzīmējuma punktam'))}</div>` +
        (ok ? uiText`<div class="cz-msg ok" role="status">Pareizi — ${E(what)} koordinātes nosaka ${E(where)}.</div>` : hit ? `<div class="cz-msg" role="alert">${game.ptTries >= 2 ? uiText('Pareizā vieta iezīmēta — ') + E(where) + uiText('. Pieskaries tieši tai.') : ptDist() <= PT_NEAR ? uiText('Tuvu, bet ne precīzi. Koordinātes nosaka vienam punktam — pieskaries tieši tam.') : uiText('Nav pareizi. Padomā par apzīmējuma formu un mēģini vēlreiz.')}</div>` : '') + '</div>';
}

// ---------- Notikumi ----------
function czPoint(svg, ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerdown', ev => {
        if (page !== 'student' || subview !== 'tutorial') return;
        const t = ev.target; if (!t?.closest) return;
        const sym = t.closest('svg[data-cg="symbol"]');
        if (sym) { const p = czPoint(sym, ev); game.pt = [Math.round(p.x), Math.round(p.y)]; if (!pointOk()) game.ptTries = (game.ptTries || 0) + 1; else try { navigator.vibrate?.(25); } catch { } saveDraft(); render(); return; }
        const cell = t.closest('svg rect[data-cell]'); if (!cell || game.busy || game.stage > 3) return;
        ev.preventDefault();
        const [i, j] = cell.dataset.cell.split(',').map(Number);
        if (gameTap(i, j)) { try { navigator.vibrate?.(20); } catch { } saveDraft(); render(); setTimeout(() => $('czX')?.focus?.(), 80); }
        else { try { navigator.vibrate?.([30, 40, 30]); } catch { } render(); }
    });
}

// ---------- Pamācības integrācija ----------
function coordStep(k) { return k === 'game' ? gameStep() : k === 'point' ? pointStep() : ''; }
function coordCheck(k) {
    if (k === 'game') { if (game.stage < 4) return uiText('Vispirms atrodi objektu visos trīs tuvinājumos.'); if (tutorialCoord === coordAnswer('c8')) return ''; return coordFeedback('c8', tutorialCoord); }
    if (k === 'point') return pointOk() ? '' : uiText('Pieskaries pareizajai apzīmējuma vietai.');
    return '';
}
// Atrisina pašreizējo soli (testiem).
function gameSolve(k) { if (k === 'game') { game.stage = 4; game.got = 3; tutorialCoord = coordAnswer('c8'); } if (k === 'point') game.pt = SYMBOLS[POINT_Q[coordEx.q][2]].p.slice(); }

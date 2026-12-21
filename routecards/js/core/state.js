const $ = id => document.getElementById(id), E = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), cp = x => JSON.parse(JSON.stringify(x));
const VERSION = '5.12.12';
// Rīka un izstrādātāja informācija (rāda kājenē un sadaļā „Par rīku”).
const APP = { name: 'RouteCards', developer: 'cadet.lv', url: 'https://cadet.lv', email: 'cadet.latvia@gmail.com' };
// Atzīmju skala: minimālais procents atzīmei 1…10 (nodarbību vadītājs var mainīt).
const defaultGrades = () => [0, 10, 20, 33, 45, 55, 65, 75, 85, 95];
const COORD_DIGITS = [4, 6, 8, 10, 12];
const coordinateDigits = value => COORD_DIGITS.includes(value) ? value : 8;
const isCoordinateField = key => key === 'from' || key === 'to';
const validCoordinate = (value, digits) => value.length === digits && /^\d+$/.test(value);
const digitLabel = digits => uiLanguage === 'en' ? `${digits} digits` : `${digits} cipari`;
const fields = [['from', uiText('Koordinātes no')], ['to', uiText('Koordinātes uz')], ['angle', uiText('Direkcijas leņķis')], ['distance', uiText('Attālums (metri)')], ['legend', uiText('Leģenda')], ['notes', uiText('Piezīmes')], ['mark', uiText('Marķējums punktā')]];
const blankLeg = (from = '') => ({ from, to: '', angle: '', distance: '', legend: '', notes: '', mark: '', over: {} });
const defaultCfg = () => ({ coordDigits: 8, x: 2, y: 2, angle: 2, scale: 25000, mm: 1, dmode: 'scale', meters: 25, strict: true, alarm: true, coordReview: true, allowCalculator: true, showPaperCard: true, revealLimit: null, editLimit: null, leaveLimit: 3, limit: 0, prep: 3, instructors: [], gradeOff: {}, grades: defaultGrades(), gradeMode: 'apguve', levels: { ap: 80, da: 50 }, points: Object.fromEntries(fields.map(([k]) => [k, 1])), nearCredit: 100 });
const defaultGraded = () => ({ from: true, to: true, angle: true, distance: true, legend: false, notes: false, mark: false });
const defaultGiven = () => Object.fromEntries(fields.map(([k]) => [k, false]));
// Parauga maršruts izmēģināšanai (sintētiski dati).
function sampleRefs(digits = 8) {
    const half = digits / 2;
    const pts = ['02158932', '02318901', '02428913', '02508926', '02608941', '02568957', '02408960', '02298955', '02108949', '02038940', '02098930', '02158932']
        .map(p => [p.slice(0, 4), p.slice(4)].map(axis => axis.slice(0, half).padEnd(half, '0')).join(''));
    const legends = [uiText('Ceļa krustojums'), uiText('Takas līkums'), uiText('Grāvis'), 'Koks', uiText('Pļavas stūris'), uiText('Meža mala'), 'Taku krustojums', uiText('Tiltiņš'), uiText('Ceļa līkums'), 'Laukuma mala', uiText('Finišs')];
    return pts.slice(1).map((p, i) => ({ from: pts[i], to: p, angle: String(i === 0 ? 341 : (i * 37 + 15) % 360), distance: String(100 + i * 25), legend: legends[i], notes: '', mark: 'RC' + (i + 1), over: {} }));
}
let refs = [blankLeg(), blankLeg(), blankLeg()];
let cfg = defaultCfg();
let title = uiText('Maršruta kartīte'), group = '', school = '', given = defaultGiven(), graded = defaultGraded();
let tutorialStep = 0, tutorialDone = false, tutorialHelp = false, tutorialReturn = 'form', tutorialCoord = '', tutorialAngle = '', tutorialDistance = '', tutorialChoice = '', tutorialAgree = false, tutorialCalcOpened = false, tutorialError = '';
let violationCount = 0, incident = null, incidentLink = "", incidents = [], permissions = [], selectedPermission = null, permissionToken = '', signPrivate = null, unlockToken = "", selectedIncident = null, resumedAttempt = '';
// Nodarbību vadītāja „Izglītojamā skata” ierīces simulācija (iframe ar ?preview=1): izglītojamā izskats, nodarbību vadītāja testa loģika, nekas netiek saglabāts.
const previewMode = typeof location !== 'undefined' && /[?&]preview=1(&|$)/.test(location.search || '');
const realPreview = previewMode && /[?&]real=1(?:&|$)/.test(location.search);
const canSkipPractice = previewMode && !realPreview;
const phoneSimulation = previewMode && /[?&]demo=1(&|$)/.test(location.search || '');
const simulatedDevice = previewMode ? location.search.match(/[?&]d=(phone|desktop)(?:&|$)/)?.[1] : undefined;
const learnerDesktopLayout = () => simulatedDevice === 'desktop' ||
    (simulatedDevice !== 'phone' && typeof innerWidth !== 'undefined' && innerWidth >= 760 &&
        !window.matchMedia?.('(hover:none) and (pointer:coarse)')?.matches);
// Prezentācijas logs (projektoram): tikai QR un laiks; seko nodarbību vadītāja logam caur localStorage, pats neko nesaglabā.
const presentWin = typeof location !== 'undefined' && /[?&]present=1(&|$)/.test(location.search || '');
let page = 'home', subview = 'form', notice = '', step = 0, name = '', studentGroup = '', studentSchool = '', studentIns = '', insOther = false, attempt = '', lockedUntil = 0, events = [], unlockCode = '', rowIndex = 0, active = 0, answers = [], subs = [], publicTask = null, encPrivate = null, packetLink = '', assignmentLink = '', transfer = '', standalone = false, qrText = '', qrRender = false, qrLabel = '', importText = '', base = location.protocol === 'http:' || location.protocol === 'https:' ? location.href.split('#')[0].split('?')[0] : '', camera = null, confirmAction = '';
// Laika limits izglītojamajam: sākuma laiks, papildlaiks (bloķējuma ilgums), bloķējuma sākums.
let startedAt = 0, timeExtra = 0, lockStart = 0, timeUpLogged = false, presentMode = false;
// Iziešanas no darba lapas skaits un pēdējās paslēpšanas laiks.
let leaveCount = 0, hiddenAt = 0;
// Paziņojuma tonis: '' (labi), 'warn' (brīdinājums), 'bad' (kļūda).
let noticeTone = '';
// 72 bitu nejaušs identifikators (12 simboli) — īsāki QR kodi nekā ar UUID.
const id = () => { const b = crypto.getRandomValues(new Uint8Array(9)); let x = ''; for (const c of b) x += String.fromCharCode(c); return btoa(x).replace(/\+/g, '-').replace(/\//g, '_'); };
// Punktu nosaukumi (6.7): noklusējums S, KP1 … F; nodarbību vadītājs var izvēlēties A, B, C…, 1, 2, 3… vai savus.
const PT_MODES = [['kp', 'S, KP1, KP2 … F'], ['abc', 'A, B, C …'], ['num', '1, 2, 3 …'], ['custom', 'Savi nosaukumi']];
function ptGen(mode, n, custom = '') {
    const m = n + 1, def = j => j === 0 ? 'S' : j === n ? 'F' : 'KP' + j;
    if (mode === 'abc') return Array.from({ length: m }, (_, j) => j < 26 ? String.fromCharCode(65 + j) : 'A' + String.fromCharCode(65 + j - 26));
    if (mode === 'num') return Array.from({ length: m }, (_, j) => String(j + 1));
    if (mode === 'custom') { const c = String(custom).split(/[,;\n]+/).map(x => x.trim().slice(0, 10)); return Array.from({ length: m }, (_, j) => c[j] || def(j)); }
    return Array.from({ length: m }, (_, j) => def(j));
}
// Pašreizējie nosaukumi: izglītojamajam — no uzdevuma QR; nodarbību vadītājam — no kartītes iestatījumiem.
function ptNames(n, pts) {
    if (!Array.isArray(pts)) { try { pts = (standalone || previewMode) ? task().pts : (cfg.ptMode && cfg.ptMode !== 'kp' ? ptGen(cfg.ptMode, n, cfg.ptCustom) : null); } catch { pts = null; } }
    const d = ptGen('kp', n); return Array.isArray(pts) ? d.map((x, j) => String(pts[j] ?? '').trim().slice(0, 10) || x) : d;
}
const ptShort = p => String(p).replace(/^KP(?=\d)/, '');
const seg = (i, n = refs.length, pts) => { const p = ptNames(n, pts); return p[i] + ' → ' + p[i + 1]; };
const signed = n => n > 0 ? '+' + n : String(n);
const dt = () => new Date().toLocaleString('lv-LV');

// QR zīmēšana un nolasīšana. Nolasīšana: BarcodeDetector, ja pārlūks to atbalsta, citādi jsQR (ielādē tikai pēc vajadzības).
function drawQR(text, canvas, size = 0) {
    const q = new QRlib.QRCode(-1, QRlib.L); q.addData(text); q.make();
    const n = q.getModuleCount(), side = n + 8;
    const scale = size ? Math.max(1, Math.floor(size / side)) : Math.max(4, Math.ceil(480 / side));
    canvas.width = canvas.height = Math.max(size, side * scale);
    const inset = Math.floor((canvas.width - n * scale) / 2);
    let c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect(inset + x * scale, inset + y * scale, scale, scale);
}
function qrCanvas() {
    return uiText('<div class="qr"><canvas id="qrcanvas" aria-label="QR kods"></canvas></div>');
}

// Dalītais QR (6.21): garu izglītojamā kodu (iesniegums, incidents, pieprasījums) rāda pa daļām, kas mainās pašas.
// Daļa: „RCS1:<kontrolsumma>:<nr>:<kopā>:<teksts>”. Skeneris savāc daļas jebkurā secībā un saliek kopā; kontrolsumma neļauj sajaukt dažādus kodus.
const QR_SPLIT_AT = 600, QR_SPLIT_CHUNK = 400, QR_SPLIT_MS = 800, QR_SPLIT_MAX = 20;
function qrSum(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
function qrFrames(text) {
    if (!text || text.length <= QR_SPLIT_AT) return [text];
    const n = Math.min(QR_SPLIT_MAX, Math.ceil(text.length / QR_SPLIT_CHUNK)), size = Math.ceil(text.length / n), key = qrSum(text);
    return Array.from({ length: n }, (_, i) => `RCS1:${key}:${i + 1}:${n}:${text.slice(i * size, (i + 1) * size)}`);
}
const qrSplitIn = new Map(), qrSplitDone = new Set();
function takeSplitPart(value) {
    const m = /^RCS1:([0-9a-z]{1,8}):(\d{1,2}):(\d{1,2}):(.+)$/s.exec(String(value).trim());
    if (!m) return null;
    const [, key, i, n] = m, part = m[4], idx = +i, total = +n;
    if (total < 2 || total > QR_SPLIT_MAX || idx < 1 || idx > total) return null;
    if (qrSplitDone.has(key)) return { dup: true };
    let e = qrSplitIn.get(key);
    if (!e || e.n !== total) qrSplitIn.set(key, e = { n: total, parts: Array(total).fill(null) });
    e.parts[idx - 1] = part;
    const got = e.parts.filter(x => x !== null).length;
    if (got < total) return { got, n: total };
    const joined = e.parts.join('');
    qrSplitIn.delete(key);
    if (qrSum(joined) !== key) return { bad: true };
    qrSplitDone.add(key);
    return { done: true, value: joined, n: total };
}
// Izglītojamā ekrānā daļas mainās pašas.
let qrSplitTimer = null, qrSplitI = 0, qrSplitText = '';
function drawStudentQR(text, canvas) {
    const frames = qrFrames(text);
    if (text !== qrSplitText) { qrSplitText = text; qrSplitI = 0; }
    clearInterval(qrSplitTimer); qrSplitTimer = null;
    drawQR(frames[qrSplitI % frames.length], canvas);
    if (frames.length < 2) return;
    canvas.closest('.qr')?.insertAdjacentHTML('afterend', uiText`<p class="qr-part" id="qrPart" aria-live="off">Daļa <b id="qrPartN">${qrSplitI % frames.length + 1}</b> no ${frames.length} — turi telefonu pret kameru, daļas mainās pašas</p>`);
    qrSplitTimer = setInterval(() => {
        const c = $('qrcanvas');
        if (!c || !c.isConnected) { clearInterval(qrSplitTimer); qrSplitTimer = null; return; }
        qrSplitI = (qrSplitI + 1) % frames.length;
        try { drawQR(frames[qrSplitI], c); } catch { }
        const label = $('qrPartN'); if (label) label.textContent = qrSplitI + 1;
    }, QR_SPLIT_MS);
}

let jsQRLoading = null;
function loadJsQR() {
    if (window.jsQR) return Promise.resolve();
    return jsQRLoading ||= new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = 'js/vendor/jsQR.js'; s.onload = res;
        s.onerror = () => { jsQRLoading = null; rej(Error('QR lasītāju neizdevās ielādēt. Pārbaudi interneta savienojumu.')); };
        document.head.append(s);
    });
}
async function makeDetector() {
    if ('BarcodeDetector' in window) {
        try {
            const f = BarcodeDetector.getSupportedFormats ? await BarcodeDetector.getSupportedFormats() : ['qr_code'];
            if (f.includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return async src => (await d.detect(src))[0]?.rawValue || ''; }
        } catch { }
    }
    await loadJsQR();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let flip = false;
    // Video: pārmaiņus centra izgriezums (≤640 px) un viss kadrs (≤960 px) — ātri arī vājos telefonos.
    // Attēla fails: viss kadrs līdz 1600 px un abas krāsu inversijas.
    return async (src, { live = false } = {}) => {
        const w = src.videoWidth || src.width, h = src.videoHeight || src.height; if (!w || !h) return '';
        let sx = 0, sy = 0, sw = w, sh = h, max = 1600;
        if (live) { flip = !flip; if (flip) { const q = Math.min(w, h) * 0.9; sx = (w - q) / 2; sy = (h - q) / 2; sw = sh = q; max = 640; } else max = 960; }
        const sc = Math.min(1, max / Math.max(sw, sh)); cv.width = Math.round(sw * sc); cv.height = Math.round(sh * sc);
        cx.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        const img = cx.getImageData(0, 0, cv.width, cv.height);
        return window.jsQR(img.data, img.width, img.height, { inversionAttempts: live && flip ? 'dontInvert' : 'attemptBoth' })?.data || '';
    };
}
// Atver kameru elementā box. onCode izsauc katram jaunam kodam. Atgriež apturēšanas funkciju.
async function startScanner(box, onCode, { signal, onEnd, onUnread } = {}) {
    // iPhone: skaņa (trauksme, sagatavotie skaņas elementi) var pārtraukt kameru — pirms kameras to apklusina.
    stopAlarm();
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch { }
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Kamera nav pieejama. Lapai jābūt atvērtai caur HTTPS, un pārlūkam jāatļauj kamera.');
    // Atļauju pieprasa pašā klikšķī, pirms QR lasītāja asinhronās ielādes.
    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
        const message = {
            NotAllowedError: uiText('Atļauj šai vietnei izmantot kameru pārlūka vai ierīces iestatījumos un spied „Atsākt”.'),
            NotReadableError: uiText('Kameru nevar ieslēgt. Aizver citas lietotnes, kas izmanto kameru, un spied „Atsākt”.'),
            NotFoundError: uiText('Pārlūks neatrada kameru.')
        };
        throw Error(message[e.name] || uiText('Kameru neizdevās ieslēgt. Spied „Atsākt”.'));
    }
    const video = document.createElement('video');
    video.playsInline = true;
    video.defaultMuted = video.muted = true;
    video.autoplay = true;
    let stopped = false, last = '', lastAt = 0, unreadAt = Date.now();
    const stop = () => {
        if (stopped) return;
        stopped = true;
        signal?.removeEventListener('abort', stop);
        stream.getTracks().forEach(t => t.stop());
        video.srcObject = null;
        video.remove();
    };
    if (signal?.aborted || !box.isConnected) { stop(); return stop; }
    signal?.addEventListener('abort', stop, { once: true });
    // Ja sistēma kameru pārtrauc (zvans, cita lietotne, skaņa), paziņo, nevis klusi aizver.
    const interrupted = () => { if (!stopped) { stop(); onEnd?.(); } };
    stream.getVideoTracks().forEach(t => t.addEventListener('ended', interrupted));
    box.hidden = false; box.prepend(video); video.srcObject = stream;
    let detect, timer;
    try {
        const unavailable = () => Error(uiText('Kameras attēlu neizdevās parādīt. Spied „Atsākt”.'));
        const playback = video.play().catch(() => { throw unavailable(); });
        const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(unavailable()), 8000); });
        [detect] = await Promise.race([Promise.all([makeDetector(), playback]), timeout]);
    } catch (e) {
        stop();
        throw e;
    } finally { clearTimeout(timer); }
    if (stopped) return stop;
    video.addEventListener('pause', interrupted);
    // Nākamais kadrs tiek apstrādāts tikai pēc iepriekšējā: lēnā ierīcē pauze aug, un lapa neiesalst.
    const loop = async () => {
        if (stopped) return;
        if (!video.isConnected) { stop(); return; }
        let wait = 120;
        if (video.readyState >= 2 && !document.hidden) {
            const t0 = performance.now();
            let v = ''; try { v = await detect(video, { live: true }); } catch { }
            if (stopped || !video.isConnected) { stop(); return; }
            wait = Math.min(300, Math.max(60, performance.now() - t0));
            if (v) unreadAt = Date.now();
            else if (onUnread && unreadAt && Date.now() - unreadAt >= 6000) { unreadAt = 0; onUnread(); }
            if (v && !(v === last && Date.now() - lastAt < 3000)) {
                last = v; lastAt = Date.now();
                try { await onCode(v); } catch { }
            }
        }
        setTimeout(loop, wait);
    };
    loop();
    stop.track = stream.getVideoTracks()[0];
    return stop;
}
async function decodeImageFile(file) {
    const detect = await makeDetector(), bm = await createImageBitmap(file);
    const v = await detect(bm); if (!v) throw Error('Attēlā QR kods nav atrasts.'); return v;
}
function beep(ok = true) {
    if (typeof workspace !== 'undefined' && profile().sound === false && page !== 'student') { try { navigator.vibrate?.(ok ? 60 : [60, 60, 60]); } catch { } return; }
    try { navigator.vibrate?.(ok ? 60 : [60, 60, 60]); } catch { }
    try {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        beep.ctx ||= new A(); const c = beep.ctx, o = c.createOscillator(), g = c.createGain();
        o.frequency.value = ok ? 1046 : 330; g.gain.value = 0.08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (ok ? 0.12 : 0.3));
    } catch { }
}

// Izglītojamajam atbloķēšanas un rezultāta kodi izmanto to pašu skenera logu.
function stopUnlockCamera() {
    if (scanOv?.mode === 'unlock') closeScanOverlay(false);
}
async function scanUnlockCamera() {
    const receipt = receiptReturnOpen && subview === 'sent' ? completionView : null;
    if (scanOv || (!receipt?.returnInfo && !alarmLocked())) return;
    await openScanOverlay({
        mode: 'unlock',
        title: uiText('Skenēt nodarbību vadītāja QR'),
        hint: receipt ? uiText('Ietver atļaujas QR rāmī') : uiText('Ietver atbloķēšanas QR rāmī'),
        cameraHelp: uiText('Noskenē nodarbību vadītāja QR ar telefona kameru un atver saiti tajā pašā pārlūkā.'),
        onCode: async value => {
            const overlay = scanOv;
            try {
                const code = extract(value, 'unlock');
                if (receipt) await reopenReceipt(code, receipt);
                else await verifyUnlock(code);
            }
            catch (e) { if (scanOv === overlay) scanFlash('bad', receipt ? uiText('Atļauju nevar izmantot') : uiText('Darbu nevar atbloķēt'), e.message); return; }
            render();
        },
        onClose: () => { if (alarmLocked()) setTimeout(startAlarm, 400); }
    });
}

// Pilnekrāna skeneris (ārpus #app — render() to neaizver).
let scanStop = null, scanLog = [], scanLogId = 0, scanOv = null;
function stopScan() { try { scanStop?.(); } catch { } scanStop = null; }
const SC_ICON = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', bad: '<path d="M6 6l12 12M18 6L6 18"/>', warn: '<path d="M12 5v9M12 18.5v.5"/>', info: '<path d="M12 11v7M12 6.5V7"/>' };
function scanState(tone, text) {
    const el = $('scState'); if (!el) return;
    el.className = 'sc-state ' + (tone || '');
    scanOv?.el.classList.toggle('sc-camera-live', tone === 'live');
    $('scStateTxt').textContent = uiMessage(text);
}
function scanFlash(tone, head, sub = '') {
    if (!scanOv) return;
    const f = $('scFlash'), st = scanOv.el.querySelector('.sc-stage');
    f.innerHTML = `<div class="sc-badge ${tone}"><svg viewBox="0 0 24 24" aria-hidden="true">${SC_ICON[tone] || SC_ICON.info}</svg></div><b>${E(uiMessage(head))}</b>${sub ? `<span>${E(uiMessage(sub))}</span>` : ''}`;
    f.className = 'sc-flash ' + tone; f.hidden = false; void f.offsetWidth; f.classList.add('on');
    st.dataset.hit = tone; clearTimeout(scanOv.ft);
    scanOv.ft = setTimeout(() => { if (!scanOv) return; f.classList.remove('on'); delete st.dataset.hit; }, tone === 'ok' ? 1600 : 2400);
    const l = $('scList'); if (l) { l.insertAdjacentHTML('afterbegin', `<div class="sc-item ${tone}"><i></i><b>${E(uiMessage(head))}</b><span>${E(uiMessage(sub))}</span></div>`); while (l.children.length > 20) l.lastChild.remove(); }
}
// Jautājums skenera vidū (skenēšana gaida atbildi). Atgriež true/false.
function scanAsk(tone, head, sub, yes, no) {
    return new Promise(res => {
        if (!scanOv) return res(false);
        clearTimeout(scanOv.ft); $('scFlash').classList.remove('on');
        const st = scanOv.el.querySelector('.sc-stage'), box = document.createElement('div');
        box.className = 'sc-ask'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-live', 'assertive');
        box.innerHTML = `<div class="sc-badge ${tone}"><svg viewBox="0 0 24 24" aria-hidden="true">${SC_ICON[tone] || SC_ICON.info}</svg></div><b>${E(uiMessage(head))}</b><span>${E(uiMessage(sub))}</span><div class="sc-ask-btns"><button type="button" class="sc-tool" data-ask="0">${E(no)}</button><button type="button" class="sc-tool sc-yes" data-ask="1">${E(yes)}</button></div>`;
        st.dataset.hit = tone; st.append(box); box.querySelector('[data-ask="0"]').focus();
        const done = v => { box.remove(); delete st.dataset.hit; scanOv && (scanOv.ask = null); res(v); };
        box.addEventListener('click', e => { const a = e.target.closest('[data-ask]')?.dataset.ask; if (a) done(a === '1'); });
        scanOv.ask = done;
    });
}
function scanCount(n) { const c = $('scCount'); if (c) { c.hidden = !n; c.textContent = uiText`Saņemti: ${n}`; } }
function scanProgress(got, n) { const p = $('scProg'); if (!p) return; p.hidden = !n; p.firstChild.style.width = (n ? Math.round(got / n * 100) : 0) + '%'; }
async function scanCamera() {
    const overlay = scanOv;
    if (!overlay) return;
    overlay.camera?.abort();
    const session = new AbortController();
    overlay.camera = session;
    const activeCamera = () => scanOv === overlay && overlay.camera === session;
    $('scRestart').hidden = true; $('scTorch').hidden = true; $('scTorch').setAttribute('aria-pressed', false);
    overlay.torch = false;
    scanState('', uiText('Ieslēdz kameru…'));
    try {
        stopScan();
        const stop = await startScanner($('scVideo'), v => {
            if (!activeCamera()) return;
            scanState('live', overlay.hint);
            return overlay.onCode(v);
        }, {
            signal: session.signal,
            onUnread: () => {
                if (activeCamera()) scanState('live', uiText('Ietver visu QR un tā baltās malas rāmī. Pamēģini attālināt kameru un novērst atspīdumu.'));
            },
            onEnd: () => {
                if (!activeCamera()) return;
                overlay.camera = null; scanStop = null;
                logDiagnostic('scanner', 'interrupted', { mode: overlay.mode });
                scanState('bad', uiText('Kamera tika apturēta — spied „Atsākt”.'));
                $('scRestart').hidden = false; $('scTorch').hidden = true;
            }
        });
        if (!activeCamera()) { stop(); return; }
        scanStop = stop; scanState('live', overlay.hint);
        logDiagnostic('scanner', 'started', { mode: overlay.mode });
        try { $('scTorch').hidden = !stop.track?.getCapabilities?.().torch; } catch { }
    } catch (e) {
        if (!activeCamera()) return;
        logDiagnostic(overlay.mode === 'unlock' ? 'unlock' : 'scanner', 'camera_unavailable', { mode: overlay.mode });
        scanState('bad', [e.message || uiText('Kamera nav pieejama.'), overlay.cameraHelp].filter(Boolean).join(' '));
        $('scRestart').hidden = false;
    }
}
async function openScanOverlay({ mode = 'instructor', title, hint, cameraHelp, onCode, onClose }) {
    if (scanOv) return;
    const el = document.createElement('div'), label = mode === 'instructor' ? "Cards" : 'Write';
    el.id = 'scanner'; el.className = 'sc-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
    el.innerHTML = uiText`<header class="sc-top">
<div class="sc-ttl">${routeFamily.brandIcon("Route" + label)}<div class="sc-heading"><b>Route<span>${label}</span></b>
<div class="sc-context"><small>${E(title)}</small><span class="sc-count" id="scCount" hidden></span></div></div></div>
<button type="button" class="sc-close" data-sc="close">Beigt</button></header>
<div class="sc-stage"><div class="sc-video" id="scVideo"></div><div class="sc-aim" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="sc-beam"></b></div><div class="sc-flash" id="scFlash" hidden role="status" aria-live="assertive"></div></div>
<footer class="sc-foot"><div class="sc-prog" id="scProg" hidden><i></i></div><div class="sc-bar"><div class="sc-state" id="scState" role="status"><span class="sc-dot"></span><span id="scStateTxt"></span></div><button type="button" class="sc-tool" data-sc="restart" id="scRestart" hidden>Atsākt</button><button type="button" class="sc-tool" data-sc="torch" id="scTorch" hidden aria-pressed="false">Lukturis</button></div><div class="sc-list" id="scList"></div></footer>`;
    document.body.append(el); document.body.classList.add('scan-open');
    const overlay = { el, mode, hint, cameraHelp, onCode, onClose, torch: false };
    scanOv = overlay;
    logDiagnostic('scanner', 'opened', { mode });
    el.addEventListener('click', async e => {
        const a = e.target.closest('[data-sc]')?.dataset.sc;
        if (a === 'close') closeScanOverlay();
        if (a === 'restart') scanCamera();
        if (a === 'torch') { const t = scanStop?.track; if (!t) return; try { overlay.torch = !overlay.torch; await t.applyConstraints({ advanced: [{ torch: overlay.torch }] }); e.target.setAttribute('aria-pressed', overlay.torch); } catch { } }
    });
    el.querySelector('.sc-close').focus();
    const camera = scanCamera();
    try {
        const wake = await navigator.wakeLock?.request('screen');
        if (scanOv === overlay) overlay.wake = wake;
        else await wake?.release();
    } catch { }
    await camera;
}
function closeScanOverlay(rerender = true) {
    if (!scanOv) return;
    const o = scanOv; try { o.ask?.(false); } catch { } scanOv = null; o.camera?.abort(); stopScan(); clearTimeout(o.ft);
    try { o.wake?.release(); } catch { }
    o.el.remove(); document.body.classList.remove('scan-open');
    logDiagnostic('scanner', 'closed', { mode: o.mode });
    o.onClose?.();
    if (rerender) render();
}
function logScan(text, ok, { taskId, submissionId, incidentId, permissionId } = {}) {
    scanLog.unshift({ id: ++scanLogId, time: new Date().toLocaleTimeString('lv-LV'), text, ok, taskId, submissionId, incidentId, permissionId });
    scanLog = scanLog.slice(0, 50);
    const el = $('scanLog'); if (el) el.innerHTML = scanLogHtml();
}
function scanLogHtml() {
    return scanLog.map(x => {
        const submission = x.submissionId && hasSubmission(x.taskId, x.submissionId)
            ? btn(uiText('Atvērt rezultātu'), 'openScannedResult', x.id, 'sm') +
                confirmBtn(uiText('Dzēst rezultātu'), 'delScanned', x.id, uiText('Jā, dzēst rezultātu')) : '';
        const open = x.incidentId && hasIncident(x.taskId, x.incidentId)
            ? btn(uiText('Atvērt incidentu'), 'openScannedIncident', x.id, 'sm') : '';
        const permission = x.permissionId && findPermission(x.taskId, x.permissionId)
            ? btn(uiText('Atvērt atļaujas pieprasījumu'), 'openScannedPermission', x.id, 'sm') : '';
        return `<div class="scanrow ${x.ok ? 'ok' : 'bad'}">
            <span class="muted">${E(x.time)}</span> ${E(x.text)}
            ${submission || open || permission ? `<div class="row mt-s">${submission}${open}${permission}</div>` : ''}
        </div>`;
    }).join('') || uiText('<p class="muted">Vēl nekas nav noskenēts.</p>');
}
function markText(pct) {
    const { level, grade } = markOf(pct);
    const gradeText = grade === '' ? '' : uiLanguage === 'en' ? `Grade ${grade}` : `${grade} balles`;
    return [level, gradeText].filter(Boolean).join(', ');
}
// Nodarbību vadītāja sērijveida skenēšana: katrs noskenētais iesniegums tiek uzreiz importēts.
async function startBatchScan() {
    let n = 0; const declined = new Set();
    const onCode = async value => {
        if (value.startsWith('RCH1:')) {
            const h = takeHandPart(value); if (!h) return;
            scanProgress(h.got, h.n); scanState('live', uiText`Pārnese no datora: ${h.got} no ${h.n} daļām`);
            if (h.done) { beep(true); page = 'move'; notice = uiText('Visas daļas saņemtas. Ieraksti kodu no datora ekrāna.'); closeScanOverlay(); }
            return;
        }
        if (value.startsWith('RCS1:')) {
            const p = takeSplitPart(value);
            if (!p || p.dup) return;
            if (p.bad) { beep(false); scanFlash('bad', uiText('Daļas nesakrīt'), uiText('Skenē vēlreiz — daļas tiek savāktas no jauna.')); return; }
            if (!p.done) { scanProgress(p.got, p.n); scanState('live', uiText`Iesniegums: ${p.got} no ${p.n} daļām — turi kameru pret ekrānu`); return; }
            scanProgress(0, 0);
            value = p.value;
        }
        if (!value.includes('submit=')) { beep(false); scanFlash('bad', 'Nav iesnieguma QR', uiText('Skenē iesnieguma, incidenta vai atļaujas pieprasījuma QR.')); logScan('Tas nav iesnieguma vai incidenta QR.', false); return; }
        if (declined.has(value)) { logDiagnostic('scanner', 'already_declined'); scanFlash('warn', uiText('Nav pieņemts'), uiText('Šis darbs jānodod citam nodarbību vadītājam.')); return; }
        try {
            let r = await importSubmission(value, { quiet: true, scan: true });
            if (r?.kind === 'forwarded') return;
            if (r.kind === 'otherIns') {
                beep(false);
                const ok = await scanAsk('warn', r.name, uiText`Izvēlējās nodarbību vadītāju „${r.ins}”, nevis tevi (${profileName()}).`, uiText('Pieņemt tomēr'), uiText('Atcelt'));
                if (!ok) { logDiagnostic('scanner', 'other_declined'); declined.add(value); logScan(uiText`✗ ${r.name}: nav pieņemts — izvēlējās „${r.ins}”`, false); scanFlash('info', 'Atcelts', uiText`Lai ${r.name} parāda QR nodarbību vadītājam „${r.ins}”.`); return; }
                r = await importSubmission(value, { quiet: true, acceptOther: true });
            }
            if (r.kind === 'dup') {
                scanFlash('info', r.name, uiText`Jau saņemts uzdevumam „${title}”`);
                logScan(uiText`${r.name}: jau saņemts uzdevumam „${title}”`, true, r);
                return;
            }
            if (r.kind === 'pendingDup') { scanFlash('info', uiText('Gaida apstrādi'), uiText('Šajā ierīcē joprojām nav uzdevuma atslēgu.')); return; }
            beep(true);
            if (r.kind === 'pending') {
                scanFlash('info', uiText('Saglabāts apstrādei'), uiText`Nav uzdevuma atslēgu. Gaida ${pendingList().length}`);
                logScan(uiText('Kods saglabāts šifrēts. Gaida uzdevuma atslēgas.'), false);
                return;
            }
            if (r.kind === 'incident') {
                scanFlash('warn', r.name, `Incidents: ${r.reason}`);
                logScan(`Incidents: ${r.name} · ${r.reason} · ${title}`, true, r);
                return;
            }
            if (r.kind === 'permission') {
                scanFlash('info', r.name, uiText('Labošanas atļaujas pieprasījums saņemts.'));
                logScan(uiText`${r.name}: labošanas atļaujas pieprasījums · ${title}`, true, r);
                return;
            }
            scanCount(++n);
            const mk = markText(r.pct);
            if (r.kind === 'update') { scanFlash('ok', r.name, `Labots darbs: ${r.pct}%${mk ? ', ' + mk : ''}`); logScan(`↻ ${r.name}: labots darbs, ${r.pct}% · ${title}`, true, r); return; }
            scanFlash('ok', r.name, `${r.pct}%${mk ? ', ' + mk : ''}`); logScan(`✓ ${r.name}: ${r.pct}% · ${title}`, true, r);
        } catch (e) { beep(false); scanFlash('bad', uiText('Neizdevās'), e.message); logScan(e.message, false); }
    };
    await openScanOverlay({
        title: uiText('Saņemt izglītojamā QR'),
        hint: uiText('Ietver visu izglītojamā QR rāmī'),
        cameraHelp: uiText('Vari arī aizvērt skeneri un izvēlēties „Nolasīt no attēla”.'),
        onCode
    });
}

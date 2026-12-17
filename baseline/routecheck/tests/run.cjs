// Bez ārējām atkarībām. Darbina īsto projekta JS izolētos, pārlūkam līdzīgos kontekstos (imitēts DOM un localStorage).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
const url = 'https://example.test/RouteCheck/';
let count = 0;
function pass(name) { console.log('PASS ' + name); count++; }
const testAccount = { sub: 'account-a', email: 'vaditajs@example.com' };
const selectionKey = 'routecheck:workspace-selection';
function testSession(data = new Map()) {
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
}
async function makeContext(href = url, storage = new Map(), runtime = {}) {
  const nodes = new Map(), documentListeners = new Map(), windowListeners = new Map();
  const fake = () => ({ style: {}, classList: { toggle() {} }, hidden: false, textContent: '', innerHTML: '', replaceChildren() {}, getContext: () => ({ fillRect() {} }), replaceWith() {} });
  const loc = new URL(href);
  const sandbox = { console, crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, btoa, atob, URL, Blob, Response, CompressionStream, DecompressionStream,
    location: loc, navigator: {}, history: { replaceState() {} },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k), get length() { return storage.size; }, key: i => [...storage.keys()][i] ?? null },
    document: { body: fake(), getElementById(id) { if (id === 'qrcanvas') return null; if (!nodes.has(id)) nodes.set(id, fake()); return nodes.get(id); }, addEventListener(type, handler) { documentListeners.set(type, [...(documentListeners.get(type) || []), handler]); }, createTextNode: x => x, querySelector: () => null, querySelectorAll: () => [], documentElement: { dataset: {} } },
    window: { addEventListener(type, handler) { windowListeners.set(type, [...(windowListeners.get(type) || []), handler]); } }, requestAnimationFrame() {}, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {} };
  if (!runtime.entry && !runtime.globals?.sessionStorage) {
    sandbox.sessionStorage = testSession();
    sandbox.sessionStorage.setItem(selectionKey, JSON.stringify({ chosen: true, account: runtime.account || null }));
  }
  if (runtime.visible) sandbox.document.visibilityState = 'visible';
  const ctx = vm.createContext(Object.assign(sandbox, runtime.globals));
  for (const f of scripts) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  await vm.runInContext('appReady', ctx);
  return { run: s => vm.runInContext(s, ctx), ctx, storage, documentListeners, windowListeners };
}
const qrVersion = (run, data) => { const n = run(`(()=>{let q=new QRlib.QRCode(-1,QRlib.L);q.addData(${JSON.stringify(data)});q.make();return q.getModuleCount()})()`); return (n - 17) / 4; };
async function student(taskLink, storage) {
  const c = await makeContext(taskLink, storage), s = c.run;
  s("for (let i = 0; i < 20 && !tutorialDone; i++) { tutorialSolve(); tutorialNext(); } studentSchool ||= 'Testa skola';");
  return c;
}
(async () => {
  {
    const source = await makeContext(), S = source.run;
    S("refs=sampleRefs().slice(0,3);title='Atslēgu pārbaude'");
    await S('publish(true)');
    const complete = JSON.parse(S('backupJSON()'));
    const record = complete.workspace.tasks[complete.workspace.activeId];
    const packet = await S(`encryptPacket({ task:publicTask.id, id:'test-attempt', name:'Testa Persona', a:refs.map(r=>fields.map(([k])=>r[k] || '')) })`);
    const damaged = JSON.parse(JSON.stringify(complete.workspace));
    const broken = damaged.tasks[damaged.activeId];
    damaged.tasks[damaged.activeId].keys.encPriv = { kty: 'EC' };
    const collector = await makeContext(url, new Map([['routecheck:v4:workspace',JSON.stringify(damaged)]])), C = collector.run;
    assert.equal(C('page'), 'home');
    assert.equal(C('encPrivate'), null);
    assert.ok(C('signPrivate'));
    collector.ctx.packet = packet;
    assert.equal((await C('importSubmission(packet,{quiet:true})')).kind,'pending');
    const wrong = JSON.parse(JSON.stringify(complete));
    wrong.workspace.tasks[wrong.workspace.activeId].keys = await S('newTaskKeys()');
    collector.ctx.wrong = JSON.stringify(wrong);
    await C('importBackup(wrong)');
    assert.equal(C('encPrivate'), null);
    assert.equal(C('pendingList().length'), 1);
    collector.ctx.complete = JSON.stringify(complete);
    await C('importBackup(complete)');
    await C('retryPendingOnReceive()');
    assert.equal(C('publicTask.id'), record.published.id);
    assert.equal(C('pendingList().length'), 0);
    assert.equal(C('subs[0].name'), 'Testa Persona');
    delete broken.keys.signPriv;
    broken.keys.encPriv = record.keys.encPriv;
    const noSign = await makeContext(url, new Map([['routecheck:v4:workspace',JSON.stringify(damaged)]]));
    noSign.ctx.packet = packet;
    assert.equal(noSign.run('signPrivate'), null);
    assert.equal((await noSign.run('importSubmission(packet,{quiet:true})')).kind,'submission');
    pass('a partial key record keeps the workspace available, restores only matching keys and recovers queued submissions');
  }
  {
    const coach = await makeContext(), C = coach.run;
    C("refs=sampleRefs().slice(0,3);title='Privāta testa kartīte'");
    await C('publish(true)');
    const cardId = C('workspace.activeId'), taskId = C('publicTask.id');
    const packet = await C("encryptPacket({id:id(),task:publicTask.id,name:'Privāta testa persona',a:refs.map(r=>fields.map(([k])=>r[k]||''))})");
    coach.ctx.packet = packet;
    C("keepPending(extract(packet,'submit'))");
    const before = C('localStorage.getItem(WS_KEY)');
    const snapshot = await C('collectDiagnosticReport()');
    const row = snapshot.cards.find(x=>x.cardId===cardId);
    assert.equal(snapshot.activeCardId,cardId);
    assert.equal(row.taskId,taskId);
    assert.equal(row.keys.decrypt.status,'usable');
    assert.equal(row.keys.decrypt.publishedRef,row.keys.decrypt.privatePublicRef);
    assert.equal(snapshot.pending[0].status,'decryptable');
    assert.equal(snapshot.pending[0].taskId,taskId);
    assert.equal(C('pendingList().length'),1);
    assert.equal(C('subs.length'),0);
    assert.equal(C('localStorage.getItem(WS_KEY)'),before);
    C('delete activeKeys.encPriv');
    const missing = await C('collectDiagnosticReport()');
    assert.equal(missing.cards[0].keys.decrypt.status,'missing');
    assert.equal(missing.cards[0].persistedKeys.decrypt,'usable');
    assert.equal(missing.pending[0].status,'no_decrypting_key');
    C("activeKeys.encPriv = {kty:'EC',d:'broken'}");
    assert.equal((await C('collectDiagnosticReport()')).cards[0].keys.decrypt.status,'invalid');
    await C('newTaskKeys().then(keys => { activeKeys.encPriv = keys.encPriv; })');
    assert.equal((await C('collectDiagnosticReport()')).cards[0].keys.decrypt.status,'mismatch');
    const serialized = JSON.stringify(snapshot);
    for (const secret of [packet,'Privāta testa persona','Privāta testa kartīte',C('publicTask.ek')]) assert.ok(!serialized.includes(secret));
    pass('expanded diagnostics verify live and persisted key state and test queued QR without changing the workspace');
  }
  {
    const camera = await makeContext(), C = camera.run;
    camera.ctx.AbortController = AbortController;
    C(`const order = []; let stoppedTracks = 0, allowCamera = false, rejectPlayback = true;
      const box = { isConnected: true, prepend() {} };
      const track = { stop() { stoppedTracks++; }, addEventListener() {} };
      const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
      const video = { isConnected: true, readyState: 0, remove() {}, addEventListener() {},
        async play() { if (rejectPlayback) throw Error('Playback denied'); } };
      document.createElement = () => video;
      navigator.mediaDevices = { async getUserMedia() {
        order.push('permission');
        if (!allowCamera) throw Object.assign(Error('Browser denied permission'), {name:'NotAllowedError'});
        return stream;
      } };
      makeDetector = async () => { order.push('reader'); return async () => ''; };`);
    await assert.rejects(C('startScanner(box, () => {})'), /pārlūka vai ierīces iestatījumos/);
    assert.equal(C('order.join()'), 'permission');
    C('allowCamera = true; order.length = 0');
    const playbackFailure = C('startScanner(box, () => {})');
    assert.equal(C('order.join()'), 'permission');
    await assert.rejects(playbackFailure, /Kameras attēlu neizdevās parādīt/);
    assert.equal(C('order.join()'), 'permission,reader');
    assert.equal(C('stoppedTracks'), 1);
    C('rejectPlayback = false; const controller = new AbortController()');
    const running = await C('startScanner(box, () => {}, {signal: controller.signal})');
    assert.equal(C('video.srcObject === stream'), true);
    C('controller.abort()');
    running();
    assert.equal(C('stoppedTracks'), 2);
    assert.equal(C('video.srcObject'), null);
    pass('scanner requests permission before loading the decoder, reports playback failure and releases the camera on failure or close');
  }
  const instrStore = new Map();
  const t = await makeContext(url, instrStore); const run = t.run;
  assert.equal(run('page'), 'home'); assert.equal(run('Object.keys(workspace.tasks).length'), 1); assert.equal(run('subs.length'), 0); pass('instructor workspace starts with one empty task, no demo results');
  {
    const presentation = run('presentView(null)');
    assert.match(presentation, /class="pv-brand".*class="cadet-mark".*<svg[^>]*>.*Route<span>Check/);
    assert.match(presentation, /id="qrcanvas"/);
    assert.doesNotMatch(presentation, /class="qr-display"/);
    assert.match(run('qrCanvas()'), /id="qrcanvas"/);
    assert.doesNotMatch(run('qrCanvas()'), /qr-display|data-qr-display/);
    pass('presentation and regular QR views show the code without a display menu');
  }
  {
    const installIcon = /rel="apple-touch-icon".*?href="([^"]+)"/.exec(html)[1];
    const manifestFile = /rel="manifest" href="([^"]+)"/.exec(html)[1];
    const manifest = JSON.parse(fs.readFileSync(path.join(root, manifestFile.split('?')[0]), 'utf8'));
    for (const [src, size] of [[installIcon, 180], ...manifest.icons.map(icon => [icon.src, parseInt(icon.sizes, 10)])]) {
      const png = fs.readFileSync(path.join(root, src.split('?')[0]));
      assert.equal(png.toString('ascii', 12, 16), 'IHDR');
      assert.equal(png.readUInt32BE(16), size);
      assert.equal(png.readUInt32BE(20), size);
    }
    assert.ok(manifest.icons.some(icon => icon.purpose.split(' ').includes('maskable')));
    pass('home screen icons have their declared sizes');
  }
  {
    const inputPattern = /<input[^>]*data-ref="0" data-k="legend"[^>]*>/g;
    const legs = await makeContext();
    const posmi = legs.run("refs[0].legend = 'Tilts'; editor()");
    assert.match(posmi, /data-v="legs" aria-pressed="true"/);
    const saved = new Map([['routecheck:editor-layout', 'table']]);
    const table = await makeContext(url, saved);
    const tabula = table.run("refs[0].legend = 'Tilts'; editor()");
    assert.match(tabula, /data-v="table" aria-pressed="true"/);
    assert.match(tabula, /<table class="editor editor-table">/);
    const inputs = [...tabula.matchAll(inputPattern)];
    assert.equal(inputs.length, 1);
    assert.equal(inputs[0][0], [...posmi.matchAll(inputPattern)][0][0]);
    pass('editor restores its layout preference and both layouts render the same route fields once');
  }
  await assert.rejects(run('publish(true)'), /vismaz vienu/); pass('publishing an empty card is rejected with a clear message');
  run('refs[0].from="0215"'); await assert.rejects(run('publish(true)'), /8 cipariem/); pass('partial coordinates are rejected');
  {
    const coach = await makeContext(url);
    const C = coach.run;
    for (const digits of [4, 6, 8, 10, 12]) {
      C(`publicTask=null; cfg.coordDigits=${digits}; refs=sampleRefs(${digits}).slice(0,3)`);
      const link = await C('publish(true).then(() => assignmentLink)');
      const learner = await student(link);
      const L = learner.run;
      assert.equal(L('coordinateDigits(task().digits)'), digits);
      assert.match(L('cardForm()'), new RegExp(`placeholder="${digits} cipari" maxlength="${digits}"`));
      assert.match(L("fieldError('from','0')"), new RegExp(`tieši ${digits} ciparus`));
      assert.equal(L("sanitizeField('from','0'+'1'.repeat(14))"), '0'+'1'.repeat(digits-1));
      assert.equal(C("evaluate(refs[0],refs[0],'from').s"), 'ok');
      assert.equal(C("evaluate(refs[0],{from:refs[0].from.slice(1)},'from').s"), 'bad');
      assert.equal(C("coordinateDigits(feedbackData({answers:refs}).digits)"), digits);
    }
    const simulation = await makeContext(await C('phoneSimulationLink()'), new Map([['routecheck:language','en']]));
    assert.match(simulation.run('cardForm()'), /placeholder="12 digits"/);
    assert.equal(simulation.run("fieldError('from','0')"), 'Enter exactly 12 digits (currently 1)');
    assert.equal(simulation.run("fbText(4,'from',null,12)"), 'Enter 12 digits');
    assert.equal(C("resultValue('from','001234009876')"), '001234\u00a0009876');
    assert.equal((await makeContext(url, coach.storage)).run('cfg.coordDigits'), 12);
    pass('coordinate length follows the card through publishing, simulation, grading and feedback; old links default to eight digits');
  }
  run('refs=[blankLeg(),blankLeg()];refs[0].mark="A1";autoGraded()'); assert.equal(run('graded.mark'), true); assert.equal(run('graded.from'), false); assert.equal(run('maxPoints()'), 1);
  assert.equal(run("evaluate(refs[1],{mark:'x'},'mark').score"), null); pass('only fields with an entered answer are graded (per cell)');
  run("cfg.gradeOff={mark:true};autoGraded()"); assert.equal(run('graded.mark'), false); assert.equal(run('maxPoints()'), 0); assert.ok(run("gtag('mark')").includes('nevērtē')); run("cfg.gradeOff={};autoGraded()"); assert.equal(run('graded.mark'), true);
  pass('instructor can switch a column off even when answers are entered');
  run('audioUnlock()'); assert.equal(run('alarmCtx'), null); pass('instructor side never primes alarm audio (it can interrupt the camera on iPhone)');
  { const h = run("previewDevice='desktop'; devicePage()"); assert.ok(h.includes('preview=1') && h.includes('1280px') && h.includes('<iframe')); run("previewDevice='phone'"); assert.ok(run('devicePage()').includes('390px'));
    pass('student view is a simulated phone or computer with the real student page inside'); }
  { const ed = await makeContext(url, new Map()); ed.run('refs=sampleRefs()'); await ed.run('publish(true)'); assert.ok(ed.run('!!publicTask'));
    ed.run("act=null"); assert.equal(ed.run('isLocked()'), false); assert.equal(ed.run('structChange()'), true); assert.equal(ed.run('publicTask'), null);
    await ed.run('publish(true)'); ed.run("subs.push({id:'z',name:'X',group:'',answers:refs.map(()=>({}))})"); assert.equal(ed.run('isLocked()'), true); assert.equal(ed.run('structChange()'), false); assert.ok(ed.run('!!publicTask'));
    pass('legs can be added after publishing until students submit; then the card is protected'); }
  run('refs=sampleRefs();autoGraded()');
  const grade = (p, v, k = 'from') => run(`evaluate({${k}:${JSON.stringify(p)},over:{}},{${k}:${JSON.stringify(v)}},'${k}').score`);
  for (const v of ['02168933', '02178934', '02148931', '02138930', '02158932']) assert.equal(grade('02158932', v), 1);
  pass('coordinate ±2 independently in both axes');
  for (const v of ['02298900', '02298899']) assert.equal(grade('02318901', v), 1); pass('coordinate boundary and leading zeros');
  for (const v of ['02188932', '02158935', '0215 8932', '2158932']) assert.equal(grade('02158932', v), 0); pass('coordinate out of tolerance and invalid format');
  for (const v of ['339', '340', '341', '342', '343']) assert.equal(grade('341', v, 'angle'), 1); assert.equal(grade('341', '344', 'angle'), 0); pass('angle ±2°');
  assert.equal(grade('359', '1', 'angle'), 1); assert.equal(grade('1', '359', 'angle'), 1); assert.equal(grade('359', '2', 'angle'), 0); pass('angle wraps around 360°');
  assert.equal(run('distTol(cfg)'), 25); assert.equal(run('distTol({...cfg,scale:50000})'), 50); assert.equal(run('distTol({...cfg,dmode:"meters",meters:7})'), 7); pass('map scale and direct distance tolerance');
  assert.equal(run("scaleText(25000)"), '1 cm kartē = 250 m dabā · 1 mm kartē = 25 m dabā'); assert.equal(run('distTol({...cfg,scale:25000,mm:0.5})'), 12.5);
  { const c = run('migrateDist({scale:25000,mm:1,dmode:"meters",meters:50})'); assert.equal(c.mm, 2); assert.equal(c.dmode, 'scale'); }
  assert.equal(run('draftTask().sc * 1000'), run('cfg.scale')); pass('distance tolerance is mm on the map × scale; old metre setting migrates; students see the map scale');
  assert.equal(run('calcEval("2+3×4")'), 14); assert.equal(run('calcEval("(1,5+2)*2")'), 7); assert.equal(run('calcEval("12*25000/1000")'), 300); assert.equal(run('calcEval("-3+10%")'), -2.9);
  assert.throws(() => run('calcEval("5/0")'), /nulli/); assert.throws(() => run('calcEval("(2+3")'), /iekavas/);
  run("calc.scale=25000;calc.unit='cm';calc.mm='1,2';calc.m='500'"); { const r = run('scaleResult()'); assert.equal(r.toM, 300); assert.equal(r.toMm, 20); }
  run("calc.custom='20000'"); run("setSavedScales([...savedScales(),20000])"); assert.deepEqual([...run('savedScales()')], [20000]); assert.ok(run("calcScaleAllowed()"));
  run("calcPush('2+2',4)"); assert.equal(run('calcHistory()[0].value'), 4); pass('calculator: + − × ÷ %, brackets, decimal comma; scale conversion; history is kept');
  assert.equal(grade('100', '125', 'distance'), 1); assert.equal(grade('100', '126', 'distance'), 0); assert.equal(grade('100', '0x64', 'distance'), 0); pass('distance tolerance and numeric format');
  assert.equal(run("evaluate({from:'02158932',over:{x:1}},{from:'02178932'},'from').score"), 0); pass('per-leg override');
  run('given.from=true'); assert.equal(grade('02158932', '02158932'), null); run('given.from=false'); pass('given fields excluded from scoring');

  await run('publish(true)'); const taskLink = run('assignmentLink'); const taskId = run('publicTask.id');
  const pt = JSON.parse(run('JSON.stringify(publicTask)')); assert.ok(pt.values.every(v => Object.keys(v).length === 0)); assert.ok(!JSON.stringify(pt).includes('02158932'));
  pass('public QR payload has no hidden reference answers');
  await run('publish(true)'); assert.equal(run('publicTask.id'), taskId); pass('re-showing the task QR keeps the same task id and keys');
  assert.ok(taskLink.length < 700, 'task link ' + taskLink.length); assert.ok(qrVersion(run, taskLink) <= 17); pass(`task QR is compact (${taskLink.length} chars, QR v${qrVersion(run, taskLink)})`);

  const st = await student(taskLink); const s = st.run;
  assert.equal(s('standalone'), true); assert.equal(s('tutorialDone'), true); pass('standalone link opens tutorial and completes it');
  const bad = await makeContext(taskLink); const B = bad.run;
  B('tutorialNext()'); assert.equal(B('tutorialKey()'), 'angle');
  assert.match(B('tutorial()'), /aria-describedby="tutorialAngleSample"/);
  assert.match(B('tutorial()'), /aria-describedby="tutorialDistanceSample"/);
  B("tutorialAngle='126'; tutorialNext()");
  assert.equal(B('tutorialKey()'), 'angle');
  assert.equal(B('tutorialError'), 'Attāluma laukā ieraksti 350.');
  B("for (let i = 0; i < 20 && tutorialKey() !== 'rules'; i++) { tutorialSolve(); tutorialNext(); }"); B('tutorialNext()'); assert.equal(B('tutorialDone'), false); B('tutorialAgree=true;tutorialNext()'); assert.equal(B('tutorialDone'), false); assert.match(B('tutorialError'), /kalkulatoru/);
  B('openCalc(); closeCalc(); tutorialNext()'); assert.equal(B('tutorialDone'), true);
  pass('tutorial rejects invalid answers and requires opening the calculator and confirming the rules');

  s('name="Testa izglītojamais";studentGroup="TEST";studentIns="A. Kalns";answers[0].from="02178934";step=1;saveDraft()');
  const again = await makeContext(taskLink, st.storage); assert.equal(again.run('answers[0].from'), '02178934'); assert.equal(again.run('name'), 'Testa izglītojamais'); assert.equal(again.run('tutorialDone'), true); assert.equal(again.run('attempt'), s('attempt')); pass('student draft survives reload');
  const tu = await makeContext(taskLink, new Map()); tu.run('tutorialSolve();tutorialNext();tutorialSolve();tutorialNext();game.stage=2;game.got=1;saveDraft()'); const ex = tu.run('coordEx.sx');
  const tu2 = await makeContext(taskLink, tu.storage); assert.equal(tu2.run('tutorialStep'), 2); assert.equal(tu2.run('tutorialDone'), false); assert.equal(tu2.run('coordEx.sx'), ex); assert.equal(tu2.run('game.stage'), 2); assert.match(tu2.run('notice'), /atjaunots/);
  pass('reopening mid-tutorial continues at the same step and coordinate exercise');

  s(`var alarmPlays = 0; Audio = class { setAttribute() {} play() { alarmPlays++; return Promise.resolve(); } pause() {} };
     audioUnlock(); startAlarm();`);
  assert.equal(s('alarmPlays'), 0);
  await s('violation("Testa ielīmēšanas mēģinājums")'); assert.ok(s('lockedUntil>Date.now()')); const incidentLink = s('incidentLink'); assert.ok(incidentLink.includes('#submit=')); pass('first incident immediately locks and encrypts report');
  assert.equal(s('alarmPlays'), 1);
  s('startAlarm()'); assert.equal(s('alarmPlays'), 1);
  pass('student entry is silent and an active incident starts audio without another gesture');
  const reopened = await makeContext(taskLink, st.storage); const r = reopened.run; assert.ok(r('lockedUntil>Date.now()')); assert.equal(r('answers[0].from'), '02178934'); pass('lock and answers restored after reload');
  t.ctx.packet = incidentLink; await run('importSubmission(packet)'); assert.equal(run('incidents.length'), 1); await run('makeUnlock()'); const token = run('unlockToken'); pass('instructor decrypts incident and signs QR permission');
  reopened.ctx.token = token; await assert.rejects(r("verifyUnlock(token.slice(0,-5)+'XXXXX')")); assert.ok(r('lockedUntil>Date.now()')); pass('tampered permission rejected');
  await r('verifyUnlock(token)'); assert.equal(r('lockedUntil'), 0); assert.equal(r('answers[0].from'), '02178934'); await assert.rejects(r('verifyUnlock(token)')); pass('correct permission resumes answers; replay rejected');

  r("for (const [i,a] of answers.entries()) Object.assign(a,{from:refsCopy[i][0],to:refsCopy[i][1],angle:refsCopy[i][2],distance:refsCopy[i][3],mark:refsCopy[i][4],legend:refsCopy[i][5]})".replace(/refsCopy/g, JSON.stringify(JSON.parse(run('JSON.stringify(refs.map(x=>[x.from,x.to,x.angle,x.distance,x.mark,x.legend]))')))) + ";subview='preview'");
  await r('submit()'); const packet = r('packetLink');
  assert.ok(packet.length < 960, 'submission ' + packet.length); pass(`submission QR is compact (${packet.length} chars, QR v${qrVersion(run, packet)})`);
  const sent = await makeContext(taskLink, st.storage); assert.equal(sent.run('subview'), 'sent'); assert.equal(sent.run('packetLink'), packet); pass('submitted QR is still shown after reload');
  {
    const coach = await makeContext(), C = coach.run;
    await C("refs=sampleRefs().slice(0,3);cfg.limit=0;publish(true)");
    const link = C('assignmentLink'), id = C('publicTask.id');
    const pupil = await student(link), P = pupil.run;
    P("name='Testa Persona';studentGroup='Testa grupa';studentIns='Testa vadītājs';answers[0].notes='Privāta testa piezīme';subview='preview';render()");
    const deadline = P('reviewUntil');
    assert.ok(deadline > Date.now() && deadline <= Date.now() + 180000);
    const reopened = await makeContext(link, pupil.storage), R = reopened.run;
    assert.equal(R('reviewUntil'), deadline);
    await R('reviewUntil=Date.now()-1;tickStudentReview()');
    assert.equal(R('subview'), 'sent');
    assert.equal(R('answers.length'), 0);
    assert.ok(R('completionView.expiresAt') <= Date.now() + 600000);
    assert.equal(pupil.storage.has('routecheck:draft:'+id), false);
    assert.ok(!JSON.stringify(R('completionView')).includes('Privāta testa piezīme'));
    assert.equal(P('saveDraft()'), undefined, 'an earlier open tab cannot resurrect the draft');
    coach.ctx.packet = R('packetLink');
    await C('importSubmission(packet)');
    assert.equal(C('subs[0].answers[0].notes'), 'Privāta testa piezīme');
    const feedbackLink = await C('feedbackLink(subs[0])');
    reopened.ctx.feedbackLink = feedbackLink;
    await R('openFeedback(feedbackLink)');
    const resultExpiry = R('completionView.expiresAt');
    assert.equal(R('completionView.packetLink'), undefined);
    assert.ok(resultExpiry <= Date.now() + 600000);
    const resultReload = await makeContext(feedbackLink, pupil.storage);
    assert.equal(resultReload.run('completionView.expiresAt'), resultExpiry);
    R('writeCompletion({...completionView,expiresAt:Date.now()-1});refreshStudentCompletion()');
    assert.equal(R('page'), 'studentStart');
    assert.equal(R('fbView'), null);
    assert.deepEqual(JSON.parse(pupil.storage.get('routecheck:completion:'+id)), {id, closed:true});
    assert.equal((await makeContext(feedbackLink, pupil.storage)).run('page'), 'studentStart');
    assert.equal((await makeContext(link, pupil.storage)).run('page'), 'studentStart');
    const second = await student(link), S = second.run;
    S("name='Testa Persona';studentGroup='Testa grupa';studentIns='Testa vadītājs'");
    await S('submit()');
    S('writeCompletion({...completionView,expiresAt:Date.now()-1});refreshStudentCompletion()');
    assert.equal(S('page'), 'studentStart');
    assert.equal(S('packetLink'), '');
    pass('review auto-submits, a stale tab cannot restore answers, and QR and feedback expire on independent deadlines');
  }
  {
    const coach = await makeContext(), C = coach.run;
    await C("refs=sampleRefs().slice(0,3);cfg.limit=1;cfg.revealLimit=1;publish(true)");
    const link = C('assignmentLink'), id = C('publicTask.id');
    const pupil = await student(link), P = pupil.run;
    P("name='Testa Persona';studentGroup='Testa grupa';studentIns='Testa vadītājs';subview='form';startedAt=Date.now()");
    P("commitLimitedAnswer('pt',0,'12345678');consumeReveal('pt',0);startedAt=Date.now()-120000");
    await P('submit()');
    const receipt = P('completionView');
    assert.ok(receipt.returnInfo.request);
    assert.ok(qrVersion(C, receipt.returnInfo.request) <= 23);
    assert.doesNotMatch(JSON.stringify(receipt), /12345678|Testa Persona/);
    assert.equal(pupil.storage.has('routecheck:draft:'+id), false);
    assert.match(P('student()'), /Lūgt labot iesniegumu/);
    P('receiptReturnOpen=true');
    assert.match(P('student()'), /Parādi šo labošanas atļaujas pieprasījuma QR/);
    coach.ctx.firstPacket = receipt.packetLink;
    coach.ctx.requestCode = receipt.returnInfo.request;
    assert.equal((await C('importSubmission(firstPacket,{quiet:true})')).kind, 'submission');
    coach.ctx.oldFeedback = await C('feedbackLink(subs[0])');
    const request = await C('importSubmission(requestCode,{quiet:true})');
    assert.equal(request.kind, 'permission');
    assert.ok(request.permissionId);
    assert.equal(C('incidents.length'), 0);
    assert.equal(C('permissions.length'), 1);
    assert.equal(C('selectedPermission.returnKey'), undefined);
    assert.ok(C('selectedPermission.returnToken'));
    coach.ctx.request = request;
    C("logScan('Atļaujas pieprasījums',true,request)");
    assert.match(C('scanLogHtml()'), /openScannedPermission/);
    assert.doesNotMatch(C('scanLogHtml()'), /openScannedIncident/);
    assert.match(C('permissionsPage()'), /Gaida lēmumu/);
    assert.doesNotMatch(C('incidentsPage()'), /Testa Persona/);
    await C('issueReturnPermission()');
    assert.match(C('permissionsPage()'), /Atļauja izsniegta/);
    const grant = C('permissionToken'), grantLink = C("link('unlock',permissionToken)");
    const issued = C('selectedPermission.issuedAt');
    const savedCoach = await makeContext(url, coach.storage);
    assert.equal(savedCoach.run('permissions[0].issuedAt'), issued);
    const legacy = JSON.parse(coach.storage.get('routecheck:v4:workspace'));
    const record = legacy.tasks[legacy.activeId];
    record.incidents = [{ incidentId: 'incident-keep' }, ...record.permissions];
    delete record.permissions;
    const migrated = await makeContext(url, new Map([['routecheck:v4:workspace', JSON.stringify(legacy)]]));
    assert.equal(migrated.run('permissions.length'), 1);
    assert.equal(migrated.run('incidents.length'), 1);
    assert.equal(migrated.run('incidents[0].incidentId'), 'incident-keep');
    const restored = await makeContext();
    restored.ctx.legacy = legacy;
    await restored.run("importBackup(JSON.stringify({format:'routecheck-backup',workspace:legacy}))");
    assert.equal(restored.run('workspace.tasks[legacy.activeId].permissions.length'), 1);
    assert.equal(restored.run('workspace.tasks[legacy.activeId].incidents.length'), 1);
    assert.ok(qrVersion(C, grantLink) <= 23);
    const stranger = await makeContext(grantLink);
    assert.equal(stranger.run('page'), 'unlockError');
    assert.doesNotMatch(stranger.run('JSON.stringify(answers)'), /12345678/);
    const expiredStorage = new Map(pupil.storage);
    expiredStorage.set('routecheck:completion:'+id, JSON.stringify({ ...receipt, expiresAt: Date.now()-1 }));
    const expiredReturn = await makeContext(grantLink, expiredStorage);
    assert.equal(expiredReturn.run('page'), 'unlockError');
    assert.equal(expiredStorage.has('routecheck:draft:'+id), false);
    pupil.ctx.grant = grant;
    await assert.rejects(P("reopenReceipt(grant.slice(0,-6)+'FFFFFF')"));
    assert.equal(P('answers.length'), 0);
    const resumed = await makeContext(grantLink, pupil.storage), R = resumed.run;
    assert.equal(R('subview'), 'form');
    assert.equal(R('answers[0].from'), '12345678');
    assert.equal(R("answerAllowance('pt',0).mayReveal"), 0);
    assert.ok(R('reviewUntil') > Date.now() && R('reviewUntil') <= Date.now() + 180000);
    assert.equal(R('timeUp()'), false, 'the signed QR permits editing after the original timer has ended');
    resumed.ctx.grant = grant;
    await assert.rejects(R('reopenReceipt(grant)'));
    R("commitLimitedAnswer('pt',0,'12345679')");
    await R('submit()');
    assert.equal(R('completionView.returnRevision'), 1);
    resumed.ctx.oldFeedback = C('oldFeedback');
    await assert.rejects(R('openFeedback(oldFeedback)'), /citu darba versiju/);
    coach.ctx.secondPacket = R('packetLink');
    assert.equal((await C('importSubmission(secondPacket,{quiet:true})')).kind, 'update');
    assert.equal((await C('importSubmission(firstPacket,{quiet:true})')).kind, 'dup');
    assert.equal(C('subs[0].answers[0].from'), '12345679');
    resumed.ctx.newFeedback = await C('feedbackLink(subs[0])');
    await R('openFeedback(newFeedback)');
    assert.equal(R('completionView.returnInfo'), undefined);
    assert.equal(R('completionView.returnRevision'), 1);
    pass('receipt permissions have separate persisted records, migrate from incident lists, and restore work with a signed, one-time QR');
  }
  {
    const teacher = await makeContext(), C = teacher.run;
    await C("refs=sampleRefs().slice(0,3);cfg.limit=0;publish(true)");
    const link = C('assignmentLink'), id = C('publicTask.id');
    const learner = await student(link), L = learner.run;
    L("name='Testa Persona';studentGroup='Testa grupa';studentIns='Testa vadītājs';answers[0].notes='Testa atbilde';subview='preview';render()");
    await L("violation('Testa incidents',{forced:true})");
    const stored = JSON.parse(learner.storage.get('rc32-lock-'+id));
    stored.lockStart -= 2 * 3600000;
    stored.reviewUntil -= 2 * 3600000;
    learner.storage.set('rc32-lock-'+id,JSON.stringify(stored));
    const locked = await makeContext(link, learner.storage);
    assert.ok(locked.run('lockedUntil>Date.now()'));
    teacher.ctx.incidentQR = locked.run('incidentLink');
    await C('importSubmission(incidentQR)');
    await C('makeUnlock()');
    const restored = await makeContext(C("link('unlock',unlockToken)"),learner.storage);
    assert.equal(restored.run('lockedUntil'),0);
    assert.equal(restored.run('answers[0].notes'),'Testa atbilde');
    assert.equal(restored.run('studentSchool'),'Testa skola');
    assert.ok(restored.run('reviewUntil>Date.now()'));
    pass('a review locked for two hours can still be unlocked without losing the answers or the review time');
  }

  // Nodarbību vadītāja "pārlāde": jauns konteksts ar to pašu localStorage.
  const t2 = await makeContext(url, instrStore); assert.equal(t2.run('publicTask.id'), taskId); assert.equal(t2.run('incidents.length'), 1);
  t2.ctx.packet = packet; await t2.run('importSubmission(packet)'); assert.equal(t2.run('subs.at(-1).name'), 'Testa izglītojamais'); assert.equal(t2.run('assess(subs.at(-1)).pct'), 100); await assert.rejects(t2.run('importSubmission(packet)'), /jau ir saņemts/);
  pass('instructor keys and task survive reload; submission imports, grades 100%, duplicate rejected');
  assert.equal((await t2.run('importSubmission(packet,{quiet:true})')).kind, 'dup'); pass('batch scan treats repeated QR as duplicate, not error');

  await t2.run('createTask()'); const other = t2.run('workspace.activeId'); assert.notEqual(t2.run('publicTask'), taskId);
  t2.ctx.packet2 = (await (async () => { const st2 = await student(taskLink); st2.run("name='Otrs';studentGroup='T';studentIns='A. Kalns';answers=answers.map(()=>Object.fromEntries(fields.map(([k])=>[k,''])));answers[0].from='02158932';subview='preview'"); await st2.run('submit()'); return st2.run('packetLink'); })());
  const res = await t2.run('importSubmission(packet2,{quiet:true})'); assert.equal(res.kind, 'submission'); assert.notEqual(t2.run('workspace.activeId'), other); assert.equal(t2.run('publicTask.id'), taskId);
  pass('submission for another task is routed to the right task automatically');
  {
    const st3 = await student(taskLink);
    st3.run("name='Rezultāta izglītojamais';studentGroup='T';studentIns='A. Kalns';answers=refs0.map(r=>({...r}));answers[0].angle=String((+answers[0].angle+20)%360);answers[1].from='';subview='preview'".replace('refs0', JSON.stringify(t2.run('refs'))));
    await st3.run('submit()'); t2.ctx.p3 = st3.run('packetLink'); await t2.run('importSubmission(p3,{quiet:true})');
    const fl = await t2.run('feedbackLink(subs.at(-1))'); assert.ok(fl.includes('result=' + taskId + '.'));
    st3.ctx.fl = fl; const v = await st3.run('openFeedback(fl)');
    assert.equal(v.name, 'Rezultāta izglītojamais'); assert.equal(v.pct, t2.run('assess(subs.at(-1)).pct'));
    const flat = JSON.stringify({ ...v, answers: null }); const correct = t2.run('refs.map(r=>r.from)'); assert.ok(!correct.some(c => flat.includes(c)), 'no correct answers in feedback');
    assert.equal(v.r[0][1 + 1], '6'); assert.equal(v.r[1][0], '3'); assert.equal(st3.run("fbText(6,'angle')"), 'novirze 10–30°');
    assert.ok(st3.run('feedbackPage()').includes('Ārpus pielaides ±2° (novirze 10–30°)'));
    assert.equal(st3.run('page'), 'result');
    const other3 = await student(taskLink); other3.ctx.fl = fl; other3.run("saveDraft()"); await assert.rejects(other3.run('openFeedback(fl)'), /nav tavs|nav tava darba/);
    const oldLink = await t2.run("encodeFeedback(subs.at(-1).task, subs.at(-1).id, { ...feedbackData(subs.at(-1)), exp: now() - 86400000 })");
    const reopened = await makeContext(oldLink, st3.storage);
    assert.equal(reopened.run('page'), 'result');
    assert.match(reopened.run('feedbackPage()'), /Rezultāta izglītojamais/);
    assert.equal(reopened.run('canChangeStudentLanguage()'), true);
    assert.equal((await makeContext(oldLink, other3.storage)).run('page'), 'unlockError');
    t2.run('subs.pop();saveWorkspace()');
  }
  pass('learner can reopen an old result link with the original attempt, with no correct answers exposed');
  {
    const coach = await makeContext(), C = coach.run;
    C("refs=sampleRefs();group='Testa grupa';school='Testa skola';cfg.limit=20");
    await C('publish(true)');
    const pupil = await student(C('assignmentLink')), P = pupil.run;
    C("publicTask.start=now()-7200000; publicTask.end=now()-6000000");
    await C('publish(true)');
    const expiredLink = C('assignmentLink'), savedAnswers = C('refs.map(r=>({...r}))');
    pupil.ctx.savedAnswers = savedAnswers;
    P("name='Testa Persona';studentIns='Vadītājs';answers=savedAnswers;saveDraft()");
    const key = P('draftKey()'), old = JSON.parse(pupil.storage.get(key));
    delete old.tutorialDone;
    delete old.startedAt;
    pupil.storage.set(key, JSON.stringify({ ...old, subview: 'form', timeUpLogged: true }));
    const resumed = await makeContext(expiredLink, pupil.storage), R = resumed.run;
    assert.equal(R('subview'), 'preview');
    assert.match(R('student()'), /Laiks beidzies[\s\S]*data-a="submit"/);
    assert.doesNotMatch(R('student()'), /data-a="editLeg"/);
    const neverStarted = await makeContext(expiredLink);
    assert.doesNotMatch(neverStarted.run('student()'), /data-a="submit"/);
    const click = async a => {
      for (const listener of resumed.documentListeners.get('click')) await listener({
        target: { closest: selector => selector === '[data-a]' ? { dataset: { a } } : null }
      });
    };
    await click('submit');
    if (R('submitAsk')) await click('submitForce');
    assert.equal(R('subview'), 'sent', R('notice'));
    const reopened = await makeContext(expiredLink, pupil.storage);
    assert.equal(reopened.run('packetLink'), R('packetLink'));
    assert.equal(reopened.run('subview'), 'sent');

    coach.ctx.packet = R('packetLink');
    const collector = await makeContext();
    collector.ctx.packet = R('packetLink');
    assert.equal((await collector.run('importSubmission(packet,{quiet:true})')).kind, 'pending');
    assert.match(collector.run('pendingCard()'), /^<details[^>]*><summary>/);
    C('unpublish()');
    assert.ok(await C("findPacketTask(extract(packet, 'submit'))"));
    await C('publish(true)');
    assert.notEqual(C('publicTask.id'), R('task().id'));
    collector.ctx.backup = C('backupJSON()');
    await collector.run('importBackup(backup)');
    await collector.run('retryPendingOnReceive()');
    assert.equal(collector.run('pendingList().length'), 0);
    assert.equal(collector.run("Object.values(workspace.tasks).flatMap(r => r.subs)[0].name"), 'Testa Persona');
    assert.match(collector.run('scanLogHtml()'), /data-a="openScannedResult"/);
    const scanId = collector.run('scanLog[0].id');
    for (const listener of collector.documentListeners.get('click')) await listener({
      target: { closest: selector => selector === '[data-a]' ? { dataset: { a: 'openScannedResult', v: String(scanId) } } : null }
    });
    assert.equal(collector.run('page'), 'review');
    assert.equal(collector.run('subs[active].name'), 'Testa Persona');
    assert.equal((await C('importSubmission(packet,{quiet:true})')).kind, 'submission');
    assert.equal(C('pendingList().length'), 0);
    pass('expired legacy draft can generate a submission; an earlier QR grades after republishing and is recovered from pending when keys arrive');
  }
  {
    const coach = await makeContext(), C = coach.run;
    C("refs=sampleRefs();school='Testa sākumskola';group='A grupa'");
    await C('publish(true)');
    const pupil = await student(C('assignmentLink')), P = pupil.run;
    assert.equal(P('studentSchool'), 'Testa sākumskola');
    P("name='Testa Persona';studentIns='Testa nodarbību vadītājs';studentSchool=''");
    assert.match(P('whoError()'), /skolas nosaukumu/);
    await assert.rejects(P('submit()'), /skolas nosaukumu/);
    P("studentSchool='Testa vidusskola';saveDraft()");
    const reloaded = await makeContext(C('assignmentLink'), pupil.storage);
    assert.equal(reloaded.run('studentSchool'), 'Testa vidusskola');
    await P('submit()'); coach.ctx.packet = P('packetLink'); await C('importSubmission(packet)');
    assert.equal(C('subs[0].school'), 'Testa vidusskola');
    C("rf.s='Testa vidusskola'"); assert.equal(C('shownIdx().length'), 1);
    C("rf.s='Cita skola'"); assert.equal(C('shownIdx().length'), 0);
    C("rf.s='';unpublish()");
    assert.match(C('review()'), /Rādīt rezultātus prezentācijā/);
    pupil.ctx.resultCode = await C('feedbackLink(subs[0])');
    assert.equal((await P('openFeedback(resultCode)')).name, 'Testa Persona');
    pass('school is prefilled when available, required, saved and filterable; unpublished results retain their original QR identity');

    C("delete subs[0].task;saveWorkspace()");
    const archived = await makeContext(url, coach.storage), A = archived.run;
    assert.equal(A('publicTask'), null);
    assert.match(A('review()'), /data-a="fbShow" data-v="all"\s*>/);
    assert.match(A('review()'), /data-a="fbShow" data-v=""\s*>/);
    pupil.ctx.archiveCode = await A('feedbackLink(subs[0])');
    assert.match(pupil.ctx.archiveCode, /#result=~archive\./);
    assert.doesNotMatch(pupil.ctx.archiveCode, new RegExp(P('completionView.attempt')));
    assert.equal((await P('openFeedback(archiveCode,{fromScanner:true})')).name, 'Testa Persona');
    const fromPhoneCamera = await makeContext(pupil.ctx.archiveCode, pupil.storage);
    assert.equal(fromPhoneCamera.run('page'), 'result');
    assert.equal(fromPhoneCamera.run('fbView.name'), 'Testa Persona');

    const another = await student(C('assignmentLink') || P('location.href'));
    another.ctx.archiveCode = pupil.ctx.archiveCode;
    another.run("name='Testa Persona';studentGroup='A grupa';studentIns='Testa nodarbību vadītājs'");
    await another.run('submit()');
    await assert.rejects(another.run('openFeedback(archiveCode,{fromScanner:true})'), /nav tavs/);
    await assert.rejects(another.run('openFeedback(archiveCode)'), /nav tavs/);
    const emptyPhone = await makeContext(pupil.ctx.archiveCode);
    assert.equal(emptyPhone.run('page'), 'unlockError');
    assert.match(emptyPhone.run('notice'), /nav tava darba/);
    await A('publish(true)');
    assert.match(await A('feedbackLink(subs[0])'), /#result=~archive\./);
    pass('archived results lacking task IDs open for their original submitted attempt only, even after republishing');
  }
  {
    const previewStore = new Map(instrStore);
    const preview = await makeContext(url + '?preview=1&sc=sent', previewStore);
    assert.equal(preview.run('subview'), 'sent');
    assert.match(preview.run('student()'), /data-a="scanFeedback"/);
    assert.equal(preview.run('localStorage.getItem(draftKey())'), null);
    t2.ctx.previewPacket = preview.run('packetLink');
    assert.equal((await t2.run('importSubmission(previewPacket,{quiet:true})')).kind, 'submission');
    preview.ctx.previewResult = await t2.run('feedbackLink(subs.at(-1))');
    preview.ctx.otherResult = await t2.run('feedbackLink(subs[0])');
    await assert.rejects(preview.run('openFeedback(previewResult)'), /nav tava darba/);
    await assert.rejects(preview.run('openFeedback(otherResult,{fromScanner:true})'), /nav tavs/);
    const result = await preview.run('openFeedback(previewResult,{fromScanner:true})');
    assert.equal(result.name, 'Testa Izglītojamais');
    t2.run('subs.pop();saveWorkspace()');
    pass('preview can scan feedback for its own submitted attempt without saving a draft');
  }
  {
    const fx = await student(taskLink); const R = fx.run;
    assert.equal(R("fbCode({s:'bad',v:'12349999',p:'12345678'},'from')"), 11); assert.equal(R("fbCode({s:'bad',v:'99995678',p:'12345678'},'to')"), 10);
    assert.equal(R("fbCode({s:'bad',v:'99999999',p:'12345678'},'from')"), 12); assert.equal(R("fbCode({s:'bad',v:'56781234',p:'12345678'},'from')"), 13);
    for (const [v, code] of [['56341278', 14], ['12785634', 15], ['99345678', 16], ['12995678', 17]]) {
      assert.equal(R(`fbCode({s:'bad',v:'${v}',p:'12345678'},'from')`), code);
    }
    assert.match(R("fbText(6,'distance',[2,2,2,25])"), /±25 m/);
    assert.match(R('fbText(13,"from")'), /sajaukti/); assert.match(R('fbText(4,"from")'), /8 cipariem/);
    R("fbView={v:1,exp:now()+60000,name:'Vecais',pct:50,lv:'DA',gr:'',pt:[1,2],c:[1,0,1],f:['from','angle'],r:['51','11']}"); assert.match(R('feedbackPage()'), /nobīde līdz 100 m/);
    R("fbView={v:2,exp:now()+60000,name:'Jaunais',pct:50,lv:'DA',gr:'',pt:[1,2],c:[1,1,1,1],nc:50,f:['from','angle'],r:['a2','13']}"); const h = R('feedbackPage()');
    assert.match(h, /Pārbaudi X \(pirmos 4 ciparus\)/); assert.match(h, /Pielaidē/); assert.match(h, /50 % no punktiem/); assert.match(h, /fbx-ring/); assert.match(h, /Pa lauku veidiem/);
  }
  pass('result code v2: coordinates say which part (X/Y/both/swapped) is wrong; explains "pielaidē"; old v1 codes still open');
  {
    const sw = await student(taskLink);
    sw.run("tutorialDone=true;subview='form';name='';studentGroup='';studentIns=''");
    assert.ok(sw.run('student()').includes('Vispirms tavi dati') && !sw.run('student()').match(/leg-card|card cf/));
    sw.run("name='Mārtiņš Bērziņš';studentGroup='9.a';studentIns='A. Kalns'"); assert.ok(sw.run('student()').match(/leg-card|card cf/));
    sw.run("studentIns='';publicTask.limit=1;startedAt=Date.now()-120000;subview='preview'");
    const pv = sw.run('student()'); assert.ok(/id="studentIns(Sel)?"/.test(pv) && pv.includes('Iesniegt darbu'), 'instructor can be chosen after time is up');
    await assert.rejects(sw.run('submit()'), /nodarbību vadītāj/i);
    sw.run("studentIns='A. Kalns'"); await sw.run('submit()'); assert.equal(sw.run('subview'), 'sent');
  }
  pass('work does not open without name, group and instructor; after time is up they can still be fixed and submitted');
  {
    assert.equal(t2.run("sameInstructor('A. Kalns','Andris Kalns')"), true); assert.equal(t2.run("sameInstructor('kalns','Andris Kalns')"), true); assert.equal(t2.run("sameInstructor('Kalns Andris','andris kalns')"), true);
    assert.equal(t2.run("sameInstructor('A. Bērziņa','Andris Kalns')"), false); assert.equal(t2.run("sameInstructor('K. Kalns','Andris Kalns')"), false);
    const so = await student(taskLink); so.run("tutorialDone=true;name='Cits Izglītojamais';studentGroup='T';studentIns='A. Ozola';answers=answers.map(()=>Object.fromEntries(fields.map(([k])=>[k,'1'])));subview='preview'");
    await so.run('submit()'); t2.ctx.po = so.run('packetLink'); const n0 = t2.run('subs.length');
    t2.run("profile().name='Andris Kalns'");
    const r1 = await t2.run('importSubmission(po,{quiet:true})'); assert.equal(r1.kind, 'otherIns'); assert.equal(t2.run('subs.length'), n0);
    await t2.run('importMany(po)'); assert.equal(t2.run('otherQueue.length'), 1); assert.match(t2.run('transferPage()'), /Pieņemt tomēr/);
    await t2.run('decideOther(otherQueue[0].t,false)'); assert.equal(t2.run('subs.length'), n0); assert.equal(t2.run('otherQueue.length'), 0);
    const r2 = await t2.run('importSubmission(po,{quiet:true,acceptOther:true})'); assert.equal(r2.kind, 'submission'); assert.equal(t2.run('subs.at(-1).otherIns'), 'Andris Kalns');
    assert.equal((await t2.run('importSubmission(po,{quiet:true})')).kind, 'dup'); assert.ok(t2.run("resultsCSV('summary')").includes('jā (Andris Kalns)'));
    t2.run("rf={g:'',i:OTHER_LBL,l:'',q:''}"); assert.equal(t2.run('shownIdx().length'), 1); t2.run("rf={g:'',i:'',l:'',q:''};subs.pop();profile().check=false");
    assert.equal((await t2.run('importSubmission(po,{quiet:true})')).kind, 'submission'); t2.run("subs.pop();profile().check=true;profile().name='';saveWorkspace()");
  }
  pass('instructor profile: work for another instructor waits for a decision (accept with mark or cancel)');
  {
    const sh = await t2.run("makeShare('card','kompass-24')"); assert.ok(sh.link.includes('#share=') || sh.link.includes('share='));
    assert.ok(!JSON.stringify(sh).includes(t2.run('refs[0].from')), 'share is encrypted');
    await assert.rejects(t2.run("makeShare('card','123')"), /vismaz 6/);
    const other = await makeContext(url, new Map()); other.ctx.sl = sh.link;
    await assert.rejects(other.run("openShare(shareToken(sl),'nepareiza')"), /Nepareiza parole/);
    const before = other.run('Object.keys(workspace.tasks).length'); await other.run("openShare(shareToken(sl),'kompass-24')");
    assert.equal(other.run('Object.keys(workspace.tasks).length'), before + 1); assert.equal(other.run('refs[0].from'), t2.run('refs[0].from')); assert.equal(other.run('publicTask'), null);
    other.ctx.sf = t2.run("shareFile({sealed:'" + sh.sealed + "'})"); await other.run("openShare(shareToken(sf),'kompass-24')"); assert.equal(other.run('Object.keys(workspace.tasks).length'), before + 2);
    const ss = await t2.run("makeShare('session','kompass-24')"); other.ctx.ss = ss.link; await other.run("openShare(shareToken(ss),'kompass-24')");
    assert.equal(other.run('publicTask.id'), taskId); assert.equal(other.run('subs.length'), 0);
  }
  pass('share card with another instructor: password-encrypted link or file; card copy or shared session');
  {
    const sender = await makeContext(url);
    const S = sender.run;
    S("title = 'Vērtējuma kartīte'; refs = [{ ...blankLeg('00010002'), angle: '90', over: { angle: 4 } }]; subs = [{ id: 'a', name: 'Testa Izglītojamais', answers: [{ from: '00010002', angle: '94' }] }]; cfg.grades = [0, 5, 15, 25, 30, 40, 50, 60, 75, 90]; cfg.levels = { ap: 90, da: 55 }; cfg.points.angle = 3; cfg.nearCredit = 50; saveWorkspace()");
    for (const [mode, levels, grades] of [['apguve', true, false], ['balles', false, true], ['abi', true, true], ['procenti', false, false]]) {
      S("cfg.gradeMode = " + JSON.stringify(mode));
      const home = S('home()'), review = S('review()');
      assert.equal(home.includes('apguves līmeņi</div>'), levels);
      assert.equal(review.includes('class="rs-dist"'), levels);
      for (const html of [home, review]) {
        assert.equal(html.includes('10 ballu sadalījums'), grades);
        assert.match(html, /63%/);
        if (grades) assert.match(html, /<b>8<\/b> <span>× 1<\/span>/);
      }
    }
    S("rf.l = 'AP'; cfg.gradeMode = 'balles'");
    assert.equal(S('shownIdx().length'), 1);
    S("cfg.gradeMode = 'apguve'");
    assert.equal(S('shownIdx().length'), 0);
    const first = S("cfg.gradeMode = 'abi'; saveWorkspace(); workspace.activeId");
    const share = await S("makeShare('card', 'testa-skala')");
    await S('createTask()');
    assert.equal(S('cfg.gradeMode'), 'apguve');
    assert.equal(S('cfg.points.angle'), 1);
    await S('activate(' + JSON.stringify(first) + ')');
    assert.equal(S('cfg.gradeMode'), 'abi');
    assert.match(S('gradingCard()'), /Koplietot kartīti ar vērtējumu/);
    const receiver = await makeContext(url);
    receiver.ctx.sharedLink = share.link;
    const R = receiver.run;
    await R("openShare(shareToken(sharedLink), 'testa-skala')");
    assert.equal(R('cfg.gradeMode'), 'abi');
    assert.equal(R('JSON.stringify(cfg.grades)'), S('JSON.stringify(cfg.grades)'));
    assert.equal(R('JSON.stringify(cfg.levels)'), S('JSON.stringify(cfg.levels)'));
    assert.equal(R('JSON.stringify(cfg.points)'), S('JSON.stringify(cfg.points)'));
    assert.equal(R('cfg.nearCredit'), 50);
    assert.equal(R('refs[0].over.angle'), 4);
    assert.equal(R('subs.length'), 0);
    pass('all four grading modes shape both dashboards and custom settings follow the shared card');
  }
  {
    const id0 = t2.run('subs[0].id'), n = t2.run('subs.length'); assert.ok(n >= 1);
    const h = await t2.run(`makeHandover({ids:[${JSON.stringify(id0)}]})`); assert.equal(h.kind, 'results'); assert.equal(h.count, 1);
    const col = await makeContext(url, new Map()); col.ctx.hs = h.sealed; col.ctx.hp = h.pin;
    const msg = await col.run('openHandover(hs,hp)'); assert.match(msg, /Saņemti 1 darbi/);
    assert.equal(col.run('subs.length'), 1); assert.equal(col.run('activeKeys'), null); assert.equal(col.run('subs[0].id'), id0);
    const d = await t2.run('makeHandover()'); assert.equal(d.kind, 'device'); assert.equal(d.count, n);
    t2.run("profile().name='Andris Kalns'"); assert.equal(t2.run("isOtherIns({ins:'A. Ozola'})"), true); assert.equal(t2.run("isOtherIns({ins:'A. Kalns'})"), false); t2.run("profile().name=''");
    assert.equal(t2.run("paletteFrom('#0F1A2B').dark"), true); assert.ok(t2.run("contrast(paletteFrom('#0F1A2B').vars.accent,'#0F1A2B')") >= 4.5); assert.ok(t2.run("contrast(paletteFrom('#F3EEE2').vars.accent,'#F3EEE2')") >= 4.5); assert.equal(t2.run("paletteFrom('#F3EEE2').dark"), false);
  }
  pass('hand over selected results to another instructor (no keys); custom background palette keeps contrast');
  {
    const si = await student(taskLink); si.run("tutorialDone=true;subview='form';name='Nepilna Kartīte';studentGroup='T';studentIns='A. Kalns';answers[0].from='12345678'");
    si.run("subview='preview'"); assert.match(si.run('student()'), /nav aizpildīti/);
    assert.equal(await si.run('askSubmit()'), false); assert.equal(si.run('submitAsk'), true); assert.match(si.run('student()'), /Velc līdz galam/); assert.equal(si.run('subview'), 'preview');
    await si.run('askSubmit(true)'); assert.equal(si.run('subview'), 'sent'); assert.ok(si.run('packetLink').length > 50);
    assert.ok(!si.run("(subview='form', student())").includes('nav obligāts'));
  }
  pass('incomplete card can be submitted after slide-to-confirm; no "optional" labels');
  {
    const pc = await makeContext(url, new Map()); const P = pc.run;
    P("refs=sampleRefs()"); const n = P('refs.length');
    assert.equal(P('seg(0)'), 'S → KP1'); P("cfg.ptMode='abc'"); assert.equal(P('seg(0)'), 'A → B'); assert.equal(P('draftTask().pts.length'), n + 1);
    P("cfg.ptMode='custom';cfg.ptCustom='Skola, Tilts, Baznīca'"); assert.equal(P('seg(1)'), 'Tilts → Baznīca'); assert.equal(P(`seg(${n - 1})`), `KP${n - 1} → F`);
    P("cfg.ptMode='num'"); assert.equal(P('seg(0)'), '1 → 2');
    await P('publish(true)'); const pl = P('assignmentLink'); const sp = await student(pl); assert.equal(sp.run('seg(0)'), '1 → 2'); assert.ok(sp.run("(tutorialDone=true,subview='form',name='Anna Liepa',studentGroup='T',studentIns='X',student())").includes('>2<'));
    P("cfg.plan=[{g:'9.a',prep:2,limit:20},{g:'9.b',prep:0,limit:0}]"); await P('planStart(0)');
    assert.equal(P('group'), '9.a'); assert.equal(P('publicTask.limit'), 20); assert.ok(P('workspace.tasks[activeRecord().cardId].cfg.plan[0].used') > 0); const id1 = P('workspace.activeId');
    await P('planStart(1)'); assert.notEqual(P('workspace.activeId'), id1); assert.equal(P('group'), '9.b'); assert.ok(!P('publicTask.start'));
    assert.throws(() => P('unpublish()'), /nevar noņemt/);
    assert.equal(P('cardFamilies().length'), 1);
    assert.equal(P('groupSessions(activeRecord().cardId).length'), 3);
  }
  pass('custom point names (S/KP, A B C, 1 2 3, own) reach the student; prepared groups start in separate sessions and keep published QR codes');
  {
    const coach = await makeContext(), C = coach.run;
    C("title='Testa kartīte';group='A grupa';refs=sampleRefs();cfg.limit=20;cfg.plan=[{g:'A grupa',used:1}]");
    await C('publish(true)');
    C("publicTask.start=now()-3000000;publicTask.end=publicTask.start+1200000;saveWorkspace();var original=workspace.activeId");
    const originalTask = C('publicTask.id');
    await C('duplicateTask(original)');
    assert.equal(C('group'), ''); assert.equal(C('cfg.plan'), undefined); assert.equal(C('publicTask'), null);
    assert.match(C('editor()'), /id="qrGroup" value=""/);
    assert.match(C('taskSwitcher()'), /Testa kartīte \(kopija\)/);
    assert.equal(C('cardFamilies().length'), 2);
    await C('activate(original)');
    assert.equal(C('group'), 'A grupa'); assert.equal(C('cfg.plan[0].used'), 1);
    C("subs=[{id:'prev-a',name:'Testa Persona',group:'A grupa',answers:demo()}]");
    await C("createRetake(new Set(['prev-a']),[{name:'Jauna Persona',group:'B grupa'}])");
    assert.notEqual(C('publicTask.id'), originalTask);
    assert.equal(C('activeRecord().retake.participants.length'), 2);
    assert.equal(C('group'), ''); assert.equal(C('subs.length'), 0);
    assert.doesNotMatch(C('JSON.stringify(publicTask)'), /Testa Persona|Jauna Persona/);
    assert.match(C('retakeComparison()'), /Nav iepriekšēja darba/);
    assert.match(C('retakeComparison()'), /Vēl nav iesniegts/);
    C("var packetFor=async (name, group, id) => encryptPacket({id,task:publicTask.id,name,group,a:refs.map(r=>fields.map(([k])=>String(r[k]||'')))})");
    coach.ctx.validRetake = await C("packetFor('testa persona','A grupa','new-a')");
    assert.equal((await C('importSubmission(validRetake,{quiet:true})')).kind, 'submission');
    assert.equal((await C('importSubmission(validRetake,{quiet:true})')).kind, 'dup');
    await assert.rejects(C("packetFor('Cita Persona','A grupa','new-c').then(importSubmission)"), /nav pārkārtošanas sarakstā/);
    await assert.rejects(C("packetFor('Testa Persona','A grupa','second-a').then(importSubmission)"), /jau ir saņemts pārkārtošanas darbs/);
    assert.match(C('retakeComparison()'), /Atvērt iepriekšējo darbu/);
    assert.match(C('retakeComparison()'), /Atvērt jauno darbu/);
    C("subs[0].answers[0].angle='71'; saveWorkspace(); var retakeId=workspace.activeId");
    assert.match(C('review()'), /Pirmreizējais darbs[^]*aria-current="true"[^>]*>Pārkārtotais darbs[^]*Salīdzināt darbus[^]*>71</);
    await C('activate(original)');
    assert.match(C('review()'), /Pārkārtots[^]*Atvērt pārkārtoto darbu/);
    await C('activate(retakeId)');
    assert.equal(C('workspace.tasks[original].subs.length'), 1);
    const restored = await makeContext(url, coach.storage);
    assert.match(restored.run('retakeComparison()'), /Atvērt jauno darbu/);
    C("var template = ensureCardTemplate(workspace.tasks[original]); saveWorkspace()");
    assert.equal(C('cardFamilies().length'), 2, 'retakes do not create an extra card family');
    assert.equal(C('cardRootId(activeRecord())'), C('template.id'));
    assert.equal(C('groupSessions(template.id).length'), 1, 'a retake remains below the original group');
    assert.equal(C('groupRetakes(workspace.tasks[original])[0].id'), C('retakeId'));
    assert.match(C('tasksPage()'), /session-row[^]*A grupa[^]*data-retake-row=/);
    assert.doesNotMatch(C('taskSwitcher()'), /pārkārtošana/);
    assert.match(C('groupPicker()'), /A grupa · Pārkārtojums/);
    await assert.rejects(C('deleteTask(original)'), /Vispirms dzēs grupas pārkārtojumus/);
    await C('activate(original)');
    assert.match(C('qrPage()'), /data-grp-row="[^"]+"[^]*data-retake-row=/);
    const imported = await makeContext();
    imported.ctx.retakeOnly = JSON.parse(C('JSON.stringify({ [retakeId]: workspace.tasks[retakeId] })'));
    imported.ctx.parentOnly = JSON.parse(C('JSON.stringify({ [original]: workspace.tasks[original], [template.id]: template })'));
    await imported.run('mergeTasks(retakeOnly)');
    assert.equal(imported.run('cardFamilies().some(f=> f.id === Object.keys(retakeOnly)[0])'), true, 'transferred retake stays accessible while its group is missing');
    await imported.run('mergeTasks(parentOnly)');
    assert.equal(imported.run('cardFamilies().some(f=> f.id === Object.keys(retakeOnly)[0])'), false, 'importing the original automatically nests the existing retake');
    assert.equal(imported.run('workspace.tasks[Object.keys(retakeOnly)[0]].subs.length'), 1);
    pass('copies start without a group; retakes preserve their QR and grades and stay nested under the original group');
  }
  {
    const cm = await student(taskLink); const C = cm.run;
    C("tutorialDone=true;subview='form';name='Kolonnu Izglītojamais';studentGroup='T';studentIns='A. Kalns'");
    assert.equal(C('fillMode'), 'card'); const html = C('student()'); assert.match(html, /cf-slide|cf-table/); assert.match(html, /data-cell="pt:0"/); assert.match(html, /Starts \(S\)/); assert.match(html, /Finišs \(F\)/);
    const n = C('task().n'); assert.match(html, new RegExp(`data-cell="pt:${n}"`)); assert.ok(!html.includes(`data-cell="angle:${n}"`));
    C("cellSet('pt',1,'11112222')"); assert.equal(C('answers[1].from'), '11112222'); assert.equal(C('answers[0].to'), '11112222', 'one point fills both legs');
    C(`cellSet('pt',${n},'99990000')`); assert.equal(C(`answers[${n - 1}].to`), '99990000');
    C("cellSet('pt',0,'12121212')"); assert.equal(C('answers[0].from'), '12121212');
    assert.match(html, /par KP1/);
    C("fillMode='legs'"); assert.match(C('student()'), /leg-card/); C("colIdx=99;fillMode='card'"); C('student()'); assert.equal(C('colIdx'), C('cardCols().length-1'));
    C("linkPoints(2,'to','33334444')"); assert.equal(C('answers[3].from'), '33334444');
    cm.ctx.innerWidth = 1280;
    C('colIdx=0');
    const desktop = C('cardForm()');
    assert.match(desktop, /Koordinātes no[^]*Koordinātes uz/);
    assert.match(desktop, /data-cell="from:0"[^]*data-cell="to:0"/);
    assert.doesNotMatch(desktop, /data-cell="pt:/);
    assert.doesNotMatch(desktop, /cf-pips|cf-nav|data-a="col(?:Step)?"/);
    assert.match(desktop, /<\/table>[^]*data-a="submit"/);
    assert.doesNotMatch(desktop, /distance-calc-hint/);
    assert.doesNotMatch(C("fillMode='legs'; student()"), /distance-calc-hint/);
    assert.equal((desktop.match(/<th scope="row">/g) || []).length, n);
    C("cellSet('to',0,'11112223')");
    assert.equal(C('answers[1].from'), '11112223', 'an existing mobile point stays linked on desktop');
    C("answers[1].from='87654321'; delete answers[1]._afrom; cellSet('to',0,'11112224')");
    assert.equal(C('answers[1].from'), '87654321', 'a different manually entered value is preserved');
    C("answers[1].from=''; cellSet('to',0,'11112225'); cellSet('to',0,'11112226')");
    assert.equal(C('answers[1].from'), '11112226', 'an auto-filled value follows subsequent edits');
    cm.ctx.innerWidth = 390;
    C("subview='preview'"); const rv = C('student()'); assert.match(rv, /data-field-reveal/); assert.doesNotMatch(rv, /data-field-edit/); assert.match(rv, /class="rvt"/); assert.match(rv, /tukšs/);
    C("publicTask={...task(),given:defaultGiven()}; subview='form'; Object.assign(answers[0],{from:'76543210',to:'12345678',angle:'250',distance:'420',legend:'Testa leģenda',notes:'Testa piezīme',mark:'TEST'})");
    for (const field of ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark']) {
      const rendered = C(`cellInput('${field}',0)`);
      assert.match(rendered, /class="field-box"/);
      assert.match(rendered, /data-field-reveal/);
      assert.match(rendered, /data-field-edit[^>]*><svg/);
      assert.match(rendered, /readonly data-field-value/);
      assert.doesNotMatch(rendered, new RegExp(`value="${C(`cellGet('${field}',0)`)}"`));
    }
  }
  pass('"Kartīte" fill mode by points (start, KP…, finish) like the paper card; field types share reveal and edit controls and review omits editing controls');
  {
    const leader = await makeContext(), L = leader.run;
    L("refs=sampleRefs().slice(0,3); cfg.ptMode='custom'; cfg.ptCustom='A,B,C,A'; cfg.revealLimit=2; cfg.editLimit=1; cfg.fieldTypingSeconds=3; cfg.fieldRevealSeconds=1; cfg.limit=0; cfg.strict=false");
    assert.match(L('settings()'), /id="revealLimit".*id="editLimit"/);
    await L('publish(true)');
    const link = L('assignmentLink'), learner = await student(link), R = learner.run;
    R("tutorialDone=true; subview='form'");
    assert.equal(R('task().revealLimit'), 2);
    assert.equal(R('task().editLimit'), 1);
    assert.equal(R("commitLimitedAnswer('pt',0,'01230001').saved"), true);
    assert.equal(R("cellGet('to',2)"), '01230001');
    assert.equal(R("answerAllowance('to',2).mayEdit"), 1);
    assert.equal(R("fieldVisibilityMs('fieldTypingSeconds')"), 3000);
    assert.equal(R("fieldVisibilityMs('fieldRevealSeconds')"), 1000);
    assert.ok(R("commitLimitedAnswer('to',2,'12').error"));
    assert.equal(R("answerAllowance('from',0).mayEdit"), 1);
    assert.equal(R("consumeReveal('from',0).remaining"), 1);
    assert.equal(R("commitLimitedAnswer('to',2,'01230002').saved"), true);
    assert.equal(R("cellGet('pt',0)"), '01230002');
    assert.equal(R("answerAllowance('pt',0).mayEdit"), 0);
    assert.equal(R("answerAllowance('pt',1).mayReveal"), 2);
    assert.equal(R("commitLimitedAnswer('pt',0,'01230003').locked"), true);
    assert.doesNotMatch(R('cardForm()'), /01230002/);
    const reloaded = await student(link, learner.storage), V = reloaded.run;
    assert.equal(V("consumeReveal('pt',3).remaining"), 0);
    assert.equal(V("consumeReveal('from',0)"), undefined);
    assert.equal(V("answerAllowance('to',2).mayEdit"), 0);
    V("subview='preview'");
    assert.doesNotMatch(V('reviewList(task(),false) + sheet()'), /01230002/);
    assert.match(V('sheet()'), /data-field-reveal="to:2"/);
    V("subview='form'; incident={id:attempt}; incidentLink='test'; lockedUntil=Date.now()+60000; persistLock()");
    assert.equal(V("withFieldAction(()=>commitLimitedAnswer('pt',1,'99990001'))"), undefined);
    V("fieldUsage={}; restoreLock()");
    assert.equal(V("answerAllowance('pt',3).mayReveal"), 0);
    assert.equal(V("answerAllowance('pt',0).mayEdit"), 0);
    V("lockedUntil=0; localStorage.removeItem(lockKey())");
    V("publicTask={...publicTask,revealLimit:0,editLimit:0}; subview='form'");
    assert.equal(V("commitLimitedAnswer('pt',1,'99990001').saved"), true);
    assert.equal(V("consumeReveal('to',0)"), undefined);
    assert.equal(V("commitLimitedAnswer('to',0,'99990002').locked"), true);
    V("publicTask.revealLimit=2; publicTask.editLimit=1");
    assert.equal(V("commitLimitedAnswer('pt',2,'01230004').saved"), true);
    assert.equal(V("commitLimitedAnswer('from',2,'01230004').rejected"), true);
    assert.equal(V("cellGet('to',1)"), '');
    assert.equal(V("cellGet('from',2)"), '');
    leader.ctx.rejectedAnswers = JSON.parse(V('JSON.stringify(answers)'));
    assert.equal(L("assess({answers:rejectedAnswers}).rows[2].from.pts"), 0);
    assert.equal(V("comparableAnswer('angle','360')"), V("comparableAnswer('angle','0')"));
    assert.equal(V("comparableAnswer('mark','KOKS')"), V("comparableAnswer('mark','koks')"));
    assert.equal(V("answerAllowance('pt',2).mayEdit"), 0);
    assert.match(V('cardForm()'), /Atkārtota tā pati vērtība/);
    assert.match(V('reviewList(task(),false) + sheet()'), /Lauks bloķēts un nav aizpildīts/);
    assert.match(V('events.at(-1).type'), /Atkārtota/);
    await V("violation('Lūgta atļauja bloķēta lauka labošanai',{forced:true,fieldKey:answerUsageKey('pt',2,task())})");
    leader.ctx.fieldIncident = V('incidentLink');
    assert.equal((await L('importSubmission(fieldIncident,{quiet:true})')).kind, 'incident');
    await L('makeUnlock()');
    reloaded.ctx.fieldPermit = L('unlockToken');
    await V('verifyUnlock(fieldPermit)');
    assert.equal(V("answerAllowance('pt',2).mayEdit"), 1);
    assert.equal(V("answerAllowance('pt',0).mayEdit"), 0);
    assert.equal(V("answerAllowance('pt',0).mayReveal"), 0);
    assert.equal(V("commitLimitedAnswer('pt',2,'01230005').saved"), true);
    assert.equal(V("answerAllowance('pt',2).mayEdit"), 0);
    assert.equal(V("cellGet('from',2)"), '01230005');
    await assert.rejects(V('verifyUnlock(fieldPermit)'));
    L("cfg.revealLimit=null; cfg.editLimit=null; syncPublic()");
    assert.equal(L('JSON.parse(JSON.stringify(publicTask)).editLimit'), undefined);
    assert.equal(L('JSON.parse(JSON.stringify(publicTask)).revealLimit'), undefined);
    pass('field limits round-trip in the task and share independent counters across repeated points, reload and both review formats');
  }
  {
    const cm = await student(taskLink); const C = cm.run;
    C("publicTask={...publicTask,n:9,pts:['1','2','3','1','3','2','4','5','6','2']}; answers=empty()");
    C("cellSet('distance',0,'250'); cellSet('angle',2,'123'); cellSet('pt',0,'01230001'); cellSet('to',0,'01230002')");
    assert.equal(C('answers[2].to'), '01230001');
    assert.equal(C('answers[3].from'), '01230001');
    assert.equal(C("cellGet('pt',5)"), '01230002');
    assert.equal(C("cellGet('pt',9)"), '01230002');
    assert.equal(C("cellGet('pt',2)"), '');
    assert.equal(C('answers[0].distance'), '250');
    assert.equal(C('answers[2].angle'), '123');
    assert.equal(C('answers[3].distance'), '');
    C("cellSet('from',5,'02340002')");
    assert.equal(C('answers[8].to'), '02340002');
    C("cellSet('pt',9,'')");
    assert.equal(C('answers[0].to'), '');
    assert.equal(C('answers[5].from'), '');
    C("publicTask={...publicTask,n:3,pts:['A','B','C','A'],given:{...publicTask.given,from:true},values:[{from:'01230001'},{from:'01230002'},{from:'01230003'}]}; answers=empty()");
    assert.match(C("cellInput('pt',0)"), /readonly/);
    C("cellSet('pt',0,'99999999'); cellSet('pt',1,'09870002'); cellSet('pt',3,'09870001')");
    assert.equal(C('answers[0].from'), '01230001');
    assert.equal(C("cellGet('pt',1)"), '09870002');
    assert.equal(C('answers[0].to'), '09870002');
    assert.equal(C('answers[1].from'), '01230002');
    assert.equal(C("cellGet('pt',3)"), '09870001');
    assert.match(C("cellInput('distance',0)"), /distance-calc-hint/);
    pass('repeated point names link coordinate fields across the route and keep given fields and measurements separate');
  }
  {
    const cm = await student(taskLink); const C = cm.run;
    cm.ctx.innerWidth = 1280;
    C("publicTask.graded={from:true,angle:true}; publicTask.given={from:true}; answers=empty()");
    const progress = C("$('routeProgress')");
    assert.equal(C("legDone({angle:'370'},task())"), false);
    assert.equal(C("legDone({angle:'35',distance:'anything'},task())"), true);
    assert.doesNotMatch(C("course(task())"), /data-a="step"/);
    assert.match(C("course(task())"), /<span class="kp/);
    C("cellSet('angle',0,'35'); cellSet('angle',1,'25'); updateCourseProgress()");
    assert.equal(progress.textContent, `2/${C('task().n')}`);
    C("cellSet('angle',0,''); updateCourseProgress()");
    assert.equal(progress.textContent, `1/${C('task().n')}`);
    cm.ctx.innerWidth = 390;
    assert.match(C("course(task())"), /data-a="step"/);
    pass('route progress updates for valid graded fields and desktop markers are non-interactive');
  }
  {
    const ie = await makeContext(url, new Map()); const I = ie.run;
    I("refs=sampleRefs();cfg.instructors=['A. Kalns','B. Liepa']"); const h = I("insEditor('card')");
    assert.match(h, /data-ins="card:0"/); assert.match(h, /data-ins="card:1"/); assert.match(h, /insAdd/); assert.match(h, /insDel/); assert.match(h, /Dzēst visus/);
    I("insArr('card').splice(0,1);insChanged('card')"); assert.deepEqual(JSON.parse(I('JSON.stringify(insList())')), ['B. Liepa']);
    I("insArr('card').push('');insChanged('card')"); assert.equal(I('insList().length'), 1, 'empty box is not offered to students');
    I("insArr('def').push('C. Ozola')"); assert.match(I("insEditor('def')"), /C\. Ozola/);
  }
  pass('instructor list: one box per instructor, add, delete one, delete all');
  // Telefons bez šī uzdevuma: darbi glabājas šifrēti un tiek pārsūtīti uz datoru failā / tekstā.
  const ph = await makeContext(url, new Map()); ph.ctx.packet = packet; ph.ctx.packet2 = t2.ctx.packet2;
  assert.equal((await ph.run('importSubmission(packet,{quiet:true})')).kind, 'pending'); assert.equal((await ph.run('importSubmission(packet,{quiet:true})')).kind, 'pendingDup'); await ph.run('importSubmission(packet2,{quiet:true})');
  assert.equal(ph.run('pendingList().length'), 2); assert.ok(!ph.run('pendingFile()').includes('Testa izglītojamais'), 'phone file stays encrypted');
  await assert.rejects(ph.run("importSubmission('submit=AAAA')"), /bojāts/);
  const pc = await makeContext(url, instrStore); pc.ctx.file = ph.run('pendingFile()'); const cnt = await pc.run('importMany(file)'); assert.equal(cnt.dup + cnt.update + cnt.submission, 2); assert.equal(cnt.bad, 0);
  pass('phone without the task keeps submissions encrypted and passes them to the computer (file/text)');
  const pendingRestore = await makeContext();
  pendingRestore.ctx.backup = ph.run('backupJSON()');
  assert.match(await pendingRestore.run('importBackup(backup)'), /Atjaunoti šifrētie kodi: 2/);
  await pendingRestore.run('importBackup(backup)');
  assert.equal(pendingRestore.run('pendingList().length'), 2);
  const restoredCollector = await makeContext(url, pendingRestore.storage);
  assert.deepEqual(JSON.parse(restoredCollector.run('pendingFile()')).packets, JSON.parse(ph.run('pendingFile()')).packets);
  pass('backup restores submissions waiting for keys exactly once and keeps them encrypted');
  // Dators → telefons: uzdevums ar atslēgām un darbiem, šifrēts ar vienreizēju kodu, QR daļās.
  const h = await pc.run('makeHandover()'); assert.match(h.pin, /^\d{6}$/); assert.ok(h.frames.length >= 2 && h.frames.every(f => f.length < 700)); assert.ok(!h.sealed.includes('02158932'), 'answers are encrypted');
  const ph2 = await makeContext(url, new Map()); ph2.ctx.frames = h.frames.slice().reverse(); ph2.ctx.pin = h.pin;
  ph2.run('frames.forEach(f=>takeHandPart(f))'); assert.equal(ph2.run('handIn.parts.filter(Boolean).length'), h.frames.length);
  await assert.rejects(ph2.run("openHandover(handIn.parts.join(''), '000000'===pin?'111111':'000000')"), /Nepareizs kods/);
  await ph2.run("openHandover(handIn.parts.join(''), pin.slice(0,3)+' '+pin.slice(3))"); assert.equal(ph2.run('publicTask.id'), taskId); assert.ok(ph2.run('subs.length') >= 2); assert.ok(ph2.run('!!encPrivate'));
  ph2.ctx.packet = packet; assert.equal((await ph2.run('importSubmission(packet,{quiet:true})')).kind, 'dup');
  pass('computer → phone handover: one-time code, QR parts in any order, keys and results work on the phone');

  const csv = t2.run("resultsCSV('summary')"); assert.ok(csv.startsWith('﻿')); assert.ok(csv.includes('Testa izglītojamais;TEST;')); assert.ok(t2.run("resultsCSV('detail')").split('\r\n').length > 70);
  assert.equal(t2.run("csvCell('=1+1')"), "'=1+1"); pass('CSV export (Excel LV, formula injection guarded)');
  {
    const example = await makeContext(url);
    const R = example.run;
    R("refs = [blankLeg('00010002')]; subs = [{ id: 'test', name: 'Testa Izglītojamais', answers: [{ from: '00010003' }] }]; active = 0");
    example.ctx.cell = { setAttribute() {} };
    assert.match(R('review()'), /0001\u00a00003/);
    assert.match(R("showResultDetail('0:from', cell); $('detail').innerHTML"), /<dt>Ievadīts<\/dt>.*0001\u00a00003[\s\S]*<dt>Pareizi<\/dt>.*0001\u00a00002/);
    assert.match(R("resultsCSV('detail')"), /;00010003;00010002;/);
    assert.equal(R("resultValue('notes', '<piemērs>')"), '&lt;piemērs&gt;');
    pass('result comparison groups coordinate digits and preserves leading zeros and raw CSV values');
  }

  const backup = t2.run('backupJSON()'); const fresh = await makeContext(url, new Map()); fresh.ctx.b = backup; await fresh.run('importBackup(b)');
  await fresh.run(`activate(${JSON.stringify(t2.run('workspace.activeId'))})`); fresh.ctx.packet = packet; assert.equal(fresh.run('subs.length'), 2);
  fresh.run('subs=[]'); await fresh.run('importSubmission(packet)'); assert.equal(fresh.run('subs.length'), 1); pass('backup file restores tasks, keys and results on another device');

  await t2.run(`deleteTask(${JSON.stringify(other)})`); assert.equal(t2.run('Object.keys(workspace.tasks).length'), 1); pass('task can be deleted');


  // Vērtējums: apguves līmenis, balles, punkti.
  assert.equal(run('levelOf(80)'), 'AP'); assert.equal(run('levelOf(79)'), 'DA'); assert.equal(run('levelOf(50)'), 'DA'); assert.equal(run('levelOf(49)'), 'NA');
  run('cfg.levels={ap:90,da:60}'); assert.equal(run('levelOf(85)'), 'DA'); run('cfg.levels={ap:80,da:50}');
  assert.equal(run('gradeOf(100)'), 10); assert.equal(run('gradeOf(95)'), 10); assert.equal(run('gradeOf(94)'), 9); assert.equal(run('gradeOf(33)'), 4); assert.equal(run('gradeOf(0)'), 1);
  pass('AP/DA/NA levels and 10-point grades follow instructor thresholds');
  t2.run("cfg.points={...defaultPoints(),from:2,to:2}"); const pa = JSON.parse(t2.run('JSON.stringify((({points,total,pct})=>({points,total,pct}))(assess(subs[0])))'));
  assert.equal(pa.total, 11 * 8); assert.equal(pa.points, 88); assert.equal(pa.pct, 100);
  t2.run("cfg.nearCredit=50"); t2.ctx.sub = { answers: JSON.parse(t2.run('JSON.stringify(refs.map(r=>({from:r.from.slice(0,7)+String((+r.from[7]+1)%10),to:r.to,angle:r.angle,distance:r.distance,mark:r.mark})))')) };
  const half = t2.run('assess(sub)'); assert.ok(half.points < half.total && half.near > 0); t2.run('cfg.nearCredit=100;cfg.points=defaultPoints()');
  pass('points per field and partial credit for answers within tolerance');
  assert.equal(t2.run('subs[0].ins'), 'A. Kalns'); t2.run("subs.push({...cp(subs[0]),id:'x2',name:'Zane Ozola',group:'9.a',ins:'A. Bērziņa'})");
  t2.run("rf={g:'9.a',i:'',l:'',q:''}"); assert.equal(t2.run('shownIdx().length'), 1); assert.equal(t2.run('shownIdx()[0]'), 2); assert.ok(t2.run("resultsCSV('summary')").includes('Zane Ozola') && !t2.run("resultsCSV('summary')").includes(t2.run('subs[0].name')));
  t2.run("rf={g:'',i:'A. Bērziņa',l:'',q:''}"); assert.equal(t2.run('shownIdx()[0]'), 2); t2.run("rf={g:'',i:'',l:'',q:'zane'}"); assert.equal(t2.run('shownIdx().length'), 1); assert.ok(t2.run('review()').includes('Rāda 1 no 3'));
  t2.run("rf={g:'',i:'',l:'',q:''};"); pass('submission keeps instructor; results filter by group, instructor, level and name (table and CSV)');
  t2.run("rf={g:'',i:'',l:'',q:'ozo'}"); assert.ok(t2.run('review()').includes('<mark>Ozo</mark>'));
  t2.run("subs[subs.length-1].name='Žanis Bērziņš';rf={g:'',i:'',l:'',q:'berzins'}"); assert.equal(t2.run('shownIdx().length'), 1);
  t2.run("rf={g:'',i:'',l:'',q:''};rs='name'"); const nm = JSON.parse(t2.run('JSON.stringify(shownIdx().map(i=>subs[i].name))')); assert.deepEqual(nm, [...nm].sort((x, y) => x.localeCompare(y, 'lv')));
  t2.run("rs='new'"); assert.equal(t2.run('shownIdx()[0]'), t2.run('subs.length-1')); t2.run("rs='name'");
  t2.run("subs.pop()"); pass('person search ignores diacritics and highlights the match; results can be sorted');
  const csv2 = t2.run("cfg.gradeMode='abi';resultsCSV('summary')"); assert.ok(csv2.split('\r\n')[0].includes('Apguves līmenis;Balles')); pass('CSV includes chosen grading');

  // Kopīgais laiks grupai (pasaules pulkstenis).
  const tc = await makeContext(url, new Map()); tc.run('refs=sampleRefs();cfg.limit=20;cfg.prep=3');
  await tc.run('startSession()'); const w = JSON.parse(tc.run('JSON.stringify(windowOf(publicTask))'));
  assert.equal(w.start % 60000, 0); assert.ok(w.start - Date.now() >= 180000 && w.start - Date.now() <= 240000); assert.equal(w.end - w.start, 20 * 60000);
  pass('session starts on a whole minute after preparation time and lasts the set minutes');
  const early = await student(tc.run('assignmentLink')); assert.equal(early.run('phaseOf(task())'), 'before'); assert.match(early.run('student()'), /waitClock/); pass('student waits for the common start after the tutorial');
  tc.run('publicTask.start=Date.now()-60000;publicTask.end=Date.now()+60000'); await tc.run('publish(true)');
  const run2 = await student(tc.run('assignmentLink')); assert.equal(run2.run('phaseOf(task())'), 'running'); assert.ok(run2.run('timeLeft()') <= 60000); assert.doesNotMatch(run2.run('student()'), /waitClock/); pass('late scanner gets only the remaining common time');
  tc.run('publicTask.start=Date.now()-120000;publicTask.end=Date.now()-1000'); await tc.run('publish(true)');
  const late = await makeContext(tc.run('assignmentLink')); assert.match(late.run('student()'), /Darba laiks ir beidzies/); pass('code cannot be started after the time window');
  {
    const C = tc.run;
    const original = C('workspace.activeId'), originalQr = C('publicTask.id');
    C("title='Kontrolpunktu maršruts'; cfg.revealLimit=2; group='9.b'; saveWorkspace()");
    await C("nextGroup('9.c')");
    const session = C('workspace.activeId'), card = C('activeRecord().cardId');
    assert.equal(C('group'), '9.c');
    assert.equal(C('publicTask'), null);
    assert.equal(C('activeKeys'), null);
    assert.equal(C('page'), 'settings');
    assert.equal(C('cfg.revealLimit'), 2);
    assert.match(C('settings()'), /Publicēt nodarbību/);
    assert.equal(C('cardFamilies().length'), 1);
    assert.equal((C('tasksPage()').match(/Kontrolpunktu maršruts/g) || []).length, 1);
    C("cfg.limit=0; cfg.revealLimit=1");
    await C('publish(true)');
    assert.notEqual(C('publicTask.id'), originalQr);
    assert.equal(C('publicTask.revealLimit'), 1);
    assert.equal(C('settingsLocked()'), true);
    assert.match(C('settings()'), /session-settings" disabled/);
    const childLink = C('assignmentLink'), child = await student(childLink), K = child.run;
    K("tutorialDone=true; subview='form'; name='Testa Persona'; studentIns='Vadītājs'; saveDraft()");
    assert.match(K('cardForm()'), /type="text" data-field-entry=/);
    assert.doesNotMatch(K('cardForm()'), /type="password"|name="route-/);
    assert.match(K('cardForm()'), /autocomplete="off"/);
    K("commitLimitedAnswer('pt',0,'12345678')");
    assert.match(K('cardForm()'), /readonly data-field-value[^]*hidden/);
    assert.doesNotMatch(K('cardForm()'), />Atklāt(?: |<)/);
    assert.doesNotMatch(K('cardForm()'), /12345678/);
    K("studentSchool='Skola'");
    tc.ctx.groupIncident = await K("encryptPacket({kind:'incident', task:task().id, id:'group-attempt', incidentId:'group-incident', name:'Testa Persona', type:'Tests', until:Date.now()+60000})");
    await K('submit()');
    tc.ctx.groupPacket = K('packetLink');
    assert.equal((await C('importSubmission(groupIncident,{quiet:true})')).kind, 'incident');
    assert.equal(C('incidents.length'), 1);
    assert.equal((await C('importSubmission(groupPacket,{quiet:true})')).kind, 'submission');
    await C(`activate("${original}")`);
    assert.equal(C('subs.length'), 0);
    await C(`activate("${session}")`);
    assert.equal(C('subs.length'), 1);
    await C("nextGroup('9.d')");
    assert.equal(C('cfg.revealLimit'), 2);
    assert.equal(C('incidents.length'), 0);
    assert.equal(C('subs.length'), 0);
    await C(`activate("${card}")`);
    C("cfg.revealLimit=4; saveWorkspace()");
    await C("nextGroup('9.e')");
    assert.equal(C('cfg.revealLimit'), 4);
    await C(`activate("${session}")`);
    assert.equal(C('cfg.revealLimit'), 1);
    const copy = await makeContext(url, tc.storage);
    assert.equal(copy.run('cardFamilies().length'), 1);
    assert.equal(copy.run('subs.length'), 1);
    const handoff = await C('makeHandover()');
    const phone = await makeContext();
    phone.ctx.groupHandoff = handoff;
    await phone.run('openHandover(groupHandoff.sealed,groupHandoff.pin)');
    assert.equal(phone.run('activeRecord().cardId'), card);
    assert.equal(phone.run('workspace.tasks[activeRecord().cardId].cardTemplate'), true);
    assert.equal(phone.run('subs.length'), 1);
    pass('group drafts inherit the card defaults, freeze on publication, and keep QR, results and transfers separate');
  }
  {
    const old = await makeContext(), O = old.run;
    O("title='Vecais maršruts'; group='A'; refs=sampleRefs(); var source=workspace.activeId");
    await O('publish(true)');
    const first = O('publicTask.id');
    await O("duplicateTask(source,{title,group:'B',keepPlan:true})");
    O('title=workspace.tasks[source].title'); // Vecajā versijā kopijai grupas izveidē nebija unikāla nosaukuma.
    await O('publish(true)');
    const second = O('publicTask.id');
    const moved = await makeContext(url, old.storage), M = moved.run;
    assert.equal(M('cardFamilies().length'), 1);
    assert.equal(M('cardFamilies()[0].sessions.length'), 2);
    assert.deepEqual(JSON.parse(M('JSON.stringify(cardFamilies()[0].sessions.map(x=>x.published.id).sort())')), [first,second].sort());
    pass('legacy group copies with a recorded source share one card while preserving both assignment IDs');
  }

  {
    const leader = await makeContext(), L = leader.run;
    L("title='Kontrolpunktu maršruts'; saveWorkspace(); var original=workspace.activeId");
    await L('createTask(false, true)');
    const card = L('workspace.activeId'), defaultTitle = L('title');
    assert.match(L("$('instructorControls').innerHTML"), /createMenu[\s\S]*data-a="newTask"[\s\S]*data-a="newGroup"/);
    const change = leader.documentListeners.get('change')[0];
    const input = { id: 'title', dataset: {}, value: '  KONTROLPUNKTU   MARŠRUTS  ' };
    await change({ target: input });
    assert.equal(L('title'), defaultTitle);
    assert.match(L("$('cardTitleError').textContent"), /jau pastāv/);
    input.value = 'Pārbaudes maršruts';
    await change({ target: input });
    assert.equal(L('title'), 'Pārbaudes maršruts');
    await L("createGroupSession(workspace.activeId, 'Testa grupa', '')");
    assert.equal(L('title'), 'Pārbaudes maršruts');
    assert.match(L('qrPage()'), /id="grpName"/);
    await L(`duplicateTask('${card}', {title: 'pārbaudes maršruts'})`);
    assert.equal(L('title'), 'pārbaudes maršruts (2)');
    await L("mergeTasks({ importCard: {...newRecord(), id: 'importCard', title: 'Kontrolpunktu maršruts'} })");
    assert.equal(L('workspace.tasks[original].title'), 'Kontrolpunktu maršruts');
    assert.equal(L('workspace.tasks.importCard.title'), 'Kontrolpunktu maršruts (2)');
    L(`workspace.tasks.importCard.title = workspace.tasks[original].title; saveWorkspace()`);
    const reloaded = await makeContext(url, leader.storage);
    assert.equal(reloaded.run('new Set(cardFamilies().map(({card}) => cardTitleKey(card.title))).size'), 4);
    pass('unique card titles are validated and allocated without splitting group sessions');
  }

  {
    const leader = await makeContext(), L = leader.run;
    L(`title='Testa kartīte'; saveWorkspace(); var rootCardId=workspace.activeId`);
    await L("createGroupSession(rootCardId, 'Testa grupa A', '')");
    L(`publicTask={}; saveWorkspace()`);
    await L("createGroupSession(rootCardId, 'Testa grupa B', '')");
    L(`publicTask={start:Date.now()-120000,end:Date.now()-30000,limit:1}; saveWorkspace()`);
    await L("createGroupSession(rootCardId, 'Testa grupa C', '')");
    await L('createTask(false, true)');
    await L('activate(rootCardId)');
    const menu = L('taskSwitcher()');
    const cards = menu, sessions = L('groupPicker()');
    assert.doesNotMatch(menu, /id="taskSwitch"/);
    assert.match(cards, /label="Publicētie uzdevumi"><option[^>]*>Testa kartīte<\/option>/);
    assert.match(cards, /label="Melnraksti un kopijas"/);
    assert.equal((cards.match(/>Testa kartīte</g) || []).length, 1);
    assert.match(sessions, /label="Aktīvās grupas"><option[^>]*>Testa grupa A/);
    assert.match(sessions, /label="Vēl nav sāktas"><option[^>]*>Testa grupa C/);
    assert.match(sessions, /label="Beigušās"><option[^>]*>Testa grupa B/); assert.match(sessions, /Bez grupas — kartītes iestatījumi/);
    L("page='review'"); L('render()'); assert.match(L("$('main').innerHTML"), /class="page-head"[^]*id="taskSwitch"/);
    pass('header selects only the card; the group picker sits in the page title of results, overview, violations, permissions and settings');
  }

  {
    const leader = await makeContext(), L = leader.run;
    L("window.scrollY = 350; window.scrollTo = pos => window.scrollY = pos.top; var firstTask = workspace.activeId; page = 'editor'; render()");
    L("window.scrollY = 410; rowIndex = 1; render()");
    await L("createTask(false, true)");
    L("page = 'settings'; render(); window.scrollY = 20");
    assert.equal(L('canGoBackInstructor()'), true);
    await L('goBackInstructor()');
    assert.equal(L('page'), 'editor');
    assert.equal(L('workspace.activeId'), L('firstTask'));
    assert.equal(L('window.scrollY'), 410);
    assert.equal(L('rowIndex'), 1);
    await L('goBackInstructor()');
    assert.equal(L('page'), 'home');
    assert.equal(L('canGoBackInstructor()'), false);
    pass('instructor back restores the preceding view, active card and scroll without adding a forward entry');
  }

  {
    const phone = await makeContext(), P = phone.run;
    phone.ctx.File = require('node:buffer').File;
    P(`navigator.userAgent = 'iPhone'; var sharedFiles = 0, downloads = 0, backupFile;
       downloadFile = (...args) => { downloads++; backupFile = args; };
       navigator.canShare = ({files}) => files[0].type === 'application/json';
       navigator.share = async ({files}) => { sharedFiles++; backupFile = files[0]; throw {name:'AbortError'}; }`);
    assert.match(await P('exportBackup()'), /atcelta/);
    assert.ok(!P('workspace.lastBackup'));
    assert.equal(P("readDiagnostics().filter(x => x.outcome === 'backup_exported').length"), 0);
    P(`navigator.share = async ({files}) => { sharedFiles++; backupFile = files[0]; }`);
    assert.match(await P('exportBackup()'), /nodota saglabāšanai/);
    assert.equal(P('downloads'), 0);
    assert.equal(P('sharedFiles'), 2);
    assert.match(P('backupFile.name'), /^routecheck-rezerves-kopija-.*\.json$/);
    assert.equal(JSON.parse(await P('backupFile.text()')).format, 'routecheck-backup');
    const savedAt = P('workspace.lastBackup');
    const reopened = await makeContext(url, phone.storage);
    assert.equal(reopened.run('workspace.lastBackup'), savedAt);
    P(`navigator.userAgent = 'Macintosh'; navigator.maxTouchPoints = 5; navigator.canShare = () => false`);
    await assert.rejects(() => P('exportBackup()'), /nevar atvērt/);
    assert.equal(P('downloads'), 0);
    assert.equal(P('workspace.lastBackup'), savedAt);
    P(`navigator.maxTouchPoints = 0`);
    assert.match(await P('exportBackup()'), /lejupielādēta/);
    assert.equal(P('downloads'), 1);
    assert.equal(JSON.parse(P('backupFile[1]')).format, 'routecheck-backup');
    pass('Apple mobile backups use native file sharing, preserve cancellation and avoid a blob download fallback');
  }

  // Izglītojamā ievades validācija.
  const sv = (await student(taskLink)).run;
  assert.equal(sv("sanitizeField('from','02a31-8901x9')"), '02318901'); assert.equal(sv("sanitizeField('angle','12,5,3°')"), '12,53'); assert.equal(sv("sanitizeField('distance','350 m')"), '350'); assert.equal(sv("sanitizeField('mark','x'.repeat(50)).length"), 20);
  pass('input keeps only allowed characters and length');
  assert.equal(sv("fieldError('from','0231890')"), 'Vajag tieši 8 ciparus (tagad 7)'); assert.equal(sv("fieldError('from','')"), 'Aizpildi šo lauku'); assert.equal(sv("fieldError('angle','361')"), 'Ievadi grādus no 0 līdz 360, bez °');
  assert.equal(sv("fieldError('distance','0')"), 'Ievadi metrus (skaitlis lielāks par 0), bez m'); assert.equal(sv("fieldError('notes','')"), ''); assert.equal(sv("fieldError('angle','126,5')"), '');
  pass('field errors say exactly what is wrong; optional fields may stay empty');
  sv("name='A';studentGroup=''"); assert.ok(sv('nameError()')); assert.ok(sv('groupError()')); sv("name='Anna Bērziņa';studentGroup='9.b';studentIns='A. Kalns'"); assert.equal(sv('nameError()+groupError()'), ''); sv("studentIns=''"); assert.match(sv('whoError()'), /nodarbību vadītāj/); assert.ok(!sv('calcView()').includes('Mērogs') && !sv('calcScaleAllowed()'), 'students get only the plain calculator'); sv("studentIns='A. Kalns'");
  assert.equal(sv('cardErrors().length'), 11 * 6); sv("answers.forEach((a,i)=>Object.assign(a,{from:'02158932',to:'02318901',angle:'341',distance:'100',mark:'RC',legend:'Koks'}));answers[3].to='123'"); assert.equal(sv('cardErrors().length'), 1); assert.equal(sv('cardErrors()[0][0]'), 3);
  pass('whole card is checked before review and points to the first error');

  // Iziešana no darba lapas.
  const lv = await student(taskLink); const L = lv.run; L("name='Anna Bērziņa';studentGroup='9.b';studentIns='A. Kalns'");
  assert.equal(L('task().leaves'), 3);
  lv.ctx.navigator.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
  lv.ctx.document.hidden = false;
  const blur = lv.windowListeners.get('blur')[0], focus = lv.windowListeners.get('focus')[0];
  blur();
  assert.equal(L("$('blackout').hidden"), false);
  assert.equal(L('leaveCount'), 1);
  lv.ctx.document.hidden = true;
  lv.documentListeners.get('visibilitychange').forEach(fn => fn());
  lv.windowListeners.get('pagehide').forEach(fn => fn());
  blur();
  assert.equal(L('leaveCount'), 1);
  assert.equal(JSON.parse(lv.storage.get('routecheck:draft:' + taskId)).leaveCount, 1);
  lv.ctx.document.hidden = false;
  focus();
  assert.equal(L("$('blackout').hidden"), true);
  blur(); assert.equal(L('leaveCount'), 2); assert.ok(L('lockedUntil<=Date.now()')); assert.match(L('notice'), /2\. reize no 3/);
  focus(); blur(); assert.ok(L('lockedUntil>Date.now()')); assert.match(L('incident.type'), /3 reizes/);
  focus(); assert.equal(L("$('blackout').hidden"), true); assert.match(L('student()'), /Darbs apturēts/);
  pass('desktop focus loss uses the leave limit, even with a visible page, and overlapping browser events count once');
  {
    const phone = await student(taskLink), P = phone.run;
    phone.ctx.window.matchMedia = () => ({ matches: true });
    const field = {tagName:'INPUT', closest: () => ({}), matches: () => true};
    field.blur = () => {
      phone.ctx.document.activeElement = null;
      phone.documentListeners.get('focusout').forEach(fn => fn({target:field}));
    };
    phone.ctx.document.activeElement = field;
    let logoPressed = false;
    phone.documentListeners.get('pointerdown').forEach(fn => fn({target:{closest: selector => selector === '[data-kb-close]'}, preventDefault: () => { logoPressed = true; }}));
    assert.equal(logoPressed, true);
    assert.equal(P('leaveCount'), 0, 'closing with the logo only blurs the input');
    assert.equal(P("events.some(e=>e.type.includes('Tastatūra'))"), false);
    P('publicTask.leaves=2');
    phone.ctx.document.hasFocus = () => false;
    phone.windowListeners.get('blur')[0]();
    assert.equal(P('leaveCount'), 1, 'window focus loss counts while the page is still visible');
    assert.equal(P("$('blackout').hidden"), false);
    let prevented = false;
    phone.documentListeners.get('beforeinput').forEach(fn => fn({preventDefault: () => { prevented = true; }}));
    assert.equal(prevented, true);
    phone.ctx.document.hidden = true;
    phone.documentListeners.get('visibilitychange').forEach(fn => fn());
    assert.equal(P('leaveCount'), 1, 'hiding the page during the same departure does not count again');
    phone.ctx.document.hidden = false;
    phone.documentListeners.get('visibilitychange').forEach(fn => fn());
    assert.equal(P("$('blackout').hidden"), false, 'a visible but unfocused window stays covered');
    phone.ctx.document.hasFocus = () => true;
    phone.windowListeners.get('focus')[0]();
    assert.equal(P("$('blackout').hidden"), true);
    phone.ctx.document.hasFocus = () => false;
    phone.windowListeners.get('blur')[0]();
    assert.equal(P('leaveCount'), 2);
    assert.ok(P('lockedUntil>Date.now()'));
    assert.match(P('incident.type'), /2 reizes/);
    assert.equal(P(`flagged({events:[{type:'Tastatūra aizvērta ar tastatūras pogu, nevis ar rīka logo'}]}).length`), 0);
  }
  pass('the keyboard logo leaves the mobile work open; a window blur counts once and enforces the leader’s limit');
  const noLeaveLimit = await student(taskLink);
  noLeaveLimit.run('publicTask.leaves=0');
  noLeaveLimit.windowListeners.get('blur')[0]();
  assert.equal(noLeaveLimit.run('leaveCount'), 0);
  assert.equal(noLeaveLimit.run('lockedUntil'), 0);
  const lv2 = await student(taskLink); lv2.run("name='Anna Bērziņa';hiddenAt=Date.now()-5000;saveDraft()");
  const lv3 = await makeContext(taskLink, lv2.storage);
  await new Promise(r => setTimeout(r, 10));
  assert.equal(lv3.run('leaveCount'), 1);
  const reopenedAfterLeave = await makeContext(taskLink, lv3.storage);
  assert.equal(reopenedAfterLeave.run('leaveCount'), 1);
  pass('a legacy pending leave is counted once when the work is reopened');
  run('cfg.leaveLimit=0'); assert.equal(run('draftTask().leaves'), 0); run('cfg.leaveLimit=3'); pass('instructor can switch leave counting off');

  // Jaunais RouteWrite aizver kartīti; vecā pārlūka labotais QR vēl ir saņemams.
  const ed = await student(taskLink); ed.run("name='Ilze Liepa';studentGroup='9.b';studentIns='A. Kalns';answers.forEach(a=>Object.assign(a,{from:'02158932',to:'02318901',angle:'341',distance:'100',mark:'RC'}));subview='preview'"); await ed.run('submit()'); t2.ctx.p1 = ed.run('packetLink');
  const before = t2.run('subs.length'); await t2.run('importSubmission(p1,{quiet:true})');
  assert.equal(ed.run('answers.length'), 0);
  assert.doesNotMatch(ed.run('student()'), /data-v="review"/);
  await ed.run('submit()'); assert.equal(ed.run('packetLink'), t2.ctx.p1);
  t2.ctx.oldAttempt = ed.run('completionView.attempt');
  t2.ctx.p2 = await t2.run(`encryptPacket({id:oldAttempt,task:publicTask.id,name:'Ilze Liepa',group:'9.b',ins:'A. Kalns',
    a:refs.map(r=>fields.map(([k])=>k==='angle'?'342':r[k]||''))})`);
  assert.equal((await t2.run('importSubmission(p2,{quiet:true})')).kind, 'update'); assert.equal(t2.run('subs.length'), before + 1); assert.equal(t2.run("subs.find(s=>s.name==='Ilze Liepa').answers[0].angle"), '342');
  assert.equal((await t2.run('importSubmission(p2,{quiet:true})')).kind, 'dup'); pass('corrected resubmission replaces the old version; identical one is a duplicate');
  // Testa skats nepublicētam uzdevumam: uzreiz rezultāts, uzdevums netiek publicēts.
  const pv = await makeContext(url, new Map()); pv.run("refs=sampleRefs();page='student';resetStudent();tutorialDone=true;subview='preview';name='Tests Testiņš';studentGroup='T';studentSchool='Testa skola';studentIns='A. Kalns';answers=demo()"); await pv.run('submit()');
  assert.equal(pv.run('subview'), 'testResult'); assert.equal(pv.run('publicTask'), null); pass('instructor preview shows a test result without publishing');
  assert.ok(/class="rvt trt"/.test(pv.run('student()')) && /tr-tile/.test(pv.run('student()')) && /student wide/.test(pv.run('student()'))); pass('test result is a per-leg table with summary tiles and uses the full width');

  // Koordinātu atkārtojums pamācībā (spēle).
  const cr = await makeContext(taskLink); const R = cr.run;
  assert.deepEqual(JSON.parse(R('JSON.stringify(tutorialSteps())')), ['start', 'angle', 'submit', 'game', 'point', 'rules']);
  R("coordEx={sx:47,sy:37,cx:4,cy:5,fx:2,fy:7,q:5,seed:5}"); assert.equal(R("coordAnswer('c4')"), '4737'); assert.equal(R("coordAnswer('c8')"), '47423757');
  assert.match(R("coordFeedback('c4','3747')"), /Secība/); assert.match(R("coordFeedback('c8','4742')"), /8 ciparus/);
  pass('coordinate answers follow "mājā iekšā, pa trepēm augšā"; feedback names the wrong part');
  R("coordEx.kx=1;coordEx.ky=2;tutorialStep=3;resetGame();tutorialNext()"); assert.equal(R('tutorialKey()'), 'game'); assert.match(R('tutorialError'), /trīs tuvinājumos/);
  assert.equal(R('gameTap(2,2)'), false); assert.match(R('game.msg'), /pa kreisi/); assert.equal(R('gameTap(1,1)'), false); assert.match(R('game.msg'), /augstāk.*iezīmēta/);
  assert.equal(R('gameTap(1,2)'), true); assert.equal(R('game.found'), true); assert.ok(!R('czDigits()').includes('>4<'), 'digits are not revealed by tapping');
  R("game.inX='37';game.inY='47'"); assert.equal(R('czCheck()'), false); assert.match(R('game.msg'), /secība/i); R("game.inX='47';game.inY='38'"); assert.equal(R('czCheck()'), false); assert.match(R('game.msg'), /Y nav pareizs/); R("game.inX='47';game.inY='37'"); assert.equal(R('czCheck()'), true);
  R('game.found=false;game.got=1;game.stage=2'); assert.equal(R('gameTap(5,5)'), false); assert.equal(R('gameTap(4,5)'), true); R("game.inX='4';game.inY='5'"); assert.equal(R('czCheck()'), true);
  R('game.found=false;game.got=2;game.stage=3'); assert.equal(R('gameTap(2,7)'), true); R("game.inX='2';game.inY='7'"); assert.equal(R('czCheck()'), true); R('game.found=false;game.got=3;game.stage=4');
  R("tutorialCoord='47423757';tutorialNext()"); assert.equal(R('tutorialKey()'), 'point'); pass('game: tap the right cell, read and type X/Y yourself at km, 100 m and 10 m, then type 8 digits');
  R('game.pt=[20,20];tutorialNext()'); assert.equal(R('tutorialKey()'), 'point'); R('game.pt=SYMBOLS.tree.p.slice();tutorialNext()'); assert.equal(R('tutorialKey()'), 'rules'); pass('symbol point must be tapped at the right place');
  assert.ok(R("[1,2,3].every(n=>(game.stage=n, gameStep().includes('data-cell'))) && czSvg(2).includes('czMap') && pointStep().includes('svg')")); pass('game drawings render at every zoom level');
  assert.match(R('czSvg(0)'), /data-terrain-level="1"[^>]+opacity="0"/);
  assert.match(R('czSvg(1)'), /data-terrain-level="1"[^>]+opacity="1"/);
  assert.match(R('czSvg(2)'), /data-terrain-level="2"[^>]+opacity="1"/);
  const originOf = level => /data-local-terrain transform="([^"]+)"/.exec(R(`czSvg(${level})`))[1];
  assert.equal(originOf(0), originOf(1));
  assert.equal(originOf(1), originOf(2));
  const midZoom = await makeContext(taskLink);
  midZoom.run("tutorialStep=tutorialSteps().indexOf('game');game.got=1;game.busy=true;saveDraft()");
  const resumedZoom = await makeContext(taskLink, midZoom.storage);
  assert.equal(resumedZoom.run('game.stage'), 2);
  assert.equal(resumedZoom.run('game.got'), 1);
  pass('reopening during a completed coordinate zoom resumes at the next scale');
  run('cfg.coordReview=false'); assert.equal(run('draftTask().rev'), 0); run('cfg.coordReview=true'); pass('instructor can hide the coordinate review');

  // Skaņas signāls apturētam darbam.
  assert.equal(run('draftTask().alarm'), 1); run('cfg.alarm=false'); assert.equal(run('draftTask().alarm'), 0); run('cfg.alarm=true;cfg.strict=false'); assert.equal(run('draftTask().alarm'), 0); run('cfg.strict=true');
  const al = await student(taskLink); al.run("name='Anna Bērziņa';studentGroup='9.b';studentIns='A. Kalns'"); await al.run('violation("tests")'); assert.ok(al.run('lockedUntil>Date.now()')); al.run('stopAlarm()'); assert.equal(al.run('alarmTimer'), null);
  pass('alarm setting is part of the task; locking does not fail without audio');

  // Publicēta uzdevuma iestatījumi maināmi līdz sākumam / pirmajam darbam.
  const ps = await makeContext(url, new Map()); ps.run('refs=sampleRefs()'); await ps.run('publish(true)');
  assert.equal(ps.run('settingsLocked()'), false); ps.run('cfg.alarm=false;cfg.leaveLimit=5;syncPublic()'); assert.equal(ps.run('publicTask.alarm'), 0); assert.equal(ps.run('publicTask.leaves'), 5);
  ps.run('publicTask.start=Date.now()'); assert.equal(ps.run('settingsLocked()'), true); ps.run('cfg.alarm=true;syncPublic()'); assert.equal(ps.run('publicTask.alarm'), 0);
  pass('published task settings can change until the time starts or the first work arrives');
  // 6.10: cita izglītojamā iesnieguma QR izglītojamā ierīcē — incidents; savs iesniegums — nē.
  const fs1 = await student(taskLink); fs1.run("name='Anna Bērziņa';studentGroup='9.b';studentIns='A. Kalns';tutorialDone=true;subview='form';saveDraft()");
  assert.ok(fs1.run('studentDrafts().length') > 0, 'draft remembers the task'); fs1.run('packetLink=' + JSON.stringify(packet) + ';saveDraft()');
  assert.equal(await fs1.run('foreignSubmission(' + JSON.stringify(packet) + ')'), true); assert.equal(fs1.run('lockedUntil>Date.now()'), false); assert.equal(fs1.run('subview'), 'sent');
  fs1.run("packetLink='';subview='form';saveDraft()"); assert.equal(await fs1.run('foreignSubmission(' + JSON.stringify(packet) + ')'), true); assert.ok(fs1.run('lockedUntil>Date.now()'));
  assert.match(fs1.run('incident.type'), /cita izglītojamā/); assert.match(fs1.run('student()'), /Apturēšanas iemesls.*cita izglītojamā iesnieguma QR/); fs1.run('stopAlarm()');
  pass('opening another student\'s submission QR during work locks the device as an incident; own QR does not');
  const fs2 = await student(taskLink); fs2.run("name='Anna Bērziņa';studentGroup='9.b';studentIns='A. Kalns';tutorialDone=true;subview='sent';packetLink='#submit=xyz';saveDraft()");
  assert.equal(await fs2.run('foreignSubmission(' + JSON.stringify(packet) + ')'), true); assert.equal(fs2.run('lockedUntil>Date.now()'), false); assert.equal(fs2.run('foreignWarn'), true);
  assert.match(fs2.run('student()'), /cita izglītojamā iesniegums/); fs2.run('foreignWarn=false');
  assert.equal(fs2.run("draftActive({startedAt:Date.now()-4*3600000,at:Date.now()-4*3600000},{})"), false); assert.equal(fs2.run("draftActive({startedAt:Date.now()-60000},{})"), true);
  assert.equal(fs2.run("draftActive({startedAt:Date.now()},{start:Date.now()-7200000,end:Date.now()-3600000,limit:60})"), false);
  pass('after submitting, after the time ends or hours later it is only a warning, no lock');
  assert.equal(run('instructorDevice()'), true); pass('instructor device opens submission QR as transfer, not as incident');
  assert.match(run('calcMode.toString()'), /=== 'float' \? 'float' : 'dock'/); pass('calculator opens as a side panel by default');
  assert.ok(fs1.run('studentTheme()')); assert.equal(run('studentTheme()'), false); pass('student pages get only system/light/OLED styles');
  fs1.run("lockedUntil=0;foreignWarn=false;fillMode='card';colIdx=0;subview='form'"); assert.match(fs1.run('student()'), /cf-nav one/); pass('first column: one full-width navigation button');
  fs1.run("answers=empty();step=task().n-1;fillMode='card'"); fs1.run("document.querySelector=()=>null"); await fs1.run("(async()=>{})()"); fs1.run("visited=new Set()");
  { const before = fs1.run('step'); fs1.run("(()=>{const t=task(),i=answers.findIndex(x=>!legDone(x,t));fillMode='legs';step=i<0?0:i;})()"); assert.equal(fs1.run('step'), 0); void before; }
  pass('switching from card to legs opens the first unfinished leg, not the last one');
  assert.ok(Object.keys(run('SCENES')).length >= 5 && run("(previewScene='foreignAfter', devicePage())").includes('Tu dari') && run('devicePage()').includes('Kad notiek')); run("previewScene='start'"); pass('preview has a situation menu with what the student sees and what to do');
  assert.ok(run('!!SCENES.feedback') && run("feedbackData({id:'a1',name:'Anna',answers:demo()}).r.length") === run('refs.length')); pass('simulation includes the student result screen (same data as the result QR, no correct answers)');
  for (const data of [taskLink, incidentLink, run("link('unlock',unlockToken)"), packet]) assert.ok(qrVersion(run, data) > 0); pass('QR matrix generation for all four packet types');
  const invalid = await makeContext(url + '#task=invalid'); assert.equal(invalid.run('standalone'), true); assert.equal(invalid.run('page'), 'unlockError'); pass('malformed public link fails closed');
  const old = await makeContext(url + '#task=' + Buffer.from(JSON.stringify({ id: 'x', n: 3, key: { kty: 'RSA' } })).toString('base64url')); assert.match(old.run('notice'), /3\.4/); pass('old 3.4 task link gives a clear message');
  {
    const diagStore = new Map(), diag = await makeContext(url, diagStore);
    assert.doesNotMatch(diag.run('aboutPage()'), /diagnosticsExport/);
    diag.run("logDiagnostic('submission', 'pending'); logDiagnostic('submission', 'pending')");
    assert.equal(JSON.parse(diag.run('diagnosticsJSON()')).events.length, 1);
    diag.run("logDiagnostic('submission', 'ārpus atļauto kodu saraksta'); logDiagnostic('constructor', 'pending')");
    for (let i = 0; i < 4; i++) assert.equal(diag.run('tapAbout()'), false);
    assert.equal(diag.run('tapAbout()'), true);
    assert.match(diag.run('aboutPage()'), /Esat izstrādātāja režīmā/);
    assert.match(diag.run('aboutPage()'), /diagnosticsExport/);
    diag.run("for (let i = 0; i < DIAGNOSTIC_LIMIT + 5; i++) logDiagnostic('unlock', i % 2 ? 'wrong_attempt' : 'no_active_lock')");
    const log = JSON.parse(diag.run('diagnosticsJSON()'));
    assert.equal(log.events.length, diag.run('DIAGNOSTIC_LIMIT'));
    assert.deepEqual(Object.keys(log.events[0]), ['time', 'event', 'outcome', 'version']);
    assert.equal(log.v, 2);
    assert(!diag.run('backupJSON()').includes('wrong_attempt'));
    const savedDiag = await makeContext(url, diagStore);
    assert.equal(savedDiag.run('developerMode'), true);
    savedDiag.run('setDeveloperMode(false)');
    assert.doesNotMatch(savedDiag.run('aboutPage()'), /diagnosticsExport/);
    assert.equal(JSON.parse(savedDiag.run('diagnosticsJSON()')).events.length, diag.run('DIAGNOSTIC_LIMIT'));
    assert.equal((await makeContext(url, diagStore)).run('developerMode'), false);
    pass('hidden diagnostics mode requires five taps and exports only bounded local events');
  }
  {
    const ownLog = JSON.parse(run('diagnosticsJSON()'));
    const studentLog = JSON.parse(r('diagnosticsJSON()'));
    assert.ok(ownLog.events.some(e => e.event === 'unlock' && e.outcome === 'signed'));
    assert.ok(studentLog.events.some(e => e.event === 'unlock' && e.outcome === 'unlocked'));
    for (const log of [ownLog, studentLog]) {
      const content = JSON.stringify(log);
      for (const secret of [packet, token, r('completionView.attempt'), 'Testa izglītojamais', '02178934']) assert.ok(!content.includes(secret));
    }
    pass('instructor and student unlock diagnostics contain outcomes without submission data');
  }
  {
    const computer = await makeContext(), phone = await makeContext();
    const A = computer.run, B = phone.run;
    await A('createTask(true)');
    A("cfg.limit=20;title='Datu privātuma tests'");
    await A('startSession()');
    const cardId = A('workspace.activeId'), taskId = A('publicTask.id');
    const hand = await A('makeHandover()');
    const submitted = await A("encryptPacket({id:id(),task:publicTask.id,name:'Testa Persona',a:refs.map(r=>fields.map(([k])=>r[k]||''))})");
    phone.ctx.submitted = submitted; phone.ctx.handover = hand;
    assert.equal((await B('importSubmission(submitted,{quiet:true})')).kind,'pending');
    await B('openHandover(handover.sealed,handover.pin)');
    await B('retryPendingOnReceive()');
    B('removeSubmission(workspace.activeId,subs[0].id)');
    await B('deleteTask(workspace.activeId)');
    const first = JSON.parse(A('diagnosticsJSON()')).events;
    const second = JSON.parse(B('diagnosticsJSON()')).events;
    const sent = first.find(e => e.outcome === 'device_created');
    const opened = second.find(e => e.outcome === 'device_opened');
    assert.ok(sent.ref);
    assert.deepEqual([opened.cardId,opened.taskId,opened.ref,opened.keys], [cardId,taskId,sent.ref,'both']);
    const pending = second.find(e => e.outcome === 'pending');
    const received = second.find(e => e.outcome === 'received');
    assert.ok(pending.ref);
    assert.equal(pending.ref,received.ref);
    assert.equal(received.taskId,taskId);
    assert.ok(first.some(e => e.outcome === 'session_scheduled' && e.taskId === taskId));
    assert.ok(second.some(e => e.event === 'task' && e.outcome === 'deleted' && e.cardId === cardId && e.taskId === taskId));
    assert.ok(second.some(e => e.event === 'submission' && e.outcome === 'deleted' && e.cardId === cardId));
    const serialized = JSON.stringify([first,second]);
    for (const secret of [hand.sealed,submitted,'Datu privātuma tests','Testa Persona']) assert.ok(!serialized.includes(secret));
    const legacy = await makeContext(url,new Map([['routecheck:diagnostics:v1',JSON.stringify([{at:Date.now(),event:'copy',outcome:'backup_imported'}])]]));
    assert.equal(JSON.parse(legacy.run('diagnosticsJSON()')).events[0].outcome,'backup_imported');
    pass('activity logs correlate transfers and queued QR across devices and preserve earlier history');
  }
  {
    const sender = await makeContext(), receiver = await makeContext();
    const A = sender.run, D = receiver.run;
    await A("refs=sampleRefs();cfg.limit=20;publish(true)");
    const sessionId = A('workspace.activeId');
    const beforeStart = await A("makeShare('session','synthetic-session')");
    const makePacket = "encryptPacket({id:'same-attempt-id', task:publicTask.id, name:'Testa Persona', group:'Testa grupa', a:refs.map(r=>fields.map(([k])=>String(r[k] ?? '')))})";
    receiver.ctx.incomingPacket = await A(makePacket);
    await D('refs=sampleRefs();publish(true)');
    const otherTaskId = D('workspace.activeId');
    receiver.ctx.otherPacket = await D(makePacket);
    assert.equal((await D('importSubmission(otherPacket,{quiet:true})')).kind, 'submission');
    receiver.ctx.onScan = null;
    receiver.ctx.lastFlash = null;
    D('openScanOverlay = async o => { onScan = o.onCode }; scanFlash = (...args) => { lastFlash = args }');
    await D('startBatchScan()');
    await D('onScan(incomingPacket)');
    assert.equal(D('pendingList().length'), 1);
    receiver.ctx.beforeStart = beforeStart.sealed;
    await D("openShare(beforeStart,'synthetic-session')");
    assert.equal(D('publicTask.start'), undefined);
    A('publicTask.start=Date.now()-60000;publicTask.end=Date.now()+19*60000;saveWorkspace()');
    receiver.ctx.liveShare = (await A("makeShare('session','synthetic-session')")).sealed;
    await D("openShare(liveShare,'synthetic-session')");
    assert.equal(D('publicTask.start'), A('publicTask.start'));
    assert.equal(D('publicTask.end'), A('publicTask.end'));

    await D('onScan(incomingPacket)');
    assert.equal(D('lastFlash[0]'), 'ok');
    assert.equal(D('pendingList().length'), 0);
    assert.equal(D('subs.length'), 1);
    assert.equal(D('activeRecord().id'), sessionId);
    await D('onScan(incomingPacket)');
    assert.match(D('lastFlash[2]'), /^Jau saņemts uzdevumam/);
    assert.match(D('scanLogHtml()'), /Dzēst rezultātu/);
    await D(`activate(${JSON.stringify(otherTaskId)})`);
    assert.equal(D(`removeSubmission(${JSON.stringify(sessionId)},'same-attempt-id')`), true);
    assert.equal(D('subs.length'), 1);
    await D('onScan(incomingPacket)');
    assert.equal(D('lastFlash[0]'), 'ok');
    assert.equal(D('workspace.activeId'), sessionId);
    receiver.ctx.incidentPacket = await A("encryptPacket({kind:'incident', task:publicTask.id, id:'same-attempt-id', incidentId:'scan-incident', name:'Testa Persona', type:'Atvērts cita izglītojamā iesnieguma QR kods', until:Date.now()+60000})");
    await D('onScan(incidentPacket)');
    assert.equal(D('lastFlash[0]'), 'warn');
    assert.match(D('lastFlash[2]'), /cita izglītojamā iesnieguma/);
    assert.match(D('scanLogHtml()'), /Atvērt incidentu/);
    assert.equal(D('incidents.length'), 1);
    assert.equal(D('subs.length'), 1);
    await D('makeUnlock()');
    assert.ok(D('unlockToken'));
    pass('live handover keeps the original timer and lets a pending QR be rescanned, deleted, rescanned again, and handles incidents separately');
  }
  {
    const learner = await student(taskLink);
    const L = learner.run;
    L("publicTask.strict=false; const exitEvent={prevented:false, preventDefault(){this.prevented=true;}}; confirmWorkExit(exitEvent)");
    assert.equal(L('exitEvent.prevented'), true);
    L("subview='sent'; exitEvent.prevented=false; confirmWorkExit(exitEvent)");
    assert.equal(L('exitEvent.prevented'), false);
    assert.match(L('student()'), /Skenēt rezultāta QR/);
    pass('browser exit confirmation covers in-progress work without strict mode and stops after submission');
  }
  {
    const share = await run("makeShare('card','synthetic-linked-share')");
    const linkReceiver = await makeContext(share.link);
    assert.equal(linkReceiver.run('page'), 'shareOpen');
    assert.equal(linkReceiver.run('standalone'), true);
    assert.equal(linkReceiver.run("!!localStorage.getItem(WS_KEY)"), false);
    linkReceiver.ctx.token = share.sealed;
    await assert.rejects(linkReceiver.run("openShare(token,'wrong',{directLink:true})"), /Nepareiza parole/);
    assert.equal(linkReceiver.run("!!localStorage.getItem(WS_KEY)"), false);
    const learner = await student(taskLink);
    learner.run('saveDraft()');
    const onShare = await makeContext(share.link, learner.storage);
    assert.equal(onShare.run('page'), 'student');
    assert.equal(onShare.run('publicTask.id'), taskId);
    const onRoot = await makeContext(url, learner.storage);
    assert.equal(onRoot.run('page'), 'student');
    const invalidQR = await makeContext(url + '#unknown-qr');
    assert.equal(invalidQR.run('page'), 'invalidLink');
    assert.equal(invalidQR.run('standalone'), true);
    pass('share and unknown QR links keep instructor navigation hidden and active student work is restored');
  }
  {
    const keydown = t.documentListeners.get('keydown').at(-1);
    const scroll = { scrollWidth: 960, clientWidth: 600, scrollLeft: 130 };
    let prevented = false;
    const event = { target: { closest: selector => selector === '.rs-scroll' ? scroll : null }, preventDefault() { prevented = true; } };
    keydown({ ...event, key: 'ArrowRight' });
    assert.equal(prevented, true);
    assert.ok(scroll.scrollLeft > 130);
    keydown({ ...event, key: 'ArrowLeft' });
    assert.equal(scroll.scrollLeft, 130);
    prevented = false;
    keydown({ ...event, key: 'ArrowLeft', altKey: true });
    keydown({ ...event, key: 'ArrowRight', target: {} });
    scroll.clientWidth = scroll.scrollWidth;
    keydown({ ...event, key: 'ArrowRight' });
    assert.equal(prevented, false);
    assert.equal(scroll.scrollLeft, 130);
    pass('result table arrows scroll within the table and preserve shortcuts and page keys');
  }
  {
    const attrs = new Map(), button = { dataset: { a: 'toggleDesktopNav' }, setAttribute: (name, value) => attrs.set(name, value) };
    const clickToggle = async () => {
      const event = { target: { closest: selector => selector === '[data-a]' ? button : null } };
      for (const listener of t.documentListeners.get('click')) await listener(event);
    };
    await clickToggle();
    assert.equal(attrs.get('aria-expanded'), 'false');
    assert.equal(attrs.get('data-tooltip'), 'Atvērt sānu navigāciju');
    assert.doesNotMatch(run("renderTop(); $('top').innerHTML"), /toggleDesktopNav/);
    const sidebar = run("renderNav(); $('navControls').innerHTML");
    assert.ok(sidebar.includes('>Izvēlne</h2>'));
    assert.match(sidebar, /aria-controls="nav" aria-expanded="false"/);
    assert.match(run("$('nav').innerHTML"), /data-tooltip="Pārskats"/);
    assert.doesNotMatch(run("$('top').innerHTML + $('nav').innerHTML + $('navControls').innerHTML"), /\stitle=/);
    await clickToggle();
    assert.equal(attrs.get('aria-expanded'), 'true');
    assert.equal(attrs.get('data-tooltip'), 'Sakļaut sānu navigāciju');
    assert.equal(run('navCollapsed'), false);
    pass('desktop navigation keeps its collapsed state across rendering and can reopen');
  }
  {
    const attrs = new Map(), button = { setAttribute: (name, value) => attrs.set(name, value) };
    t.ctx.internetButton = button;
    assert.equal(run('connectionUnavailable()'), false);
    assert.match(run('devicePage()'), /id="devClock">[0-9]{2}:[0-9]{2}/);
    run('togglePreviewConnection(internetButton)');
    assert.equal(attrs.get('aria-checked'), 'false');
    assert.match(run('devicePage()'), /offline=1/);
    const preview = await makeContext(url + '?preview=1&offline=1');
    assert.equal(preview.run('connectionUnavailable()'), true);
    assert.match(preview.run("$('connectionNote').textContent"), /Bezsaistē/);
    assert.equal(run('connectionUnavailable()'), false);
    run('togglePreviewConnection(internetButton)');
    assert.equal(attrs.get('aria-checked'), 'true');
    assert.match(run('devicePage()'), /offline=0/);
    pass('preview connection can be switched independently of the instructor');
  }
  {
    const handlers = new Map(), pending = [];
    let online = true, body = '<html lang="lv">Aktuālā versija</html>';
    const shellURL = url + 'index.html', privacyURL = url + 'privatums.html', files = new Map([
      [shellURL, new Response('<html lang="lv">Iepriekšējā versija</html>')],
      [privacyURL, new Response('<html lang="lv">Privātuma politika</html>')],
    ]);
    const cache = {
      match: async key => files.get(key.url || key)?.clone(),
      addAll: async requests => requests.forEach(request => files.set(request.url, new Response('Cached scanner'))),
      put: async (key, value) => files.set(key, value)
    };
    const self = { location: { href: url + 'sw.js' }, addEventListener: (type, handler) => handlers.set(type, handler) };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), {
      self, URL, Request, Response, Set, caches: { open: async () => cache },
      fetch: async () => { if (!online) throw new Error('offline'); return new Response(body, { headers: { 'Content-Type': 'text/html' } }); }
    });
    let response;
    const dispatch = (url, method = 'GET') => {
      response = undefined;
      handlers.get('fetch')({ request: { url, method, mode: 'navigate' }, respondWith: value => { response = value; }, waitUntil: promise => pending.push(promise) });
      return response;
    };
    assert.match(await (await dispatch(url + '?preview=1')).text(), /Aktuālā versija/);
    await Promise.all(pending);
    online = false;
    assert.match(await (await dispatch(url + '?present=1')).text(), /data-offline="true".*Aktuālā versija/);
    assert.match(await (await dispatch(privacyURL)).text(), /Privātuma politika/);
    assert.equal(await (await dispatch(url + 'js/vendor/jsQR.js')).text(), 'Cached scanner');
    assert.equal(dispatch(url + '?t=123', 'HEAD'), undefined);
    assert.equal(dispatch('https://example.test/Other/'), undefined);
    pass('offline shell uses the latest saved public app and never serves a server clock response');
  }
  {
    const instructor = await makeContext(url);
    const session = new Map();
    let reloads = 0;
    instructor.ctx.sessionStorage = { getItem: key => session.get(key), setItem: (key, value) => session.set(key, value) };
    instructor.ctx.location.reload = () => { reloads++; };
    const i = instructor.run;
    assert.equal(html.match(/<meta name="routecheck-version" content="([^"]+)">/)[1], i('VERSION'));
    i("readyUpdate = '9.0.0'; lastUpdateActivity = Date.now() - 16000; title = 'Jauna kartīte'");
    i("page = 'editor'; applyReadyUpdate();");
    i("page = 'home'; updateActions = 1; applyReadyUpdate(); updateActions = 0");
    i("standalone = true; applyReadyUpdate(); standalone = false");
    i("publicTask = { limit: 10, start: now() - 1000, end: now() + 10000 }; applyReadyUpdate(); publicTask = null");
    assert.equal(reloads, 0);
    const saved = instructor.storage.get(i('WS_KEY'));
    instructor.storage.set(i('WS_KEY'), 'other tab');
    i('applyReadyUpdate()');
    assert.equal(reloads, 0);
    assert.equal(instructor.storage.get(i('WS_KEY')), 'other tab');
    instructor.storage.set(i('WS_KEY'), saved);
    i('applyReadyUpdate(); applyReadyUpdate()');
    assert.equal(reloads, 1);
    assert.equal(i("JSON.parse(localStorage.getItem(WS_KEY)).tasks[workspace.activeId].title"), 'Jauna kartīte');
    pass('background update waits for the idle instructor overview and saves before reloading once');
  }
  {
    const preview = await makeContext(url + '?preview=1');
    const view = preview.run;
    view("const about = $('studentAbout'); about.showModal = () => { about.open = true; };");
    assert.match(view("renderTop(); $('top').innerHTML"), /data-calc-open="1"[^]*data-a="studentAbout"/);
    view('showStudentAbout()');
    assert.equal(view('about.open'), true);
    assert.match(view('about.innerHTML'), /RouteWrite[^]*Zaļa līnija[^]*Sarkana līnija/);
    assert.match(view('about.innerHTML'), /Skenēt rezultāta QR/);
    assert.match(view('about.innerHTML'), /data-a="privacy"[^>]+aria-controls="studentPrivacy"/);
    assert.doesNotMatch(view('about.innerHTML'), /target="_blank"|href="privatums\.html"/);
    assert.match(view("renderFoot(); $('foot').innerHTML"), /data-a="privacy"[^>]+aria-controls="studentPrivacy"/);
    assert.doesNotMatch(view('about.innerHTML'), /developerTap|diagnosticsExport/);
    assert.equal(view('page'), 'student');
    assert.doesNotMatch(run("renderTop(); $('top').innerHTML"), /data-a="studentAbout"/);
    pass('student About dialog shares the connection guide without changing the learner view');
  }
  {
    const english = await makeContext(url, new Map([['routecheck:language', 'en']]));
    const en = english.run;
    assert.equal(en('uiLanguage'), 'en');
    assert.match(en("renderNav(); $('nav').innerHTML"), /Overview[^]*Learner view/);
    assert.match(en('gradingCard()'), /Grading method/);
    assert.match(en('studentStartPage()'), /Scan QR/);
    assert.match(en('privacyControl()'), /Privacy policy/);
    english.ctx.originalName = 'Par rīku';
    assert.equal(en('uiText`<span>Par rīku</span><b>${originalName}</b>`'), '<span>About</span><b>Par rīku</b>');
    assert.equal(en("uiMessage('Instruktors atbloķēja darbu')"), 'The session leader unlocked the work');
    en('standalone = true; page = "student"; renderFoot()');
    assert.doesNotMatch(en("$('foot').innerHTML"), /target="_blank"/);
    english.ctx.innerWidth = 1280;
    assert.equal(en('calcMode()'), 'dock');
    english.ctx.innerWidth = 390;
    assert.equal(en('calcMode()'), 'full');
    pass('English UI keeps saved values unchanged, with learner privacy and calculator modes');
  }
  {
    const learner = await student(taskLink), view = learner.run;
    view("name='Testa Izglītojamais'; studentGroup='Testa grupa'; studentIns='Testa nodarbību vadītājs'; fillMode='legs'");
    assert.match(view('student()'), /Lieto rīka kalkulatoru/);
    let pointerPrevented = false;
    const field = { dataset: { cell: 'distance:0' }, closest: selector => selector === '[data-cell]' ? field : null };
    for (const listener of learner.documentListeners.get('pointerdown')) {
      listener({ target: field, preventDefault() { pointerPrevented = true; } });
    }
    assert.equal(pointerPrevented, false, 'coordinate tutorial must not intercept student card input');

    view("const reminder = $('studentReminder'); reminder.showModal = () => { reminder.open = true; }; showStudentReminder();");
    assert.match(view('reminder.innerHTML'), /Darba izpildes noteikumi[^]*Kalkulators/);
    assert.doesNotMatch(view('reminder.innerHTML'), /Koordinātu spēle/);
    assert.equal(view('subview'), 'form');
    const finishedId = view('task().id'), originalDraftKey = view('draftKey()');
    await view('submit()');
    const original = view('completionView');
    assert.equal(learner.storage.has(originalDraftKey), false);
    const returned = await makeContext(url, learner.storage);
    assert.equal(returned.run('page'), 'student');
    assert.equal(returned.run('subview'), 'sent');
    assert.equal(returned.run('packetLink'), original.packetLink);
    const fromScanPage = await makeContext(url + '#scan-task', learner.storage);
    assert.equal(fromScanPage.run('subview'), 'sent');
    assert.equal(fromScanPage.run('packetLink'), original.packetLink);
    view("const transition = $('studentTransition'); transition.dataset = {}; transition.showModal = () => { transition.open = true; }; transition.close = () => { transition.open = false; }; window.scrollTo = () => {};");
    view("showStudentTransition('new'); transition.close(); confirmStudentTransition();");
    assert.equal(view('subview'), 'sent');
    view("showStudentTransition('new'); confirmStudentTransition();");
    assert.equal(view('page'), 'studentStart');
    assert.match(view('studentStartPage()'), /Skenēt QR/);
    assert.equal(view(`readCompletion('${finishedId}').closed`), true);
    assert.equal((await makeContext(taskLink, learner.storage)).run('page'), 'studentStart');
    const nextTask = await makeContext(url);
    const nextLink = await nextTask.run("refs = sampleRefs(); title = 'Nākamais uzdevums'; publish(true).then(() => assignmentLink)");
    const next = await makeContext(nextLink, learner.storage);
    next.run("tutorialStep = 1; tutorialAngle = '126'; tutorialDistance = '35'; saveDraft()");
    const oldTab = returned.run;
    oldTab("name = 'Vecākas cilnes autosaglabāšana'; saveDraft()");
    const reopened = await makeContext(url, learner.storage);
    assert.equal(reopened.run('publicTask.title'), 'Nākamais uzdevums');
    assert.equal(reopened.run('packetLink'), '');
    assert.deepEqual(reopened.run('[tutorialStep,tutorialAngle,tutorialDistance]').join(','), '1,126,35');
    assert(reopened.run('studentDrafts()').every(draft => !draft.packetLink));
    pass('student QR reopens within the retention window and new-task confirmation destroys the receipt');
  }
  {
    const teacher = await makeContext(url);
    const I = teacher.run;
    const original = await I("refs = sampleRefs(); publish(true).then(() => assignmentLink)");
    assert.equal(I('publicTask.calc'), undefined);
    assert.match(I('settings()'), /data-cfg="allowCalculator" checked/);
    const updated = await I("cfg.allowCalculator = false; syncPublic(); publish(true).then(() => assignmentLink)");
    assert.equal(I('publicTask.calc'), 0);
    const learner = await makeContext(updated);
    const L = learner.run;
    assert.equal(L('studentCalculatorAllowed()'), false);
    assert.doesNotMatch(L("renderTop(); $('top').innerHTML"), /data-calc-open/);
    assert.doesNotMatch(L("tutorialStep = tutorialSteps().length - 1; tutorial()"), /Izmēģini iebūvēto kalkulatoru/);
    L("tutorialAgree = true; tutorialCalcOpened = false; tutorialNext()");
    assert.equal(L('tutorialDone'), true);
    L('openCalc()');
    assert.equal(L('calc.open'), false);
    L("name = 'Testa Izglītojamais'; studentGroup = 'A'; studentSchool = 'Testa skola'; studentIns = 'Testa nodarbību vadītājs'; fillMode = 'legs'");
    assert.doesNotMatch(L('student()'), /Lieto rīka kalkulatoru/);
    assert.doesNotMatch(L("fillMode = 'card'; student()"), /Lieto rīka kalkulatoru/);
    assert.equal((await makeContext(original)).run('studentCalculatorAllowed()'), true);
    assert.match(I("renderTop(); $('top').innerHTML"), /data-calc-open/);
    const restored = await makeContext(url, teacher.storage);
    assert.equal(restored.run('cfg.allowCalculator'), false);
    const enabled = await I("cfg.allowCalculator = true; syncPublic(); publish(true).then(() => assignmentLink)");
    assert.equal((await makeContext(enabled)).run('studentCalculatorAllowed()'), true);
    pass('assignment calculator setting follows the updated QR and the lesson tutorial allows work without a calculator');
  }
  {
    const teacher = await makeContext(url);
    const I = teacher.run;
    const original = await I("refs = sampleRefs(); publish(true).then(() => assignmentLink)");
    assert.match(I('settings()'), /data-cfg="showPaperCard" checked/);
    const old = await makeContext(original);
    const review = "tutorialDone = true; subview = 'preview'; paperView = true; student()";
    assert.match(old.run(review), /class="sheet-wrap"/);
    const updated = await I("cfg.showPaperCard = false; syncPublic(); publish(true).then(() => assignmentLink)");
    assert.equal(I('publicTask.paper'), 0);
    const student = await makeContext(updated);
    const html = student.run(review);
    assert.doesNotMatch(html, /data-a="paperView"|class="sheet-wrap"/);
    assert.match(html, /Iesniegt darbu/);
    const restored = await makeContext(url, teacher.storage);
    assert.equal(restored.run('cfg.showPaperCard'), false);
    const enabled = await I("cfg.showPaperCard = true; syncPublic(); publish(true).then(() => assignmentLink)");
    assert.match((await makeContext(enabled)).run(review), /class="sheet-wrap"/);
    pass('assignment paper review setting hides both choices and keeps older QR codes compatible');
  }
  {
    const teacher = await makeContext(url);
    const I = teacher.run;
    I("title = 'Simulācijas aktīvā kartīte'; group = 'Testa grupa'; school = 'Testa skola'; refs = sampleRefs().slice(0, 3); given.from = true; cfg.allowCalculator = false; cfg.showPaperCard = false; refs[0].notes = 'Neizsūtāma pareizā atbilde'; saveWorkspace()");
    const localSimulation = await makeContext(url + '?preview=1&sc=sent', new Map(teacher.storage));
    assert.equal(localSimulation.run('subview'), 'sent');
    assert.match(localSimulation.run('packetLink'), /#simwork=/);
    assert.match(localSimulation.run('student()'), /qrcanvas/);
    const phoneLink = await I('phoneSimulationLink()');
    teacher.ctx.phoneLink = phoneLink;
    const qr = await I("unpackObj(extract(phoneLink, 'sim'))");
    assert.equal(qr.n, 3);
    assert.equal(qr.calc, 0);
    assert.equal(qr.paper, 0);
    assert.ok(qr.values[0].from);
    assert.equal(JSON.stringify(qr).includes('Neizsūtāma pareizā atbilde'), false);
    assert.equal(qr.ek, undefined);
    const phone = await makeContext(phoneLink);
    const P = phone.run;
    phone.ctx.innerWidth = 1280;
    assert.match(P('cardForm()'), /class="cf-table"/);
    phone.ctx.innerWidth = 844;
    phone.ctx.window.matchMedia = () => ({ matches: true });
    assert.match(P('cardForm()'), /class="cf-pips"/);
    assert.match(P('cardForm()'), /data-cell="pt:0"/);
    assert.equal(P('task().title'), 'Simulācijas aktīvā kartīte');
    assert.equal(P('task().school'), 'Testa skola');
    assert.match(P('tutorial()'), /Izlaist visu pamācību/);
    P('tutorialNext(); tutorialNext()');
    assert.equal(P('tutorialStep'), 2);
    P('tutorialStep = tutorialSteps().length - 1; tutorialNext()');
    assert.equal(P('tutorialDone'), true);
    assert.equal(P('whoError()'), '');
    P("subview = 'preview'");
    assert.doesNotMatch(P('student()'), /data-a="paperView"/);
    assert.equal(await P('askSubmit()'), false);
    assert.match(P('student()'), /data-slide="submitForce"/);
    assert.equal(P('packetLink'), '');
    assert.equal(await P('askSubmit(true)'), true);
    assert.equal(P('subview'), 'sent');
    assert.match(P('packetLink'), /#simwork=/);
    await assert.rejects(I('importSubmission(' + JSON.stringify(P('packetLink')) + ')'), /kods/);
    const simulatedCardTitle = P('task().title');
    P('openStudentStart()');
    assert.equal(P('page'), 'studentStart');
    assert.match(P('studentStartPage()'), /data-a="scanStudentTask"/);
    P('window.scrollTo = () => {}');
    await P('scanStudentTask()');
    assert.equal(P('page'), 'student');
    assert.equal(P('task().title'), simulatedCardTitle);
    assert.equal(P('tutorialDone'), false);
    assert.equal(I('subs.length'), 0);
    assert.equal(phone.storage.size, 0);
    pass('unpublished and phone simulations show submission QR without writing or exposing a real assignment');
  }
  {
    const coach = await makeContext(url);
    const C = coach.run;
    await C("refs=sampleRefs().slice(0,3); cfg.allowCalculator=false; publish(true)");
    assert.match(C('devicePage()'), /Simulācijas vide[^]*Reāla izpilde/);
    assert.match(C("previewRules='real'; devicePage()"), /preview=1[^"]*real=1/);
    assert.doesNotMatch(C('devicePage()'), /data-a="scene"/);
    const realModeLinks = [url+'?preview=1&real=1&sc=sent', await C('phoneSimulationLink()')];
    for (const link of realModeLinks) {
      const practice = await makeContext(link, new Map(coach.storage));
      const R = practice.run;
      assert.equal(R('subview'), 'tutorial');
      assert.equal(R('task().ek'), undefined);
      assert.doesNotMatch(R('student()'), /tutorialSkip|Izlaist/);
      R('tutorialNext(); tutorialNext()');
      assert.equal(R('tutorialKey()'), 'angle');
      assert.match(R('tutorialError'), /126/);
      R('for (let i=0; i<10 && !tutorialDone; i++) { tutorialSolve(); tutorialNext(); }');
      assert.match(R('student()'), /Vispirms tavi dati/);
      await assert.rejects(R('askSubmit()'), /vārdu un uzvārdu/);
      R("name='Testa Persona'; studentGroup='A'; studentSchool='Testa skola'; studentIns='Testa Vadītājs'; subview='preview'");
      assert.equal(await R('askSubmit()'), false, 'an incomplete practice card requires confirmation');
      assert.equal(await R('askSubmit(true)'), true);
      assert.match(R('packetLink'), /#simwork=/);
      assert.match(R('student()'), /data-a="receiveDemo"[^>]*>Simulēt saņemšanu<small[^>]*>Tikai simulācijā/);
      assert.equal(R('localStorage.getItem(draftKey())'), null);
      assert.match(R("subview='form'; lockedUntil=Date.now()+10000; student()"), /data-a="testUnlock"[^>]*>Atbloķēt testu<small[^>]*>Tikai simulācijā/);
    }
    assert.equal(C('subs.length'), 0);
    pass('real task practice enforces the full learner workflow in both simulator entry points without saving a result');
  }
  {
    const coach = await makeContext(url);
    const link = await coach.run("refs=sampleRefs().slice(0,3); publish(true).then(() => assignmentLink)");
    const start = await makeContext(url + '#scan-task');
    const R = start.run;
    assert.match(R('studentStartPage()'), /Darbina[^]*id="assignmentEntry"/);
    for (const [value, message] of [
      ['', /Ielīmē uzdevuma saiti/], ['AB-123', /vēl nav pieejami/],
      ['https://example.test/RouteCheck/#result=wrong', /Nederīga uzdevuma saite/]
    ]) assert.throws(() => R(`assignmentEntryHash(${JSON.stringify(value)})`), message);
    start.ctx.pasted = '  ' + link + '  ';
    assert.equal(R('assignmentEntryHash(pasted)'), new URL(link).hash);
    assert.equal(R('assignmentEntryHash(assignmentEntryHash(pasted))'), new URL(link).hash);
    const input = R("$('assignmentEntryValue')"), button = {};
    Object.assign(input, { value: start.ctx.pasted, removeAttribute() {} });
    R('window.scrollTo = () => {}');
    await start.documentListeners.get('submit')[0]({
      target: { id: 'assignmentEntry', isConnected: true, querySelector: () => button },
      preventDefault() {}
    });
    assert.equal(R('page'), 'student');
    assert.equal(R('taskHash'), new URL(link).hash);
    assert.equal(R('localStorage.getItem(draftKey()) !== null'), true);
    const english = await makeContext(url+'#scan-task', new Map([['routecheck:language','en']]));
    assert.match(english.run('studentStartPage()'), /Powered by[^]*Task link or code/);
    pass('RouteWrite start screen opens pasted task links and explains the reserved short code format');
  }
  {
    const coach = await makeContext(url);
    const C = coach.run;
    assert.match(C("renderTop(); $('top').innerHTML"), /data-a="languageDialog"/);
    C("const langDialog = $('languageDialog'); langDialog.showModal = () => { langDialog.open = true; }; showLanguageDialog()");
    assert.match(C('langDialog.innerHTML'), /Latviešu[^]*English/);
    const link = await C("refs=sampleRefs().slice(0,3); cfg.limit=20; publish(true).then(() => assignmentLink)");
    const learner = await student(link), L = learner.run;
    let reloads = 0;
    learner.ctx.window.location = { reload() { reloads++; } };
    L("name='Testa Dalībnieks'; answers[0].from='02158932'; leaveCount=1; page='student'; renderTop()");
    assert.match(L("$('top').innerHTML"), /data-a="studentAbout"[^]*data-a="languageDialog"/);
    const started = L('startedAt'), originalAttempt = L('attempt');
    L("changeLanguage('en')");
    assert.equal(reloads, 1);
    for (const fn of learner.windowListeners.get('blur')) fn();
    for (const fn of learner.windowListeners.get('pagehide')) fn();
    assert.equal(L('leaveCount'), 1);
    const restored = await makeContext(link, learner.storage), R = restored.run;
    assert.equal(R('uiLanguage'), 'en');
    assert.equal(R('attempt'), originalAttempt);
    assert.equal(R('startedAt'), started);
    assert.equal(R('answers[0].from'), '02158932');
    assert.equal(R('leaveCount'), 1);
    assert.equal(R('guarding()'), true);
    assert.match(R("tutorialStep=0; tutorial()"), /Private browsing is not allowed[^]*task rules still apply/);
    assert.match(L("tutorialStep=0; tutorial()"), /Privātais režīms nav atļauts[^]*spēkā arī privātajā režīmā/);
    pass('language is available in both headers and preserves a live learner attempt and leave count');
    { const css = fs.readFileSync(path.join(root, 'css/main.css'), 'utf8'), rjs = fs.readFileSync(path.join(root, 'js/ui/render.js'), 'utf8');
      assert.match(css, /body\.instructor \.mobile-instructor-nav\{position:fixed;left:0;right:0;bottom:0\}/); assert.match(css, /padding-bottom:var\(--mnav-h/); assert.match(rjs, /--mnav-h/); }
    pass('phone instructor bar is fixed and the page reserves its measured height so the footer is never hidden');
    {
      const g = await makeContext(), G = g.run;
      G("refs=sampleRefs();title='Grupu tests';saveWorkspace()");
      const card = G('workspace.activeId');
      G(`addGroupSession('${card}','9.a','Testa skola',{prep:2,limit:20})`); G(`addGroupSession('${card}','9.b','',{prep:0,limit:0})`);
      assert.equal(G('workspace.activeId'), card);
      const ids = JSON.parse(G(`JSON.stringify(['9.a','9.b'].map(x=>groupSessions('${card}').find(r=>r.group===x).id))`));
      assert.equal(G(`groupPhase(workspace.tasks['${ids[0]}'])`), 'draft');
      assert.match(G('qrPage()'), /data-a="grpStart"[^]*data-a="grpAdd"/);
      await G(`activate('${ids[0]}')`); await G('startSession()'); G('saveWorkspace()');
      assert.equal(G(`groupPhase(workspace.tasks['${ids[0]}'])`), 'before'); assert.ok(G(`groupActive(workspace.tasks['${ids[0]}'])`));
      assert.match(G('qrPage()'), /data-a="grpPresent"[^]*data-a="ask" data-v="grpEnd:/);
      assert.doesNotMatch(G('qrPage()'), /id="qrGroup"/); assert.match(G('qrPage()'), /data-grp-row="[^"]+"[^]*class="grp-qr"[^]*id="qrcanvas"/); G('qrCollapsed=true'); assert.doesNotMatch(G('qrPage()'), /id="qrcanvas"/); G('qrCollapsed=false');
      assert.throws(() => G(`dangerFor('${ids[0]}')`), /aktīva/);
      assert.throws(() => G(`dangerFor('${card}')`), /aktīvas grupas/);
      await G(`activate('${ids[1]}')`); await G('publish(true)'); G('saveWorkspace()');
      assert.equal(G(`groupPhase(workspace.tasks['${ids[1]}'])`), 'open');
      G(`workspace.tasks['${ids[1]}'].closed=Date.now()`);
      assert.equal(G(`groupPhase(workspace.tasks['${ids[1]}'])`), 'ended'); assert.equal(G(`sessionCategory(workspace.tasks['${ids[1]}'])`), 'ended');
      const d = G(`dangerFor('${ids[1]}')`); assert.equal(d.action, 'delTask'); assert.match(d.title, /9\.b/);
      assert.match(G('dangerCode()'), /^[A-HJ-NP-Z2-9]{5}$/);
      G(`dangerReq={...dangerFor('${ids[1]}'),code:'ABCDE',slid:false}`); assert.match(G('dangerHtml()'), /data-slide="dangerSlid"[^]*disabled/);
      assert.equal(G('dangerReady()'), false);
      assert.throws(() => G(`dangerFor('__all__')`), /aktīvas grupas/);
    }
    pass('groups: added in advance without switching, Start shows QR and timer, active groups cannot be deleted, ended ones need slider and code');
    {
      const legacy = { v: 4, activeId: 'c1', tasks: { c1: { id: 'c1', created: 1, title: 'Plāna kartīte', group: '', school: '', refs: [], cfg: { plan: [{ g: '8.a', school: 'S', prep: 2, limit: 15 }, { g: '8.b', used: 5 }, { g: '' }] }, given: {}, graded: {}, subs: [], incidents: [] } } };
      const m = await makeContext(url, new Map([['routecheck:v4:workspace', JSON.stringify(legacy)]])), M = m.run;
      const sess = JSON.parse(M("JSON.stringify(groupSessions(cardRootId(workspace.tasks.c1)).map(r=>[r.group,r.cfg.prep,r.cfg.limit]))"));
      assert.deepEqual(sess, [['8.a', 2, 15]]); assert.equal(M('workspace.tasks.c1.cfg.plan'), undefined);
    }
    pass('old prepared-group rows become groups in the Groups list (migration)');
    {
      const c = await makeContext(), C = c.run;
      assert.deepEqual(JSON.parse(C('JSON.stringify(coordOrder(8,"square"))')), [0,1,4,5,2,3,6,7]);
      assert.deepEqual(JSON.parse(C('JSON.stringify(coordOrder(6,"square"))')), [0,1,3,4,2,5]);
      assert.equal(C('coordPlace("","1256",8,"square")'), '12__56__'); assert.equal(C('coordPlace("12__56__","3478",8,"square")'), '12345678');
      assert.equal(C('coordRemove("123456__",8,"square")'), '123_56__'); assert.equal(C('coordPlace("","1245",6,"square")'), '12_45_');
      assert.equal(C('coordPlace("12_45_","36",6,"square")'), '123456'); assert.equal(C('coordRemove("1_____",6,"square")'), '');
      assert.equal(C('sanitizeField("from","12__56__",8)'), '12__56__'); assert.equal(C('validCoordinate("12__56__",8)'), false);
      C("refs=sampleRefs();cfg.coordEntry='square'"); assert.equal(C('draftTask().ce'), 'square');
      C("cfg.coordEntry=''"); assert.equal(C('draftTask().ce'), undefined);
      assert.equal(C("validateStudentTask({id:'x',n:1,graded:{},given:{},values:[{}],ce:'bad'}).ce"), undefined);
      assert.equal(C("coordEntryMode({digits:8,ce:'square'})"), 'square'); assert.equal(C("coordEntryMode({digits:4})"), 'seq');
      assert.match(C("coordEntryMenu({digits:8})"), /data-a="coordEntry" data-v="square"/); assert.match(C("coordEntryMenu({digits:8,ce:'seq'})"), /Koordinātes ievada/);
    }
    pass('coordinate entry: in order or grid square first (12__56__ then __34__78; 6 digits 12_45_), instructor can fix the order');
    { const css = fs.readFileSync(path.join(root, 'css/main.css'), 'utf8'), sj = fs.readFileSync(path.join(root, 'js/ui/student.js'), 'utf8'), cj = fs.readFileSync(path.join(root, 'js/ui/coordentry.js'), 'utf8');
      assert.match(css, /input\[data-field-masked\]\{color:transparent!important;-webkit-text-fill-color:transparent!important/); assert.match(css, /input\[data-field-masked\]::selection\{color:transparent;-webkit-text-fill-color:transparent;background:transparent\}/); assert.match(sj, /symbol === '_' \|\| edit\.until\[i\] > now/); assert.match(cj, /addEventListener\('select'/); }
    pass('masked coordinates keep gaps visible, reveal only just-typed digits and cannot be revealed by selecting');
    {
      const c = await makeContext(), C = c.run;
      C("setCoordEntry('square')");
      C(`var fakeEl = { tagName:'INPUT', readOnly:false, classList:{ contains: n => n === 'mono' }, matches: () => true, value:'', setSelectionRange(){} };`);
      const type = v => C(`fakeEl.value = fakeEl.value + ${JSON.stringify(v)}; coordEntryFix(fakeEl); fakeEl.value`);
      type('1'); type('2'); type('5'); assert.equal(type('6'), '12__56__');
      type('3'); type('4'); type('7'); assert.equal(type('8'), '12345678');
      assert.equal(C("fakeEl.value = fakeEl.value.slice(0,-1); coordEntryFix(fakeEl); fakeEl.value"), '1234567_');
      C("setCoordEntry('seq'); fakeEl.value=''; fakeEl._cePrev=''"); assert.equal(type('1234'), '1234');
    }
    pass('grid-square entry also works on keyboards that do not allow cancelling input (fallback rearranges digits)');
    {
      const g = await makeContext(), G = g.run;
      G("refs=sampleRefs();title='Konteksta tests';saveWorkspace()");
      const card = G('workspace.activeId'); G(`addGroupSession('${card}','7.b','',{prep:0,limit:0})`);
      const id = G(`groupSessions('${card}')[0].id`); await G(`activate('${id}')`);
      G("page='editor'"); G('render()'); assert.match(G("$('main').innerHTML"), /grp-context[^]*7\.b[^]*tikai uz šo grupu/);
      G("page='transfer'"); G('render()'); assert.match(G("$('main').innerHTML"), /grp-context[^]*automātiski/);
      G("page='qr'"); G('render()'); assert.match(G("$('main').innerHTML"), /paslēpj grupas QR[^]*laiks netiek apturēts/);
    }
    pass('pages without a group picker show which group is open; End session explains that learner timers keep running');
    {
      const g = await makeContext(), G = g.run;
      G("refs=sampleRefs();title='Pārskata tests';saveWorkspace()");
      const card = G('workspace.activeId'); G(`addGroupSession('${card}','7.a','',{prep:0,limit:0})`); G(`addGroupSession('${card}','7.b','',{prep:0,limit:0})`);
      G(`groupSessions('${card}').forEach((r,gi)=>{ r.subs = [{name:'Testa Persona '+gi, group:r.group, answers: demo()}]; }); workspace.tasks[groupSessions('${card}')[0].id].incidents=[{incidentId:'t1',name:'X',type:'Y',time:'1'}]; saveWorkspace()`);
      await G(`activate('${card}')`); assert.equal(G('!!activeRecord().cardTemplate'), true);
      const n = G('refs.length'); G("page='home'"); G('render()'); const h = G("$('main').innerHTML");
      assert.match(h, /class="hero"/); assert.match(h, /<div class="v">2<\/div><div class="l">saņemti darbi/); assert.match(h, /<div class="v">97%<\/div>/); assert.match(h, /<div class="v">1<\/div><div class="l">pārkāpumi/);
      assert.doesNotMatch(h, /id="groupsCard"/); assert.match(h, /Nodarbības gaita/); assert.match(h, /data-a="grpResults"[^>]*>[^]*Testa Persona/);
      assert.equal(G('refs.length'), n);
    }
    pass('card overview shows totals, session steps and latest works from all groups of the card');
    {
      const g = await makeContext(), G = g.run;
      const code = (v, p, k = 'from', extra = '') => G(`fbCode({s:'bad',v:'${v}',p:'${p}'}, '${k}', 8, ${extra || 'null'}, {x:3,y:3,angle:3,dmode:'meters',meters:50})`);
      for (const [v, c] of [['12563478',32], ['34781256',33], ['34127856',34], ['12567834',35]]) {
        assert.equal(code(v, '12345678'), c);
        assert.equal(G(`fbDecode({v:2}, '${c.toString(36)}')`), c);
      }
      assert.equal(G("fbCode({s:'bad',v:'125634907821',p:'123490567821'},'from',12)"), 32);
      assert.match(G("fbExplain(32,'from').example"), /12563478/);
      assert.match(G("fbInstructor(32,'from').title"), /Kvadrāta abi numuri/);
      assert.match(G("fbExplain(21,'angle').body"), /kompasa/);
      assert.equal(code('56781234', '12345678'), 13); assert.equal(code('56341278', '12345678'), 14); assert.equal(code('12785634', '12345678'), 15);
      assert.equal(code('12425678', '12345678'), 26); assert.equal(code('13345678', '12345678'), 16); assert.equal(code('12885611', '12345678'), 17);
      assert.equal(code('23456789', '12345678', 'from', "{to:{p:'23456789'}}"), 27);
      assert.equal(code('52694152', '25704152'), 29); assert.equal(code('26734315', '26374316'), 31); assert.equal(code('26734316', '26374316'), 31); assert.equal(code('26374351', '26374315'), 31); assert.equal(code('23674316', '26374316'), 30);
      assert.match(G("resultFacts('from', {v:'26734315', p:'26374316'}, 8, {x:2,y:2})"), /kvadrāts 26 pareizs, punkts kvadrātā 37 ierakstīts otrādi kā 73<\/li><li><b>Y<\/b>: kvadrāts 43 pareizs, punkts kvadrātā 16 → ievadīts 15 — pielaidē/); assert.equal(code('25704512', '25704152'), 30); assert.equal(code('25074152', '25704152'), 31);
      assert.doesNotMatch(G("resultFacts('to', {v:'52694152', p:'25704152'}, 8)"), / m</); assert.match(G("resultFacts('to', {v:'52694152', p:'25704152'}, 8)"), /kvadrāts 25 ierakstīts otrādi kā 52, punkts kvadrātā 70 → ievadīts 69<\/li><li><b>Y<\/b>: sakrīt/);
      assert.match(G("resultFacts('angle', {v:'240', p:'60'}, 8)"), /pretējam virzienam/); assert.match(G("resultFacts('distance', {v:'105', p:'1050'}, 8)"), /0,1×/);
      assert.equal(code('240', '60', 'angle'), 18); assert.equal(code('150', '60', 'angle'), 19); assert.equal(code('300', '60', 'angle'), 20); assert.equal(code('66', '60', 'angle'), 21); assert.equal(code('120', '60', 'angle'), 28); assert.equal(code('130', '60', 'angle'), 7); assert.equal(code('80', '60', 'angle'), 6); assert.equal(code('200', '60', 'angle'), 8);
      assert.equal(code('105', '1050', 'distance'), 22); assert.equal(code('1.05', '1050', 'distance'), 23); assert.equal(code('2100', '1050', 'distance'), 24); assert.equal(code('1180', '1050', 'distance'), 25); assert.equal(code('700', '1050', 'distance'), 7);
      for (const [c, k] of [...[10, 11, 12, 13, 14, 15, 16, 17, 26, 27, 29, 30, 31].map(c => [c, 'from']), ...[5, 6, 7, 8, 18, 19, 20, 21, 28].map(c => [c, 'angle']), ...[5, 6, 7, 8, 22, 23, 24, 25].map(c => [c, 'distance'])]) { const x = G(`fbExplain(${c}, '${k}', 8)`); assert.ok(x && x.body && /izdomāti/.test(x.example) && !/undefined|NaN/.test(x.example), 'explain ' + c + k); }
      assert.equal(G("fbExplain(5,'angle',8).type"), 'imp');
      for (const [c, k] of [...[10, 11, 12, 13, 14, 15, 16, 17, 26, 27, 29, 30, 31].map(c => [c, 'from']), ...[5, 6, 7, 8, 18, 19, 20, 21, 28].map(c => [c, 'angle']), ...[5, 6, 7, 8, 22, 23, 24, 25].map(c => [c, 'distance'])]) { const x = G(`fbInstructor(${c}, '${k}')`); assert.ok(x && x.title && x.body, 'instructor ' + c + k); assert.doesNotMatch(x.body, /(?<!\p{L})(tu|tavs|tava|tev)(?!\p{L})|Mēri |Novieto|Liec |raksti /u, 'third person ' + c + k); } assert.equal(G("fbExplain(8,'angle',8).type"), 'bad'); assert.match(G("fbExplain(8,'angle',8).body"), /90° uz austrumiem/);
      assert.equal(G("fbExplain(21,'angle',8).type"), 'imp'); assert.equal(G("fbExplain(18,'angle',8).type"), 'bad');
      assert.doesNotMatch(G("fbExplain(14,'from',8).example"), /undefined/);
    }
    pass('mistake reasons: swapped square or point digits, other point, imprecise vs real mistakes, 180°/90°/mirrored angles and distance unit or scale errors');
    {
      const g = await makeContext(), G = g.run;
      G("refs=sampleRefs();publicTask={id:'TASKPRV0001'};var d=demo();d[0].angle=String((+refs[0].angle+180)%360);subs=[{id:'ATTEMPT00001',task:'TASKPRV0001',name:'Testa Persona',group:'9.z',school:'Izdomātā skola',ins:'Vadītājs A',answers:d},{id:'ATTEMPT00002',task:'TASKPRV0001',name:'Otra Persona',group:'9.z',answers:demo()}];active=0");
      g.ctx.cell = { setAttribute() {} };
      assert.match(G("review()"), /data-a="fbPreview"/);
      assert.match(G("showResultDetail('0:angle', cell); $('detail').innerHTML"), /Iespējamais iemesls[^]*Iespējams, mērīts pretējais posma virziens[^]*Ko redz izglītojamais[^]*Pretējs virziens[^]*izdomāti/);
      G("fbPreviewOn=true");
      const h = G("review()");
      assert.match(h, /Izglītojamā kopsavilkums/); assert.match(h, /Testa Persona/); assert.match(h, /9\.z/); assert.match(h, /Izdomātā skola/); assert.match(h, /Vadītājs A/);
      assert.match(h, /Kas notika un kā labot/); assert.match(h, /data-a="fbShow"[^>]*>[^<]*<svg[^]*?Nodot izglītojamajam/); assert.match(h, /[12] no 2/);
      G("active=1"); assert.match(G("review()"), /<h1>Otra Persona<\/h1>/);
      G("fbPreviewOn=false"); assert.doesNotMatch(G("review()"), /Nodot izglītojamajam/);
      { const fb = G("subs[0].answers[2].angle=String((+refs[2].angle+5)%360); feedbackBody(feedbackData(subs[0]))");
        assert.match(fb, /<div class="fbx-tile imp"><b>[1-9]\d*<\/b><span>neprecīzi<\/span>/); assert.match(fb, /fbx-tag imp/); assert.match(fb, /<i class="imp"><\/i>Neprecīzi/);
        assert.match(G("review()"), /class="cell imp"/); }
      assert.match(G("feedbackBody(feedbackData(subs[0]))"), /Pretējs virziens \(atšķirība ap 180°\)<\/b><\/div><div class="fbx-whyl"><span>Posms:<\/span><b>S → KP1<\/b>/);
    }
    pass('instructor sees the learner reason in cell comparison and can preview each learner summary before handing over its QR');
    {
      const g = await makeContext(), G = g.run;
      G("refs=sampleRefs();publicTask={id:'TASKACT0001',n:refs.length,given:{}};answers=demo().map(a=>({...a}));standalone=true;page='student';tutorialDone=false;subview='form';startedAt=Date.now()-100000;actReset()");
      G("cellSet('angle',0,'1'); actButton('next')"); assert.equal(G("Object.keys(activity.f).length + activity.b.length"), 0, 'tutorial is not logged');
      G("tutorialDone=true; cellSet('angle',0,'12'); cellSet('angle',0,'123'); cellSet('angle',0,'12'); actButton('next'); actButton('calc:open'); actButton('reveal')");
      const pack = G("JSON.stringify(actPack(answers.length))");
      assert.doesNotMatch(pack, /123|"12"/, 'values are not logged'); assert.ok(pack.length < 200, 'compact');
      const f = G("actFields({act: cleanAct(JSON.parse(" + JSON.stringify(pack) + "))})");
      assert.equal(f.length, 1); assert.equal(f[0].k, 'angle'); assert.equal(f[0].edits, 3); assert.equal(f[0].dels, 1); assert.ok(f[0].first >= 95 && f[0].first <= 105);
      assert.equal(G("actButtons({act: cleanAct(JSON.parse(" + JSON.stringify(pack) + "))}).map(x=>x.name).join()"), 'calc:open,reveal');
      assert.equal(G("cleanAct({v:1,f:'<script>'})"), null); assert.equal(G("cleanAct({v:2,f:''})"), null);
      // Līdzības: divi darbi ar vienādām kļūdām, trešais godīgs; ceturtajam pārrakstīšanas paraugs.
      G(`var good = () => refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k] || '']))); var bad = () => { const d = good(); d[1].angle='17'; d[3].distance='9999'; d[5].legend='Cits objekts'; return d; };
        var copyAct = () => { activity={f:{},b:[]}; let t=400; for (let i=0;i<refs.length;i++) { activity.f[i+'.2']=[t,t,3,0,2000,0]; t+=10; } return actPack(refs.length); };
        subs=[{id:'S1',name:'Pirmā Persona',answers:bad()},{id:'S2',name:'Otrā Persona',answers:bad()},{id:'S3',name:'Trešā Persona',answers:good()},{id:'S4',name:'Ceturtā Persona',answers:good(),act:cleanAct(copyAct())}];active=0`);
      const rep = G("var r=similarityReport(subs); JSON.stringify({pairs:r.pairs.map(p=>[p.a,p.b,p.wrong.length]),copy:r.copy.map(x=>[x.i,x.run.len]),flagged:[...r.flagged]})");
      const o = JSON.parse(rep);
      assert.deepEqual(o.pairs, [[0, 1, 3]]); assert.deepEqual(o.copy, [[3, 11]]); assert.deepEqual(o.flagged.sort(), [0, 1, 3]);
      const h = G("standalone=false;page='review';review()");
      assert.match(h, /<h2>Kam pievērst uzmanību<\/h2>/); assert.match(h, /class="att-tag" data-a="reviewEvidence"[^>]*>Līdzība ar Otrā Persona/); assert.match(h, /class="att-tag" data-a="reviewEvidence"[^>]*>Pārrakstīšanas paraugs/); assert.match(h, /chip warn"[^>]*>uzmanību 1</);
      assert.match(G("active=0;review()"), /Žurnāla analīze[^]*Uzmanību[^]*Līdzība ar Otrā Persona[^]*3 vienādas nepareizās atbildes/);
      assert.match(G("similarityEvidence(r.pairs[0], 0)"), /Kopīgās nepareizās atbildes[^]*Pirmā Persona[^]*Otrā Persona[^]*<td>17<\/td><td>17<\/td>/);
      assert.match(G("reviewEvidence(3, actInsights(subs[3], 3, r, insightsGroup())[0])"), /Lauku ievades žurnāls[^]*6:40/);
      assert.deepEqual(JSON.parse(G("JSON.stringify(simLcs(['A','X','B'], ['A','B','Y'], true))")), [[0, 0], [2, 1]]);
      G(`var oddAct = delay => { activity = {f:{}, b:['calc:open','reveal','theme','preview','calc:=','dismiss','paperView','fillMode'].map((name,i)=>[i*5+delay,name])};
        for(let i=0;i<8;i++) activity.f[(7-i)+'.2']=[i*15+delay,0,1,0,0,0]; return actPack(refs.length); };
        subs[0].act=oddAct(5); subs[1].act=oddAct(20); var pairWithLogs=similarityReport().pairs[0];`);
      assert.match(G("similarityEvidence(pairWithLogs, 1)"), /Kopīgās neparastās pārejas[^]*Kopīgā pogu secība[^]*Kalkulators[^]*<td>0:20<\/td><td>0:05<\/td>/);
      G("subs[0].answers[0].angle=String((+refs[0].angle+5)%360)");
      assert.match(G("active=0;review()"), /class="chip imp"[^>]*>1 neprecīzi/);
      const d3 = G("active=3;review()"); assert.match(d3, /Pārrakstīšanas paraugs[^]*11 lauki aizpildīti/); assert.match(d3, /Darbību žurnāls[^]*11 lauki/);
      assert.match(G("active=2;review()"), /Šim darbam nav darbību žurnāla/);
    }
    pass('activity log records field order, edits and tool buttons without values; results flag shared wrong answers and copy patterns');
    {
      const g = await makeContext(), G = g.run;
      G(`refs=sampleRefs(); var good = () => refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k] || ''])));
        var mk = (fn, btns = []) => { activity = { f: {}, b: btns }; fn(); return cleanAct(actPack(refs.length)); };
        var normal = () => mk(() => { let t = 30; for (let i = 0; i < refs.length; i++) for (let j = 0; j < 7; j++) { activity.f[i + '.' + j] = [t, t, 6, j % 3 ? 0 : 1, 0, 0]; t += 25; } }, [[40, 'calc:open'], [60, 'calc:=']]);
        subs = [
          { id: 'N1', name: 'Parastā', answers: good(), act: normal() },
          { id: 'N2', name: 'Parastā Divi', answers: good(), act: normal() },
          { id: 'P1', name: 'Pauzētāja', answers: good(), leaves: 2, act: mk(() => { let t = 30; for (let i = 0; i < refs.length; i++) for (let j = 0; j < 7; j++) { activity.f[i + '.' + j] = [t, t, 6, 1, 0, 0]; t += (i === 4 && j === 0) ? 600 : 25; } }, [[40, 'calc:=']]) },
          { id: 'F1', name: 'Ātrā', answers: good(), act: mk(() => { let t = 30; for (let i = 0; i < refs.length; i++) for (let j = 0; j < 7; j++) { activity.f[i + '.' + j] = [t, t, 6, 0, 0, 0]; t += 5; } }, [[10, 'preview']]) },
          { id: 'O1', name: 'Otrādā', answers: good(), act: mk(() => { let t = 30; for (let i = refs.length - 1; i >= 0; i--) for (let j = 0; j < 7; j++) { activity.f[i + '.' + j] = [t, t, 6, 1, 0, 0]; t += 25; } }, [[40, 'calc:=']]) }];`);
      const res = JSON.parse(G("var sim = similarityReport(subs), gr = insightsGroup(subs); JSON.stringify(subs.map((x, i) => actInsights(x, i, sim, gr).map(y => y.level + ':' + y.title)))"));
      assert.deepEqual(res[0].filter(x => x.startsWith('warn')), [], 'ordinary work has no warnings');
      assert.ok(res[0].some(x => /info:Kalkulators/.test(x)) && res[0].some(x => /info:Darba gaita/.test(x)));
      assert.ok(res[2].some(x => /warn:Garas pauzes: 1/.test(x)), 'pause with leaving is a warning');
      assert.ok(res[3].some(x => /warn:Neviena labojuma|warn:Pārrakstīšanas paraugs/.test(x)) && res[3].some(x => /warn:Ļoti ātri/.test(x)) && res[3].some(x => /info:Gala kartīte atvērta agri/.test(x)));
      assert.ok(res[4].some(x => /warn:Neparasta aizpildīšanas secība/.test(x)), 'filling from the last leg is unusual');
      assert.ok(res[4].every(x => !/Ļoti ātri/.test(x)));
    }
    pass('log analysis explains what to look at: pauses with leaving, no corrections, much faster than the group, unusual order, early final card, calculator use');
    {
      const g = await makeContext(), G = g.run;
      assert.equal(G("qrFrames('https://x/#submit=abc').length"), 1, 'short code stays one QR');
      G("var long = 'https://cadet-tools.github.io/RouteCheck/#submit=' + 'A1b2C3d4'.repeat(140); var fr = qrFrames(long)");
      assert.equal(G("fr.length"), 3); assert.ok(G("fr.every(f => f.length < 420 && f.startsWith('RCS1:'))"));
      assert.equal(G("JSON.stringify(takeSplitPart(fr[2]))"), '{"got":1,"n":3}');
      assert.equal(G("takeSplitPart(fr[2]).got"), 1, 'same part twice is counted once');
      G("var other = qrFrames(long.replace('A1','Z9')); takeSplitPart(other[0])");
      assert.equal(G("takeSplitPart(fr[0]).got"), 2, 'parts of another code do not mix');
      assert.equal(G("var r = takeSplitPart(fr[1]); r.done && r.value === long"), true);
      assert.equal(G("takeSplitPart(fr[0]).dup"), true, 'after completion the cycling parts are ignored');
      G("var t = qrFrames(long.replace('C3','Q7')); t[1] = t[1].slice(0, -3) + 'zzz'; takeSplitPart(t[0]); takeSplitPart(t[2])");
      assert.equal(G("takeSplitPart(t[1]).bad"), true, 'damaged part is rejected');
      assert.equal(G("takeSplitPart('RCS1:abc:5:3:x')"), null); assert.equal(G("takeSplitPart('RCS1:abc:1:1:x')"), null);
    }
    pass('long learner QR codes are split into parts that change by themselves; the scanner joins parts in any order and rejects mixed or damaged parts');
    {
      const g = await makeContext(), G = g.run;
      assert.equal(G("shortCodeReady()"), false);
      assert.match(G("shortCodeGive('submission')"), /data-a="shortGive" data-v="submission"[^>]*>Rādīt īso kodu/);
      assert.doesNotMatch(G("shortCodeGive('submission')"), /drīzumā/);
      G("page='student'; packetLink='https://x/#submit=abc'; shortShown={kind:'submission', text: currentQrText(), code:''}");
      assert.match(G("shortCodeGive('submission')"), /serveris vēl nav pieslēgts[^]*nekas netiek nosūtīts/);
      await assert.rejects(G("shortCodeResolve('ab-2cd')"), /nav pieslēgts/); assert.equal(await G("shortCodeResolve('https://x/#t=1')"), 'https://x/#t=1');
      assert.equal(G("shortCodeParse('ab2c')"), ''); assert.equal(G("shortCodeParse('ab2cde')"), '');
      assert.equal(G("shortCodeParse('ab-2cd')"), 'AB2CD'); assert.equal(G("shortCodeParse('AB0CD')"), '', 'O/0 and I/1 are not in the alphabet');
      await assert.rejects(G("shortCodeGet('AB2CD')"));
      // Sagatavotā saskarne ar izdomātu serveri
      G("var store = {}; SHORT_CODE.provider = { put: async (t) => { store.XK7QP = t; return 'xk7qp'; }, get: async c => store[c] || '' }");
      assert.equal(await G("shortCodePut('https://x/#submit=abc', 'submission')"), 'XK7QP');
      assert.equal(await G("shortCodeGet('xk-7qp')"), 'https://x/#submit=abc');
      await assert.rejects(G("shortCodeGet('ZZZZZ')"), /nav atrasts/);
      G("page='qr'; assignmentLink='https://x/#t=1'"); assert.match(G("shortCodeGive('task')"), /data-a="shortGive" data-v="task"/);
      G("shortShown={kind:'task', text: currentQrText(), code: 'XK7QP'}"); assert.match(G("shortCodeGive('task')"), /XK7QP/);
    }
    pass('short code: button and code entry work without a server but send nothing and say so; with a server the prepared interface stores and finds a link by a 5-character code');
    {
      const g = await makeContext(), G = g.run;
      G("renderFoot()"); const f = G("$('foot').innerHTML");
      assert.match(f, /class="dev-full">Izstrādātājs: cadet\.lv<\/span><span class="dev-copy">© cadet\.lv<\/span>/);
      const css = fs.readFileSync(path.join(root, 'css/main.css'), 'utf8');
      assert.match(css, /\.foot \.dev-logo \.cadet-mark\{order:-1\}/); assert.match(css, /\.foot \.dev-full\{display:none\}/); assert.match(css, /\.dev-copy\{display:none\}/);
    }
    pass('on phones the footer shows the CADET.LV logo first and centred with “© cadet.lv” below; desktop keeps “Developer: cadet.lv”');
    {
      const css = fs.readFileSync(path.join(root, 'css/main.css'), 'utf8'), js = fs.readFileSync(path.join(root, 'js/ui/render.js'), 'utf8');
      assert.match(css, /body\.instructor\.mnav-hide \.mobile-instructor-nav\{display:none\}/);
      assert.match(js, /visualViewport[^]*mnav-hide[^]*translateZ\(0\)/);
      assert.match(css, /\.session-settings\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
    }
    pass('the phone bottom bar hides while typing and is re-placed after the iOS keyboard or picker closes');
    {
      const lv = fs.readFileSync(path.join(root, 'privatums.html'), 'utf8'), en = fs.readFileSync(path.join(root, 'privacy-en.html'), 'utf8');
      assert.match(lv, /mailto:cadet\.latvia@gmail\.com/); assert.match(en, /mailto:cadet\.latvia@gmail\.com/);
      const g = await makeContext(); assert.match(g.run("aboutPage()"), /<h2>Saziņa<\/h2>[^]*mailto:cadet\.latvia@gmail\.com/);
    }
    pass('the CADET.LV contact email is shown in the privacy policy (LV/EN) and on the About page');
    {
      const cfg = fs.readFileSync(path.join(root, 'js/core/cloud-config.js'), 'utf8');
      assert.match(cfg, /googleClientId: '\d+-[a-z0-9]+\.apps\.googleusercontent\.com'/);
      assert.doesNotMatch(cfg, /secret|GOCSPX/i);
    }
    pass('the Google client ID is configured and no client secret is in the code');
    {
      const storage = new Map(), browserSession = testSession();
      const entry = await makeContext(url, storage, { entry: true, globals: { sessionStorage: browserSession } });
      assert.equal(entry.run('page'), 'account');
      assert.match(entry.run("$('workspaceLogin').innerHTML"), /Pieslēgties ar Google[^]*Turpināt lokāli/);
      assert.equal(entry.run("$('layout').hidden"), true);
      assert.equal(entry.run("$('nav').innerHTML"), '');
      assert.equal(entry.run("workspace.activeId"), '');
      assert.equal(entry.run("workspaceEntryUrl(true)"), url + '?login=1');
      const original = await makeContext(url, storage);
      original.run("title='Sākotnējā vietējā kartīte'; saveWorkspace()");
      const localKey = original.run('WS_KEY'), legacy = storage.get(localKey);
      storage.set('routecheck:cloud', JSON.stringify({ email: testAccount.email, key: 'legacy' }));
      entry.ctx.location.replace = href => { entry.ctx.location.href = href; };
      entry.ctx.location.search = "?login=1";
      entry.run(`authorizeGoogleWorkspace = async () => ({account: {sub:'account-a',email:'vaditajs@example.com'},
        identity:{name:'Izdomāts Vadītājs'},token:'temporary',expires:Date.now()+3600000})`);
      await entry.run('openGoogleWorkspace()');
      assert.equal(entry.ctx.location.href, url);
      const A = await makeContext(url, storage, { globals: { sessionStorage: browserSession, navigator:{onLine:false} } });
      assert.match(A.run('WS_KEY'), /:google:account-a$/);
      assert.notEqual(A.run('title'), 'Sākotnējā vietējā kartīte');
      assert.equal(A.run('cloudLinked()'), false, 'legacy device Drive credentials are never inherited');
      A.run("navigator.onLine=false; title='A kartīte'; saveWorkspace()");
      const bStorage = testSession();
      bStorage.setItem(selectionKey, JSON.stringify({chosen:true,account:{...testAccount,sub:'account-b'}}));
      const B = await makeContext(url, storage, { globals: { sessionStorage: bStorage } });
      B.run("navigator.onLine=false; title='B kartīte'; saveWorkspace()");
      assert.notEqual(A.run('WS_KEY'), B.run('WS_KEY'));
      const resumed = await makeContext(url, storage, { globals: { sessionStorage: browserSession, navigator:{onLine:false} } });
      assert.equal(resumed.run('title'), 'A kartīte');
      assert.equal(resumed.run('connectionUnavailable()'), true);
      assert.equal(resumed.run("Object.values(workspace.tasks).some(r=>r.title==='B kartīte')"), false);
      assert.equal(storage.get(localKey), legacy);
      await resumed.run('importLocalWorkspace()');
      assert.equal(resumed.run("Object.values(workspace.tasks).some(r=>r.title==='Sākotnējā vietējā kartīte')"), true);
      assert.equal(storage.get(localKey), legacy);
      assert.equal(B.run("Object.values(workspace.tasks).some(r=>r.title==='Sākotnējā vietējā kartīte')"), false);
      const local = await makeContext(url, storage, { account: null });
      assert.equal(local.run('title'), 'Sākotnējā vietējā kartīte');
      assert.equal(local.run('cloudLinked()'), false);
      const learner = await makeContext(url+'#scan-task', new Map(), { entry: true });
      assert.equal(learner.run('page'), 'studentStart');
      const learnerWithQuery = await makeContext(url+'?login=1#scan-task', new Map(), { entry: true });
      assert.equal(learnerWithQuery.run('page'), 'studentStart');
    }
    pass('Google subjects isolate offline workspaces and copy legacy data only on explicit import; learner links bypass the workspace entry');
    {
      const storage = new Map(), sessionStorage = testSession();
      const entry = options => makeContext(url, storage, {entry:true, globals:{sessionStorage:testSession(), ...options}});
      const first = await entry({sessionStorage});
      assert.equal(first.run('page'), 'account');
      assert.match(first.run('workspaceEntryPage()'), /rememberWorkspace/);
      first.run('chooseWorkspace(null, false)');
      assert.equal((await entry({sessionStorage})).run('page'), 'home');
      assert.equal((await entry()).run('page'), 'account');
      const current = await entry({sessionStorage});
      current.run('chooseWorkspace(null, true)');
      assert.equal((await entry()).run('page'), 'home');
      current.run('location.replace = href => { location.href = href; }; exitWorkspace()');
      assert.equal(current.ctx.location.href, url + '?login=1');
      assert.equal((await entry({sessionStorage})).run('page'), 'account', 'explicit exit opens the chooser even when remembered');
      const google = await makeContext(url, storage, { account: testAccount });
      google.run("title='Atsevišķa Google kartīte'; saveWorkspace(); chooseWorkspace(workspaceAccount, false)");
      const offline = await entry({navigator:{onLine:false}});
      assert.equal(offline.run('page'), 'account');
      assert.match(offline.run('workspaceEntryPage()'), /Atvērt pēdējo Google darba vidi[^]*vaditajs@example\.com/);
      assert.equal(offline.run('recentGoogleWorkspace().sub'), testAccount.sub);
      assert.match(google.run('profileButtonContents()'), />Google</);
      assert.doesNotMatch(google.run('homeBackupNote()'), /Rezerves kopija/);
    }
    pass('workspace selection is saved only with opt-in, explicit exit always opens the chooser, and the last Google copy is offered offline');
    {
      const device = await makeContext(url, new Map(), { account: testAccount }), D = device.run;
      D(`const statusAttributes = {};
         $('top').setAttribute = (key, value) => { statusAttributes[key] = value; };
         $('top').removeAttribute = key => { delete statusAttributes[key]; };`);
      assert.equal(D("statusAttributes['data-drive-status']"), undefined);
      assert.match(D("$('main').innerHTML"), /Nodarbības gaita/);
      D("cloud={key:'test',sub:workspaceAccount.sub,email:workspaceAccount.email}; cloudSet('busy')");
      assert.equal(D("statusAttributes['data-drive-status']"), 'busy');
      assert.match(D("$('connectionNote').textContent"), /Tiešsaistē · Google Drive · Sinhronizē…/);
      D("cloudSet('error')");
      assert.equal(D("statusAttributes['data-drive-status']"), 'error');
      D("cloudSet('ok'); navigator.onLine=false; updateConnectionStatus()");
      assert.equal(D("statusAttributes['data-drive-status']"), 'offline');
      assert.match(D("$('connectionNote').textContent"), /Bezsaistē[^]*Google Drive/);
      D("standalone=true; updateConnectionStatus()");
      assert.equal(D("statusAttributes['data-drive-status']"), undefined);
      assert.doesNotMatch(D("$('connectionNote').textContent"), /Google Drive/);
    }
    pass('the existing connection line reports Drive state for connected instructors and keeps the learner status separate');
    {
      const device = await makeContext(url, new Map(), { account: testAccount }), D = device.run;
      D(`cloud={key:'test',sub:workspaceAccount.sub,email:workspaceAccount.email};
         var manualRuns=0;
         cloudSync=async manual=>{ if (manual) manualRuns++; cloudSet('ok'); };
         page='editor'; renderTop()`);
      assert.match(D("$('top').innerHTML"), /id="cloudInd"[^>]*data-a="cloudSyncNow"/);
      const click = device.documentListeners.get('click').find(handler => handler.toString().includes('await handler(event)'));
      const cloudButton = { dataset: { a: 'cloudSyncNow' } };
      await click({ target: { closest: () => cloudButton } });
      assert.equal(D('manualRuns'), 1);
      assert.equal(D('page'), 'editor');
      assert.match(D('notice'), /Sinhronizēts/);
      D("navigator.onLine=false");
      await click({ target: { closest: () => cloudButton } });
      assert.equal(D('manualRuns'), 1);
      assert.equal(D('cloudState'), 'offline');
      D("cloudPass={mode:'enter'}; renderTop()");
      assert.match(D("$('top').innerHTML"), /id="cloudInd"[^>]*data-a="page" data-v="workspace"/);
    }
    pass('the header cloud button syncs in the current view and still opens the password setup when needed');
    {
      // Izdomāts Google Drive: divas ierīces sinhronizējas caur vienu šifrētu failu.
      const drive = { files: {}, n: 0, seen: [] };
      const fakeFetch = async (url, opt = {}) => {
        drive.seen.push(String(opt.body || ''));
        const res = (o, text) => ({ ok: true, status: 200, json: async () => o, text: async () => text ?? JSON.stringify(o) });
        if (/userinfo/.test(url)) return res({ ...testAccount, name: 'Izdomāts Vadītājs', picture: 'https://lh3.googleusercontent.com/a/izdomats=s96-c' });
        const m = /\/files\/([^/?]+)\?alt=media/.exec(url); if (m) return res(null, drive.files[m[1]].text);
        if (/\/drive\/v3\/files\?spaces=appDataFolder/.test(url)) return res({ files: Object.entries(drive.files).map(([id, f]) => ({ id, modifiedTime: f.mod })) });
        if (/upload\/drive\/v3\/files/.test(url)) {
          const parts = String(opt.body).split(/--rc[a-z0-9]+/); const text = parts[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '');
          const id = (/files\/([^?]+)\?/.exec(url) || [])[1] || 'f' + (++drive.n); drive.files[id] = { text, mod: 'm' + (++drive.n) };
          return res({ id, modifiedTime: drive.files[id].mod });
        }
        return { ok: false, status: 404, json: async () => ({}), text: async () => '' };
      };
      const dev = async () => { const g = await makeContext(url, new Map(), { account: testAccount }); g.ctx.fetch = fakeFetch; g.run("cloudTok='t'; cloudExp=Date.now()+3600000; cloud={...workspaceAccount}"); return g; };
      const A = await dev(), B = await dev();
      A.run("refs=sampleRefs(); title='Sinhronizācijas kartīte'; saveWorkspace(); subs.push({id:'SUB1',name:'Izdomāta Persona',answers:demo()}); saveWorkspace()");
      await assert.rejects(A.run("cloudPassword('īsa','īsa')"), /vismaz 8/);
      await assert.rejects(A.run("cloudPassword('labaparole1','citaparole1')"), /nesakrīt/);
      await A.run("cloudPassword('labaparole1','labaparole1')");
      assert.equal(A.run("cloudState + ' ' + cloudMsg"), 'ok '); assert.equal(Object.keys(drive.files).length, 1);
      const stored = Object.values(drive.files)[0].text;
      assert.doesNotMatch(stored, /Izdomāta Persona|Sinhronizācijas kartīte/, 'cloud file is encrypted'); assert.match(stored, /"format":"routecheck-cloud"/);
      assert.equal(A.run("cardSyncStatus(activeRecord())"), 'synced');
      const failedUpload = A.ctx.fetch;
      A.ctx.fetch = (url, opts) => /upload\/drive/.test(url) ? {ok:false,status:500,text:async()=>''} : failedUpload(url, opts);
      A.run("refs[0].dist='321'; saveWorkspace()");
      assert.equal(A.run("cardSyncStatus(activeRecord())"), 'local');
      await A.run("cloudSync(true)");
      assert.equal(A.run("cardSyncStatus(activeRecord())"), 'local', 'an unconfirmed upload keeps the latest version local');
      A.ctx.fetch = failedUpload;
      await A.run("cloudSync(true)");
      assert.equal(A.run("cardSyncStatus(activeRecord())"), 'synced');
      // Otrā ierīce: nepareiza parole, tad pareizā — saņem kartīti un darbu.
      await assert.rejects(B.run("cloudPassword('nepareiza1')"), /Nepareiza sinhronizācijas parole/);
      await B.run("cloudPassword('labaparole1')");
      const cardId = A.run("workspace.activeId");
      assert.equal(B.run(`workspace.tasks['${cardId}']?.title`), 'Sinhronizācijas kartīte');
      assert.equal(B.run(`workspace.tasks['${cardId}'].subs.length`), 1);
      // Izmaiņa ierīcē B (jauns darbs + nosaukums) nonāk ierīcē A; A darbs paliek.
      await B.run(`activate('${cardId}')`); B.run("subs.push({id:'SUB2',name:'Otrā Persona',answers:demo()}); title='Pārdēvēta kartīte'; saveWorkspace()");
      await B.run("cloudSync(true)");
      A.run("subs.push({id:'SUB3',name:'Trešā Persona',answers:demo()}); saveWorkspace()");
      await A.run("cloudSync(true)");
      assert.equal(A.run("title"), 'Pārdēvēta kartīte'); assert.equal(A.run("subs.map(x=>x.id).sort().join()"), 'SUB1,SUB2,SUB3');
      await B.run("cloudSync(true)"); assert.equal(B.run(`workspace.tasks['${cardId}'].subs.length`), 3);
      const localSession = new Map();
      const sessionStorage = { getItem: k => localSession.get(k) ?? null, setItem: (k, v) => localSession.set(k, v), removeItem: k => localSession.delete(k) };
      sessionStorage.setItem(selectionKey, JSON.stringify({ chosen: true, account: testAccount }));
      B.ctx.sessionStorage = sessionStorage;
      B.run('cloudRememberSession()');
      assert.doesNotMatch(B.storage.get(B.run('CLOUD_KEY')), /"token"/);
      await A.run("title='Atjaunota pēc pārlādes'; saveWorkspace(); cloudSync(true)");
      const automatic = new Map();
      const reopened = await makeContext(url, B.storage, { visible: true, globals: {
        sessionStorage, fetch: fakeFetch,
        setTimeout: (callback, ms) => { const id = Symbol(); if (ms === 0) automatic.set(id, callback); return id; },
        clearTimeout: id => automatic.delete(id),
      } });
      assert.equal(reopened.run('cloudTokenOk()'), true);
      assert.equal(automatic.size, 1, 'a visible workspace schedules a Drive check immediately after loading');
      for (const callback of [...automatic.values()]) await callback();
      assert.equal(reopened.run(`workspace.tasks['${cardId}'].title`), 'Atjaunota pēc pārlādes');
      assert.equal(reopened.run('cloudState'), 'ok');
      const savedSession = JSON.parse(localSession.get(B.run('CLOUD_SESSION_KEY')));
      sessionStorage.setItem(B.run('CLOUD_SESSION_KEY'), JSON.stringify({ ...savedSession, sub: 'account-b' }));
      const different = await makeContext(url, B.storage, { globals: { sessionStorage } });
      assert.equal(different.run('cloudTokenOk()'), false, 'a session from a different account is rejected');
      sessionStorage.setItem(B.run('CLOUD_SESSION_KEY'), JSON.stringify({ ...savedSession, expires: Date.now() - 1 }));
      const expired = await makeContext(url, B.storage, { globals: { sessionStorage } });
      assert.equal(expired.run('cloudTokenOk()'), false);
      expired.run(`var oauth = {
        initTokenClient() { return { requestAccessToken() { this.callback({access_token:'other-token', expires_in:3600}); } }; },
        hasGrantedAllScopes() { return true; }
      }; window.google={accounts:{oauth2:oauth}}; var google=window.google;
      var requests=[];
      var fetch=async path=>{requests.push(path); return {ok:true,json:async()=>({sub:'account-b',email:'vaditajs@example.com'})}; }; `);
      await expired.run('cloudSync(true)');
      assert.equal(expired.run('cloudState'), 'auth');
      assert.equal(expired.run('cloudTokenOk()'), false);
      assert.deepEqual(Array.from(expired.run('requests')), ['https://www.googleapis.com/oauth2/v3/userinfo']);
      // Dzēšana A ierīcē neatgriežas no B.
      A.run("createTask && 0"); await A.run("createTask()"); const extra = A.run("workspace.activeId"); A.run("saveWorkspace()"); await A.run("cloudSync(true)"); await B.run("cloudSync(true)");
      assert.ok(B.run(`!!workspace.tasks['${extra}']`)); await B.run(`deleteTask('${extra}')`); await B.run("cloudSync(true)"); await A.run("cloudSync(true)");
      assert.equal(A.run(`!!workspace.tasks['${extra}']`), false, 'deleted card stays deleted');
      // Google vārds aizpilda tukšu profilu; bilde tikai šajā ierīcē; profila vārda maiņa sinhronizējas (uzvar jaunākā).
      assert.equal(A.run("profileName()"), 'Izdomāts Vadītājs'); assert.equal(B.run("profileName()"), 'Izdomāts Vadītājs');
      assert.match(A.run("avatar('lg')"), /class="av-img" src="https:\/\/lh3\.googleusercontent\.com\/a\/izdomats=s96-c"[^>]*referrerpolicy="no-referrer"/);
      assert.equal(A.run("cloudPic('https://evil.example/x.png')"), ''); assert.equal(A.run("cloudPic('https://lh3.googleusercontent.com/a\"onerror=x')"), '');
      assert.doesNotMatch(A.run("JSON.stringify(workspace)"), /googleusercontent/, 'picture is not stored in the workspace');
      B.run("setProfileName('Pārdēvēts Vadītājs'); saveWorkspace()"); await B.run("cloudSync(true)"); await A.run("cloudSync(true)");
      assert.equal(A.run("profileName()"), 'Pārdēvēts Vadītājs');
      A.run("page='prefs'"); const pr = A.run("prefsPage()");
      assert.match(pr, /Profils sinhronizējas ar tavu Google kontu/); assert.match(pr, /data-a="profGoogle"[^]*Izdomāts Vadītājs/);
      // Atvienošana nedzēš datus.
      A.run("cloudDisconnect()"); assert.equal(A.run("cloudLinked()"), false); assert.ok(A.run(`!!workspace.tasks['${cardId}']`));
      assert.match(A.run("workspacePage()"), /Iestatīt Google Drive/); assert.match(B.run("workspacePage()"), /Sinhronizēts[^]*vaditajs@example\.com/);
    }
    pass('Google sync: encrypted file in the user’s own Drive app folder; second device needs the sync password; edits, new submissions and deletions merge between devices; Google name fills the profile, the photo stays on the device, profile renames sync');
    {
      const c = await makeContext(), C = c.run;
      C("refs=sampleRefs();cfg.revealWatch=true"); assert.equal(C('draftTask().rw'), 1); C('cfg.revealWatch=false'); assert.equal(C('draftTask().rw'), undefined);
      assert.equal(C("validateStudentTask({id:'x',n:1,graded:{},given:{},values:[{}],rw:5}).rw"), undefined);
      C('events=[]'); const t = "({rw:1})";
      assert.equal(C(`noteReveal('a','S',${t})`), false); assert.equal(C(`noteReveal('b','KP1',${t})`), false); assert.equal(C(`noteReveal('b','KP1',${t})`), false);
      assert.equal(C(`noteReveal('c','KP2',${t})`), true); assert.match(C('events.at(-1).type'), /pēc kārtas bez labošanas[^]*S, KP1, KP2/);
      C('events=[]'); C(`noteReveal('a','S',${t})`); C(`noteReveal('b','KP1',${t})`); C('noteFieldEdit()'); assert.equal(C(`noteReveal('c','KP2',${t})`), false); assert.equal(C('events.length'), 0);
      assert.equal(C(`noteReveal('a','S',{})`), false);
      C("events=[];subview='preview'"); C(`noteReveal('a','S',${t})`); C(`noteReveal('b','KP1',${t})`); assert.equal(C(`noteReveal('c','KP2',${t})`), false); C("subview='form'");
      assert.equal(C("flagged({events:[{type:'Lauki atvērti pēc kārtas bez labošanas (iespējams ekrānuzņēmums) — S, KP1, KP2'}]}).length"), 1);
    }
    pass('opening fields one after another without editing is logged as a violation when the session leader turns it on');

  }
  console.log(`\n${count} checks passed. DOM is simulated; physical cameras and real browser rendering are not tested here.`);
})().catch(e => { console.error(e); process.exitCode = 1; });

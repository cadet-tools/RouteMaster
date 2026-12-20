/**
 * Route saimes īso kodu serveris (Google Apps Script), V2.
 *
 * Ko dara: glabā to pašu tekstu, kas jau ir QR kodā (uzdevuma saite vai šifrēts iesniegums/incidents),
 * un atdod to pret 5 simbolu kodu. Dalībnieku darbi jau ir šifrēti vadītāja atslēgai — serveris tos nevar izlasīt.
 *
 * Noteikumi (no RouteCheck sagataves shortcode.js):
 *  - uzdevuma kods ('task') ir daudzreizējs: visa grupa to ievada nodarbības laikā (līdz 12 h);
 *  - pārējie kodi ir vienreizēji un derīgi līdz 30 min; pēc nolasīšanas tos dzēš;
 *  - pieņem tikai Route saišu tekstu (task=, submit=, incident=, unlock=, permission=, result=, receipt=);
 *  - neveiksmīgu meklējumu un ierakstu skaits minūtē ir ierobežots, lai 5 simbolus nevarētu uzminēt;
 *  - nav kontu, nav IP adrešu, nav vārdu — tikai kods, veids, laiki un teksts.
 *
 * Iesūtne attālinātiem darbiem (V2): vadītājs izveido iesūtni (publisks id + slepena atslēga). Dalībnieks ieliek
 * šifrētu iesniegumu ar savu darba id un saņem kvīti ar satura kontrolsummu; atkārtota sūtīšana ar to pašu id
 * nerada dublikātu. Vadītājs darbus nolasa (inbox.take) un tikai pēc saglabāšanas apstiprina (inbox.ack) — līdz tam
 * darbi paliek serverī. Dalībnieks var pārbaudīt (inbox.status), vai darbs saglabāts un vai vadītājs to saņēmis.
 *
 * V3 (attālinātā izpilde):
 *  - 'rtask' — attālināta uzdevuma īsā saite (…/routewrite/#c=KODS): daudzreizējs, derīgs līdz 30 dienām;
 *  - iesūtnē var nodot arī atbildes kanālu: dalībnieks pievieno savas atbildes iesūtnes id (`reply`), vadītājs tajā ieliek
 *    šifrētu rezultātu vai atbloķēšanu (`result=`, `unlock=`); `hint` (work|incident|request|start) — tikai paziņojuma tekstam;
 *  - e-pasta paziņojums iesūtnes īpašniekam (inbox.mail): tikai «ir jauns ieraksts» un skaits, bez satura; ne biežāk kā
 *    reizi 10 minūtēs vienai iesūtnei. Adresi iestata un dzēš tikai ar iesūtnes atslēgu.
 *
 * V4 (e-pasta apstiprināšana): vadītājs pieslēdz e-pastu ar kodu. mail.start nosūta 6 ciparu kodu (derīgs 15 min,
 *    5 mēģinājumi); mail.verify to pārbauda un nosūta ziņu «e-pasts savienots». Apstiprināts ir pāris e-pasts + vadītāja
 *    ierīces noslēpums (glabā tikai jaucējvērtību); inbox.mail pieņem tikai apstiprinātu adresi.
 *
 * V5 (kopsavilkums attālinātam dalībniekam): vadītājs, sākot attālināto grupu, ieliek kartītes vērtēšanas datus
 *    (grade.key, ar iesūtnes atslēgu; pareizās atbildes nekad neatdod atpakaļ). Kad dalībnieka darbs jau ir iesūtnē,
 *    dalībnieka ierīce nosūta atbildes ar dalībnieka ID (bez vārda) — grade.check tās novērtē tieši kā RouteCheck un
 *    atdod kopsavilkumu (procenti, līmenis, katra lauka kods, bez pareizajām atbildēm) vienreiz katram darbam.
 *    Vadītājs to pašu kopsavilkumu redz inbox.take atbildē (`grade`). Vērtēšanas kods ir ģenerēts no RouteCheck.
 *
 * V6 (V5.11.7): kopsavilkumu skaits ierobežots arī katrai iesūtnei (60 / 10 min) un dalībnieka ID (20 / dienā).
 *
 * Izvietošana: docs/APPS-SCRIPT.md. Pēc izvietošanas palaid install() vienreiz (V3 prasa arī e-pasta sūtīšanas atļauju).
 */

var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
var CODE_LENGTH = 5;
var VERSION = 6;
var MAX_TEXT = 60000;              // rakstzīmes; lieli iesniegumi ir vairāku QR daļu teksts
var CHUNK = 40000;                 // šūnas robeža ir 50 000
var KINDS = { task: { ttl: 12 * 3600e3, reads: 1000 }, submission: { ttl: 30 * 60e3, reads: 1 }, incident: { ttl: 30 * 60e3, reads: 1 },
              unlock: { ttl: 30 * 60e3, reads: 1 }, permission: { ttl: 30 * 60e3, reads: 1 }, result: { ttl: 30 * 60e3, reads: 1 },
              rtask: { ttl: 30 * 24 * 3600e3, reads: 100000 } };
var TEXT_RULE = /^[\x21-\x7e]+$/;
var LINK_RULE = /(^|[#?&\/])(task|submit|incident|unlock|permission|result|receipt)=[A-Za-z0-9_\-.~%]+/;
var LIMITS = { putPerMinute: 120, putPerDay: 5000, missPerMinute: 60, inboxPutPerMinute: 120, keyMissPerMinute: 20 };
var MAX_ACTIVE_CODES = 2000;       // vienlaikus derīgi kodi; lielāku skaitu atgriež ar 'full'
var INBOX_TTL = 14 * 24 * 3600e3;  // iesūtne derīga 14 dienas
var INBOX_MAX = 500;               // darbi vienā iesūtnē
var ITEM_ID_RULE = /^[A-Za-z0-9_-]{8,40}$/;
var INBOX_TEXT_RULE = /(^|[#?&\/])(submit|result|unlock)=/;   // dalībnieka darbi (submit) un vadītāja atbildes (result, unlock)
var HINTS = { work: 'darbs', incident: 'incidents', request: 'pieprasījums', start: 'darba sākums' };
var MAIL_GAP = 10 * 60e3;          // ne biežāk kā reizi 10 min vienai iesūtnei
var MAIL_CODE_TTL = 15 * 60e3, MAIL_CODE_TRIES = 5, MAIL_CODE_GAP = 60e3;
var SECRET_RULE = /^[a-f0-9]{32}$/;
var EMAIL_RULE = /^[^\s@<>()",;:]{1,64}@[A-Za-z0-9.-]{1,180}\.[A-Za-z]{2,24}$/;

function doGet() {
  return json({ ok: true, service: 'route-shortcode', version: VERSION, maxText: MAX_TEXT });
}

function doPost(e) {
  var body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json({ ok: false, error: 'bad-json' }); }
  try {
    switch (body.action) {
      case 'put': return json(put(body));
      case 'get': return json(get(body));
      case 'inbox.create': return json(inboxCreate());
      case 'inbox.put': return json(inboxPut(body));
      case 'inbox.take': return json(inboxTake(body));
      case 'inbox.ack': return json(inboxAck(body));
      case 'inbox.status': return json(inboxStatus(body));
      case 'inbox.mail': return json(inboxMail(body));
      case 'mail.start': return json(mailStart(body));
      case 'mail.verify': return json(mailVerify(body));
      case 'grade.key': return json(gradeKey(body));
      case 'grade.check': return json(gradeCheck(body));
      default: return json({ ok: false, error: 'unknown-action' });
    }
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err).slice(0, 80) });
  }
}

/* ---------- Īsie kodi ---------- */

function put(body) {
  var kind = String(body.kind || '');
  var rule = KINDS[kind];
  var text = String(body.text || '');
  if (!rule) return { ok: false, error: 'bad-kind' };
  if (!text || text.length > MAX_TEXT || !TEXT_RULE.test(text) || !LINK_RULE.test(text)) return { ok: false, error: 'bad-text' };
  if (!allow('put', LIMITS.putPerMinute) || !allowDay('put', LIMITS.putPerDay)) return { ok: false, error: 'busy' };
  var ttl = Math.min(rule.ttl, Math.max(60e3, Number(body.ttlMs) || rule.ttl));
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = table('codes');
    var now = Date.now();
    // Tas pats uzdevuma teksts atkārtoti dod to pašu kodu, kamēr tas derīgs (vadītājs var nospiest pogu vairākas reizes).
    if (kind === 'task' || kind === 'rtask') {
      var same = findRow(sheet, function (row) { return row[1] === kind && Number(row[3]) > now && joinText(row) === text; });
      if (same) return { ok: true, code: String(same.values[0]), expires: Number(same.values[3]) };
    }
    if (sheet.getLastRow() >= MAX_ACTIVE_CODES) { cleanupSheet(sheet, 3); if (sheet.getLastRow() >= MAX_ACTIVE_CODES) return { ok: false, error: 'full' }; }
    var code;
    for (var i = 0; i < 20 && !code; i++) {
      var candidate = randomCode();
      if (!findRow(sheet, function (row) { return String(row[0]) === candidate && Number(row[3]) > now; })) code = candidate;
    }
    if (!code) return { ok: false, error: 'busy' };
    sheet.appendRow([code, kind, now, now + ttl, 0, rule.reads].concat(chunks(text)));
    return { ok: true, code: code, expires: now + ttl };
  } finally { lock.releaseLock(); }
}

function get(body) {
  var code = String(body.code || '').toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== CODE_LENGTH || !code.split('').every(function (c) { return ALPHABET.indexOf(c) >= 0; })) return { ok: false, error: 'bad-code' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = table('codes'), now = Date.now();
    var hit = findRow(sheet, function (row) { return String(row[0]) === code && Number(row[3]) > now; });
    if (!hit) {
      if (!allow('miss', LIMITS.missPerMinute)) return { ok: false, error: 'busy' };
      return { ok: false, error: 'not-found' };
    }
    var row = hit.values, text = joinText(row), reads = Number(row[4]) + 1;
    if (reads >= Number(row[5])) sheet.deleteRow(hit.index);
    else sheet.getRange(hit.index, 5).setValue(reads);
    return { ok: true, kind: row[1], text: text };
  } finally { lock.releaseLock(); }
}

/* ---------- Iesūtne attālinātiem darbiem (nākotnei) ---------- */

function inboxCreate() {
  if (!allow('inbox', 60)) return { ok: false, error: 'busy' };
  var id = Utilities.getUuid().replace(/-/g, '').slice(0, 20), key = Utilities.getUuid().replace(/-/g, '');
  table('inboxes').appendRow([id, hash(key), Date.now(), Date.now() + INBOX_TTL, 0, '', 0]);   // …, skaits, e-pasts, pēdējais e-pasts
  return { ok: true, inbox: id, key: key, expires: Date.now() + INBOX_TTL };
}

/** Dalībnieks: ieliek šifrētu darbu. Atkārtota sūtīšana ar to pašu id atgriež to pašu kvīti (nekas netiek dublēts). */
function inboxPut(body) {
  var id = String(body.inbox || ''), item = String(body.id || ''), text = String(body.text || '');
  if (!/^[a-f0-9]{20}$/.test(id)) return { ok: false, error: 'bad-inbox' };
  if (!ITEM_ID_RULE.test(item)) return { ok: false, error: 'bad-id' };
  if (!text || text.length > MAX_TEXT || !TEXT_RULE.test(text) || !INBOX_TEXT_RULE.test(text)) return { ok: false, error: 'bad-text' };
  var reply = String(body.reply || ''), hint = String(body.hint || '');
  if (reply && !/^[a-f0-9]{20}$/.test(reply)) return { ok: false, error: 'bad-reply' };
  if (hint && !HINTS[hint]) hint = '';
  if (!allow('inboxPut', LIMITS.inboxPutPerMinute)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var boxes = table('inboxes'), now = Date.now();
    var box = findRow(boxes, function (row) { return String(row[0]) === id && Number(row[3]) > now; });
    if (!box) return { ok: false, error: 'not-found' };
    var sum = hash(text).slice(0, 22);
    var items = table('inbox_items');
    var same = findRow(items, function (row) { return String(row[0]) === id && String(row[1]) === item; });
    if (same) return String(same.values[3]) === sum ? { ok: true, receipt: { id: item, at: Number(same.values[2]), sha: sum }, repeated: true } : { ok: false, error: 'conflict' };
    var done = findRow(table('inbox_receipts'), function (row) { return String(row[0]) === id && String(row[1]) === item; });
    if (done) return { ok: true, receipt: { id: item, at: Number(done.values[3]), sha: String(done.values[2]) }, repeated: true, delivered: true };
    if (Number(box.values[4]) >= INBOX_MAX) return { ok: false, error: 'full' };
    boxes.getRange(box.index, 5).setValue(Number(box.values[4]) + 1);
    // Kolonnas: iesūtne, id, laiks, kontrolsumma, atbildes iesūtne, norāde, teksts… (V2 rindām 5. kolonnā jau ir teksts.)
    items.appendRow([id, item, now, sum, 'v3:' + reply, hint].concat(chunks(text)));
    notifyOwner(boxes, box, hint);
    return { ok: true, receipt: { id: item, at: now, sha: sum } };
  } finally { lock.releaseLock(); }
}

/** Dalībnieks: vai darbs ir serverī un vai vadītājs to jau saņēmis. */
function inboxStatus(body) {
  var id = String(body.inbox || ''), item = String(body.id || '');
  if (!/^[a-f0-9]{20}$/.test(id) || !ITEM_ID_RULE.test(item)) return { ok: false, error: 'bad-inbox' };
  if (!allow('status', 300)) return { ok: false, error: 'busy' };
  var stored = findRow(table('inbox_items'), function (row) { return String(row[0]) === id && String(row[1]) === item; });
  if (stored) return { ok: true, stored: true, delivered: false, sha: String(stored.values[3]) };
  var done = findRow(table('inbox_receipts'), function (row) { return String(row[0]) === id && String(row[1]) === item; });
  return done ? { ok: true, stored: true, delivered: true, sha: String(done.values[2]) } : { ok: true, stored: false, delivered: false };
}

/** Vadītājs: nolasa visus darbus, bet nedzēš tos (dzēš tikai inbox.ack pēc saglabāšanas). */
function inboxTake(body) {
  var box = openInbox(body);
  if (!box) return { ok: false, error: 'not-found' };
  var rows = table('inbox_items').getDataRange().getValues(), out = [];
  for (var r = 0; r < rows.length; r++) if (String(rows[r][0]) === box.id) {
    var v3 = String(rows[r][4]).indexOf('v3:') === 0;
    out.push({ id: String(rows[r][1]), at: Number(rows[r][2]), sha: String(rows[r][3]), text: unchunk(rows[r].slice(v3 ? 6 : 4)),
      reply: v3 ? String(rows[r][4]).slice(3) : '', hint: v3 ? String(rows[r][5] || '') : '' });
  }
  // V5: kopsavilkums, ko serveris jau izsniedza dalībniekam (tikai ID, procenti, līmenis — bez vārda).
  var graded = {};
  table('grade_results').getDataRange().getValues().forEach(function (row) {
    if (String(row[0]) === box.id) graded[String(row[1])] = { pid: String(row[2]), at: Number(row[3]), pct: Number(row[4]), lv: String(row[5] || ''), gr: String(row[6] || '') };
  });
  out.forEach(function (item) { if (graded[item.id]) item.grade = graded[item.id]; });
  return { ok: true, items: out };
}

/** Vadītājs: apstiprina saglabātos darbus; tikai tad tie tiek dzēsti, un dalībnieks redz «vadītājs saņēma». */
function inboxAck(body) {
  var box = openInbox(body);
  if (!box) return { ok: false, error: 'not-found' };
  var ids = Array.isArray(body.ids) ? body.ids.map(String).filter(function (x) { return ITEM_ID_RULE.test(x); }).slice(0, INBOX_MAX) : [];
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var items = table('inbox_items'), receipts = table('inbox_receipts'), rows = items.getDataRange().getValues(), removed = 0, now = Date.now();
    for (var r = rows.length - 1; r >= 0; r--) {
      if (String(rows[r][0]) !== box.id || ids.indexOf(String(rows[r][1])) < 0) continue;
      receipts.appendRow([box.id, String(rows[r][1]), String(rows[r][3]), Number(rows[r][2]), now]);
      items.deleteRow(r + 1);
      removed++;
    }
    var boxes = table('inboxes');
    boxes.getRange(box.index, 5).setValue(Math.max(0, Number(box.values[4]) - removed));
    return { ok: true, removed: removed };
  } finally { lock.releaseLock(); }
}

/** Vadītājs (ar iesūtnes atslēgu): iestata vai dzēš e-pastu paziņojumiem. Tukša adrese — paziņojumi izslēgti. */
function inboxMail(body) {
  var box = openInbox(body);
  if (!box) return { ok: false, error: 'not-found' };
  var email = String(body.email || '').trim();
  if (email && (email.length > 254 || !EMAIL_RULE.test(email))) return { ok: false, error: 'bad-email' };
  if (email && !mailVerified(email, body.secret)) return { ok: false, error: 'not-verified' };   // V4: tikai apstiprināta adrese
  if (!allow('mailSet', 30)) return { ok: false, error: 'busy' };
  table('inboxes').getRange(box.index, 6).setValue(email);
  return { ok: true, email: email };
}

/* ---------- V4 e-pasta apstiprināšana ---------- */

function mailPair(email, secret) { return hash(String(email).trim().toLowerCase() + '|' + String(secret || '')); }
function mailVerified(email, secret) {
  if (!SECRET_RULE.test(String(secret || ''))) return false;
  var pair = mailPair(email, secret);
  return !!findRow(table('mail_verified'), function (row) { return String(row[0]) === pair; });
}
function mailCode() {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now());
  var n = 0;
  for (var i = 0; i < 4; i++) n = n * 256 + ((bytes[i] + 256) % 256);
  return ('000000' + (n % 1000000)).slice(-6);
}
/** Vadītājs: pieprasa apstiprināšanas kodu. Jau apstiprinātam pārim kodu nesūta. */
function mailStart(body) {
  var email = String(body.email || '').trim(), secret = String(body.secret || '');
  if (!email || email.length > 254 || !EMAIL_RULE.test(email)) return { ok: false, error: 'bad-email' };
  if (!SECRET_RULE.test(secret)) return { ok: false, error: 'bad-secret' };
  if (mailVerified(email, secret)) return { ok: true, verified: true };
  if (!allow('mailStart', 10)) return { ok: false, error: 'busy' };
  var pair = mailPair(email, secret), sheet = table('mail_codes'), now = Date.now();
  var old = findRow(sheet, function (row) { return String(row[0]) === pair; });
  if (old && now - Number(old.values[4]) < MAIL_CODE_GAP) return { ok: false, error: 'wait' };
  if (old) sheet.deleteRow(old.index);
  if (typeof MailApp === 'undefined' || MailApp.getRemainingDailyQuota() < 5) return { ok: false, error: 'mail-quota' };
  var code = mailCode();
  sheet.appendRow([pair, hash(code + '|' + pair), now + MAIL_CODE_TTL, 0, now]);
  MailApp.sendEmail({ to: email, subject: 'RouteMaster: e-pasta savienošanas kods ' + code, name: 'RouteMaster',
    body: 'Jūsu RouteMaster e-pasta savienošanas kods: ' + code + '\n\nIerakstiet to RouteMaster iestatījumos sadaļā «E-pasta paziņojumi». Kods derīgs 15 minūtes.\n\n' +
      'Ja Jūs šo nepieprasījāt, vienkārši ignorējiet šo vēstuli — e-pasts netiks pieslēgts.\n— RouteMaster (CADET.LV)' });
  return { ok: true, pending: true, expires: now + MAIL_CODE_TTL };
}
/** Vadītājs: ievada kodu. Pareizs kods apstiprina pāri un nosūta ziņu par savienojumu. */
function mailVerify(body) {
  var email = String(body.email || '').trim(), secret = String(body.secret || ''), code = String(body.code || '').replace(/\s/g, '');
  if (!email || !EMAIL_RULE.test(email) || !SECRET_RULE.test(secret)) return { ok: false, error: 'bad-email' };
  if (!/^\d{6}$/.test(code)) return { ok: false, error: 'bad-code' };
  var pair = mailPair(email, secret), sheet = table('mail_codes'), now = Date.now();
  var row = findRow(sheet, function (r) { return String(r[0]) === pair; });
  if (!row) return { ok: false, error: 'no-code' };
  if (Number(row.values[2]) <= now) { sheet.deleteRow(row.index); return { ok: false, error: 'expired' }; }
  if (Number(row.values[3]) >= MAIL_CODE_TRIES) return { ok: false, error: 'locked' };
  if (String(row.values[1]) !== hash(code + '|' + pair)) { sheet.getRange(row.index, 4).setValue(Number(row.values[3]) + 1); return { ok: false, error: 'bad-code' }; }
  sheet.deleteRow(row.index);
  if (!mailVerified(email, secret)) table('mail_verified').appendRow([pair, now]);
  try {
    MailApp.sendEmail({ to: email, subject: 'RouteMaster: e-pasts savienots', name: 'RouteMaster',
      body: 'Šis e-pasts ir savienots ar RouteMaster. Uz to nāks īsi paziņojumi, kad attālināti pienāk darbs, incidents, pieprasījums vai darba sākums ' +
        '(bez darbu satura, ne biežāk kā reizi 10 minūtēs).\n\nPaziņojumus var izslēgt RouteMaster iestatījumos.\n— RouteMaster (CADET.LV)' });
  } catch (err) { /* Apstiprinājums paliek spēkā arī bez šīs vēstules. */ }
  return { ok: true, verified: true };
}

/** Īss e-pasts iesūtnes īpašniekam: bez dalībnieku datiem (darbi ir šifrēti), ne biežāk kā reizi 10 min. */
function notifyOwner(boxes, box, hint) {
  var email = String(box.values[5] || ''), last = Number(box.values[6] || 0), now = Date.now();
  if (!email || now - last < MAIL_GAP || typeof MailApp === 'undefined') return;
  try {
    if (MailApp.getRemainingDailyQuota() < 5) return;
    boxes.getRange(box.index, 7).setValue(now);
    var what = HINTS[hint] || 'darbs vai pieprasījums';
    MailApp.sendEmail({ to: email, subject: 'RouteMaster: jauns attālināts ieraksts (' + what + ')',
      body: 'RouteMaster iesūtnē ir jauns attālināti nosūtīts ieraksts (' + what + ').\n\nAtver RouteMaster — tas tiks saņemts un saglabāts automātiski. ' +
        'Saturs ir šifrēts, tāpēc šajā vēstulē tā nav.\n\nNākamais paziņojums ne ātrāk kā pēc 10 minūtēm.\n— RouteMaster (CADET.LV)', name: 'RouteMaster' });
  } catch (err) { /* E-pasts nedrīkst traucēt darba saglabāšanu. */ }
}

function openInbox(body) {
  var id = String(body.inbox || ''), key = String(body.key || '');
  if (!/^[a-f0-9]{20}$/.test(id) || !key) return null;
  if (peek('keyMiss') >= LIMITS.keyMissPerMinute) return null;   // atslēgas minēšana: pēc 20 kļūdām minūtē visi atteikumi
  var box = findRow(table('inboxes'), function (row) { return String(row[0]) === id; });
  if (!box || String(box.values[1]) !== hash(key)) { allow('keyMiss', LIMITS.keyMissPerMinute); return null; }
  return { id: id, index: box.index, values: box.values };
}

/* ---------- V5 kopsavilkums attālinātam dalībniekam ---------- */

var GRADE_FIELDS = ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'];
var PID_RULE = /^[A-Z2-9]{5}$/;
var TASK_RULE = /^[\w-]{1,100}$/;
var GRADE_TTL = 30 * 24 * 3600e3;

/** Vadītājs (ar iesūtnes atslēgu): kartītes vērtēšanas dati šīs iesūtnes uzdevumam. Atkārtoti — aizstāj. */
function gradeKey(body) {
  var box = openInbox(body);
  if (!box) return { ok: false, error: 'not-found' };
  var task = String(body.task || ''), spec = body.spec;
  if (!TASK_RULE.test(task) || !spec || typeof spec !== 'object') return { ok: false, error: 'bad-spec' };
  if (!Array.isArray(spec.fields) || !spec.fields.length || !spec.fields.every(function (k) { return GRADE_FIELDS.indexOf(k) >= 0; })) return { ok: false, error: 'bad-spec' };
  if (!Array.isArray(spec.refs) || !spec.refs.length || spec.refs.length > 60) return { ok: false, error: 'bad-spec' };
  var text = JSON.stringify({ fields: spec.fields, refs: spec.refs, cfg: spec.cfg || {}, given: spec.given || {}, pp: spec.pp || null });
  if (text.length > MAX_TEXT) return { ok: false, error: 'bad-spec' };
  if (!allow('gradeKey', 60)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = table('grade_keys');
    var old = findRow(sheet, function (row) { return String(row[0]) === box.id && String(row[1]) === task; });
    if (old) sheet.deleteRow(old.index);
    sheet.appendRow([box.id, task, Date.now() + GRADE_TTL].concat(chunks(text)));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Dalībnieks: novērtē jau iesūtītu darbu. Viens kopsavilkums katram darbam; atkārtots pieprasījums atdod to pašu. */
function gradeCheck(body) {
  var id = String(body.inbox || ''), item = String(body.id || ''), task = String(body.task || ''), pid = String(body.pid || '');
  if (!/^[a-f0-9]{20}$/.test(id) || !ITEM_ID_RULE.test(item) || !TASK_RULE.test(task)) return { ok: false, error: 'bad-request' };
  if (!PID_RULE.test(pid)) return { ok: false, error: 'bad-pid' };
  var a = body.a;
  if (!Array.isArray(a) || a.length > 60 || !a.every(function (row) { return Array.isArray(row) && row.length <= 10 && row.every(function (v) { return typeof v === 'string' && v.length <= 200; }); })) return { ok: false, error: 'bad-answers' };
  if (!allow('gradeCheck', 120)) return { ok: false, error: 'busy' };
  // V5.11.7: per inbox at most 60 summaries in 10 minutes and 20 per participant ID in a day (guessing with fake work is slowed down).
  if (!allowSpan('gc:' + id, 60, 600) || !allowSpan('gp:' + id + ':' + pid, 20, 86400)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var results = table('grade_results');
    var done = findRow(results, function (row) { return String(row[0]) === id && String(row[1]) === item; });
    if (done) return String(done.values[2]) === pid ? { ok: true, pid: pid, summary: JSON.parse(unchunk(done.values.slice(8))), repeated: true } : { ok: false, error: 'conflict' };
    // Pārbaude tikai pēc iesniegšanas: darbam jau jābūt šajā iesūtnē (vai vadītājs to jau saņēmis).
    var stored = findRow(table('inbox_items'), function (row) { return String(row[0]) === id && String(row[1]) === item; })
      || findRow(table('inbox_receipts'), function (row) { return String(row[0]) === id && String(row[1]) === item; });
    if (!stored) return { ok: false, error: 'not-submitted' };
    var key = findRow(table('grade_keys'), function (row) { return String(row[0]) === id && String(row[1]) === task && Number(row[2]) > Date.now(); });
    if (!key) return { ok: false, error: 'no-key' };
    var spec = JSON.parse(unchunk(key.values.slice(3)));
    if (a.length !== spec.refs.length || !a.every(function (row) { return row.length === spec.fields.length; })) return { ok: false, error: 'bad-answers' };
    if (results.getDataRange().getValues().filter(function (row) { return String(row[0]) === id; }).length >= INBOX_MAX) return { ok: false, error: 'full' };
    var summary = routeGrade(spec, a), now = Date.now();
    results.appendRow([id, item, pid, now, summary.pct, summary.lv || '', String(summary.gr === '' ? '' : summary.gr), now + GRADE_TTL].concat(chunks(JSON.stringify(summary))));
    return { ok: true, pid: pid, summary: summary };
  } finally { lock.releaseLock(); }
}

/* ---------- V5 vērtēšana (ģenerēts no RouteCheck: scripts/server-grading.mjs; nelabot ar roku) ---------- */
// Viena vērtēšana vienā izsaukumā: kartītes iestatījumi (cfg), posmi ar pareizajām atbildēm (refs) un lauki.
// Teksti (uiText) šeit netiek tulkoti; kopsavilkumā nonāk tikai kodi un skaitļi, nevis pareizās atbildes.
function routeGrade(spec, answers) {
  var uiText = function (s) { if (Array.isArray(s)) { var out = s[0]; for (var i = 1; i < s.length; i++) out += String(arguments[i]) + s[i]; return out; } return s; };
  var cfg = spec.cfg || {}, refs = spec.refs || [], fields = spec.fields.map(function (k) { return [k, k]; }), given = spec.given || {}, graded = {};
  function autoGraded() { var off = cfg.gradeOff || {}; fields.forEach(function (f) { var k = f[0]; graded[k] = !given[k] && !off[k] && refs.some(function (r) { return String((r && r[k]) == null ? '' : r[k]).trim() !== ''; }); }); }
const defaultGrades = () => [0, 10, 20, 33, 45, 55, 65, 75, 85, 95];
const COORD_DIGITS = [4, 6, 8, 10, 12];
const coordinateDigits = value => COORD_DIGITS.includes(value) ? value : 8;
const isCoordinateField = key => key === 'from' || key === 'to';
const validCoordinate = (value, digits) => value.length === digits && /^\d+$/.test(value);
const signed = n => n > 0 ? '+' + n : String(n);
function toler(r) { return { ...cfg, ...r.over }; }
function distTol(t) { return t.dmode === 'meters' ? +t.meters : Math.round(+t.scale * +t.mm / 1000 * 100) / 100; }
function evaluate(r, a, k) { const v = String(a[k] ?? ''), p = String(r[k] ?? ''), t = toler(r); if (given[k] || !graded[k] || !p.trim())
    return { s: 'off', p, v, why: given[k] ? uiText('Dots uzdevumā') : uiText('Nevērtē'), score: null }; if (!v.trim())
    return { s: 'bad', p, v, why: uiText('Nav atbildes'), score: 0 }; let exact = false, ok = false, why = ''; if (isCoordinateField(k)) {
    const digits = coordinateDigits(cfg.coordDigits), half = digits / 2;
    if (!validCoordinate(v, digits) || !validCoordinate(p, digits))
        return { s: 'bad', p, v, why: uiText`Nepieciešami ${digits} cipari`, score: 0 };
    const x = +v.slice(0, half) - +p.slice(0, half), y = +v.slice(half) - +p.slice(half);
    exact = x === 0 && y === 0;
    ok = Math.abs(x) <= t.x && Math.abs(y) <= t.y;
    why = `X ${signed(x)} / Y ${signed(y)} · ±${t.x}/±${t.y}`;
}
else if (k === 'angle' || k === 'distance') {
    const vN = Number(v.replace(',', '.')), pN = Number(p.replace(',', '.'));
    if (!/^\d+(?:[.,]\d+)?$/.test(v.trim()) || !/^\d+(?:[.,]\d+)?$/.test(p.trim()) || !Number.isFinite(vN) || !Number.isFinite(pN) || vN < 0 || pN < 0 || (k === 'angle' && (vN > 360 || pN > 360)))
        return { s: 'bad', p, v, why: uiText('Nederīga vērtība'), score: 0 };
    let d = vN - pN;
    if (k === 'angle')
        d = ((d + 540) % 360) - 180;
    const lim = k === 'angle' ? t.angle : distTol(t);
    exact = d === 0;
    ok = Math.abs(d) <= lim + 1e-9;
    why = `Δ ${signed(Math.round(d * 100) / 100)}${k === 'angle' ? '°' : ' m'} · ±${lim}${k === 'angle' ? '°' : ' m'}`;
}
else {
    exact = ok = v.trim().toLocaleLowerCase('lv') === p.trim().toLocaleLowerCase('lv');
    why = ok ? uiText('Sakrīt') : uiText('Atšķirīgs teksts');
} return { s: exact ? 'ok' : ok ? 'near' : 'bad', p, v, why: exact ? uiText('Precīzi') : why, score: ok ? 1 : 0 }; }
const defaultPoints = () => Object.fromEntries(fields.map(([k]) => [k, 1]));
const round2 = n => Math.round(n * 100) / 100;
function weigh(c, k) { const w = Math.max(0, +((cfg.points || defaultPoints())[k] ?? 1) || 0), credit = Math.max(0, Math.min(100, +(cfg.nearCredit ?? 100))) / 100; c.max = w; c.pts = c.score === null ? null : c.s === 'ok' ? w : c.s === 'near' ? round2(w * credit) : 0; return c; }
function assess(s) {
    autoGraded();
    const rows = refs.map((r, i) => Object.fromEntries(fields.map(([k]) => [k, weigh(evaluate(r, s.answers[i] || {}, k), k)])));
    const a = rows.flatMap(Object.values).filter(c => c.score !== null), points = round2(a.reduce((n, c) => n + c.pts, 0)), total = round2(a.reduce((n, c) => n + c.max, 0));
    return { rows, points, total, pct: total ? Math.round(points / total * 100) : 0, ok: a.filter(c => c.s === 'ok').length, near: a.filter(c => c.s === 'near').length, bad: a.filter(c => c.s === 'bad').length };
}
function gradeOf(pct, g = cfg.grades || defaultGrades()) { let r = 1; for (let i = 0; i < 10; i++) if (pct >= +g[i]) r = i + 1; return r; }
function levelOf(pct, l = cfg.levels || { ap: 80, da: 50 }) { return pct >= +l.ap ? 'AP' : pct >= +l.da ? 'DA' : 'NA'; }
function markOf(pct) {
    const m = cfg.gradeMode || 'apguve';
    return { level: m === 'apguve' || m === 'abi' ? levelOf(pct) : '', grade: m === 'balles' || m === 'abi' ? gradeOf(pct) : '' };
}
function isNum(v, max = Infinity) { v = String(v ?? '').trim(); if (!/^\d+(?:[.,]\d+)?$/.test(v)) return false; const n = Number(v.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= max; }
const fbKind = k => k === 'from' || k === 'to' ? 'coord' : k === 'angle' || k === 'distance' ? k : '';
function band(x, lims) { let i = 0; while (i < lims.length && x > lims[i]) i++; return i; }
function fbCode(c, k, digits = 8, row = null, t = null) {
    if (c.s === 'off') return 0;
    if (c.s === 'ok') return 1;
    if (c.s === 'near') return 2;
    const v = String(c.v ?? '').trim(), p = String(c.p ?? '').trim();
    if (!v) return 3;
    const kind = fbKind(k);
    if (!kind) return 9;
    if (kind === 'coord') {
        if (!validCoordinate(v, digits) || !validCoordinate(p, digits)) return 4;
        const half = digits / 2;
        const vx = v.slice(0, half), vy = v.slice(half), px = p.slice(0, half), py = p.slice(half);
        const other = String(row?.[k === 'from' ? 'to' : 'from']?.p ?? '').trim();
        if (other && v === other) return 27;
        if (vx === py && vy === px) return 13;
        const unit = 10 ** (5 - half), floor = Math.floor(100 / unit), dx0 = Math.abs(+vx - +px), dy0 = Math.abs(+vy - +py);
        const nearCoord = t && Number.isFinite(+t.x) && Number.isFinite(+t.y) && dx0 <= Math.max(3 * +t.x, floor) && dy0 <= Math.max(3 * +t.y, floor);
        if (half === 2) return vx !== px && vy !== py ? 12 : vx !== px ? 10 : 11;
        const gx = vx.slice(0, 2), gy = vy.slice(0, 2), pgx = px.slice(0, 2), pgy = py.slice(0, 2);
        const dx = vx.slice(2), dy = vy.slice(2), pdx = px.slice(2), pdy = py.slice(2);
        const arrangements = [pgx + pgy + pdx + pdy, pdx + pdy + pgx + pgy, pdx + pgx + pdy + pgy, pgx + pgy + pdy + pdx];
        // Atpazīst iesniegto ciparu izkārtojumu; rakstīšanas laiki un starpvērtības te nav zināmas.
        const arrangement = arrangements.indexOf(v);
        if (arrangement >= 0 && arrangement === arrangements.lastIndexOf(v)) return 32 + arrangement;
        if (pgx !== pgy && gx === pgy && gy === pgx && dx === pdx && dy === pdy) return 14;
        if (pdx !== pdy && gx === pgx && gy === pgy && dx === pdy && dy === pdx) return 15;
        // 6.19.1: katru daļu (X, Y) vērtē atsevišķi — atrod ciparu apmaiņas vienā daļā, ja otra daļa ir pareiza vai gandrīz pareiza.
        const ptNear = (a, b, tl) => Math.abs(+a - +b) <= Math.max(3 * (+tl || 0), floor);
        const rev2 = a => a.length === 2 && a[0] !== a[1] ? a[1] + a[0] : null;
        const partKind = (va, pa, tl) => {
            if (va === pa) return 'ok';
            const sq = half >= 3 ? 2 : half, vs = va.slice(0, sq), ps = pa.slice(0, sq), vp = va.slice(sq), pp = pa.slice(sq);
            if (vs === ps && rev2(pp) === vp) return 'ptFlip';
            if (rev2(ps) === vs && ptNear(vp, pp, tl)) return 'sqFlip';
            if ([...pa].some((_, i) => i < pa.length - 1 && pa[i] !== pa[i + 1] && pa.slice(0, i) + pa[i + 1] + pa[i] + pa.slice(i + 2) === va)) return 'swap';
            return ptNear(va, pa, tl) ? 'near' : 'wrong';
        };
        if (t) {
            const kx = partKind(vx, px, t.x), ky = partKind(vy, py, t.y), fine = k => k === 'ok' || k === 'near';
            const one = kind => (kx === kind && fine(ky)) || (ky === kind && fine(kx));
            if (one('sqFlip')) return 29;
            if (one('ptFlip')) return 31;
            if (one('swap')) return 30;
        }
        if (nearCoord && gx === pgx && gy === pgy) return 26;
        if ((gx !== pgx || gy !== pgy) && dx === pdx && dy === pdy) return 16;
        if (gx === pgx && gy === pgy) return 17;
        return vx !== px && vy !== py ? 12 : vx !== px ? 10 : 11;
    }
    const vN = Number(v.replace(',', '.')), pN = Number(p.replace(',', '.'));
    if (!isNum(v, kind === 'angle' ? 360 : Infinity) || !isNum(p, kind === 'angle' ? 360 : Infinity)) return 4;
    if (kind === 'angle') {
        const ad = Math.abs(((vN - pN + 540) % 360) - 180), tol = Math.max(0, +t?.angle || 0), m = Math.max(tol, 5);
        if (t && ad <= Math.max(3 * tol, 10)) return 21;
        if (ad >= 180 - m) return 18;
        if (Math.abs(ad - 90) <= m) return 19;
        const mirror = (vN + pN) % 360;
        if (ad > 2 * m && Math.min(mirror, 360 - mirror) <= m) return 20;
        if (ad > 2 * m && Math.abs((vN + pN) % 360 - 180) <= m) return 28;
        return 5 + band(ad, [10, 30, 90]);
    }
    if (pN > 0 && vN > 0) {
        const ratio = vN / pN, near = x => Math.abs(ratio / x - 1) <= 0.1, tol = t ? distTol(t) : NaN;
        if (Number.isFinite(tol) && Math.abs(vN - pN) <= Math.max(3 * tol, 0.1 * pN)) return 25;
        if (near(1000) || near(0.001)) return 23;
        if (near(10) || near(0.1)) return 22;
        if (near(2) || near(0.5)) return 24;
    }
    return 5 + band(pN > 0 ? Math.abs(vN - pN) / pN * 100 : 100, [10, 25, 50]);
}
  var s = { answers: answers.map(function (row) { var o = {}; fields.forEach(function (f, i) { o[f[0]] = String(row[i] == null ? '' : row[i]); }); return o; }) };
  var digits = coordinateDigits(cfg.coordDigits), r = assess(s), mk = markOf(r.pct);
  var codes = r.rows.map(function (row, i) { return fields.map(function (f) { return fbCode(row[f[0]], f[0], digits, row, refs[i] ? toler(refs[i]) : null); }); });
  var empty = codes.reduce(function (n, row) { return n + row.filter(function (c) { return c === 3; }).length; }, 0);
  var limits = refs.map(function (ref) { var t = toler(ref); return [+t.x, +t.y, +t.angle, distTol(t)]; });
  var out = { v: 2, tl: limits, pct: r.pct, lv: mk.level, gr: mk.grade, pt: [r.points, r.total], c: [r.ok, r.near, r.bad - empty, empty],
    nc: Math.max(0, Math.min(100, +(cfg.nearCredit == null ? 100 : cfg.nearCredit))), f: fields.map(function (f) { return f[0]; }),
    r: codes.map(function (row) { return row.map(function (c) { return c.toString(36); }).join(''); }) };
  if (digits !== 8) out.digits = digits;
  if (spec.pp) out.pp = spec.pp;
  return out;
}
/* ---------- V5 vērtēšanas beigas ---------- */

/* ---------- Uzturēšana ---------- */

/** Palaid vienreiz pēc izvietošanas: izveido tabulu un ikdienas tīrīšanu (tā arī uztur projektu aktīvu). */
function install() {
  table('codes'); table('inboxes'); table('inbox_items'); table('inbox_receipts'); table('mail_codes'); table('mail_verified'); table('grade_keys'); table('grade_results');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cleanup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(3).create();
  cleanup();
  return 'Gatavs';
}

/** Dzēš beigušos kodus, iesūtnes un to darbus. Palaižas katru dienu. */
function cleanup() {
  cleanupSheet(table('codes'), 3);
  cleanupSheet(table('inboxes'), 3);
  cleanupSheet(table('mail_codes'), 2);
  cleanupSheet(table('grade_keys'), 2);
  cleanupSheet(table('grade_results'), 7);
  var live = {};
  table('inboxes').getDataRange().getValues().forEach(function (row) { if (row[0]) live[String(row[0])] = true; });
  ['inbox_items', 'inbox_receipts'].forEach(function (name) {
    var sheet = table(name), rows = sheet.getDataRange().getValues();
    for (var r = rows.length - 1; r >= 0; r--) if (rows[r][0] && !live[String(rows[r][0])]) sheet.deleteRow(r + 1);
  });
  PropertiesService.getScriptProperties().setProperty('lastCleanup', String(Date.now()));
}

function cleanupSheet(sheet, expiresColumn) {
  var now = Date.now(), values = sheet.getDataRange().getValues();
  for (var r = values.length - 1; r >= 0; r--) if (values[r][0] && Number(values[r][expiresColumn]) <= now) sheet.deleteRow(r + 1);
}

/* ---------- Palīgi ---------- */

function table(name) {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('sheet');
  var book = id ? SpreadsheetApp.openById(id) : null;
  if (!book) { book = SpreadsheetApp.create('Route īsie kodi (automātiski)'); props.setProperty('sheet', book.getId()); }
  var sheet = book.getSheetByName(name);
  if (!sheet) { sheet = book.insertSheet(name); sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).setNumberFormat('@'); }
  return sheet;
}

function findRow(sheet, test) {
  var values = sheet.getDataRange().getValues();
  for (var r = 0; r < values.length; r++) if (values[r][0] && test(values[r])) return { index: r + 1, values: values[r] };
  return null;
}

function chunks(text) {
  var out = [];
  // Each piece starts with "~" so that a sheet never reads it as a number or a formula.
  for (var i = 0; i < text.length; i += CHUNK) out.push('~' + text.slice(i, i + CHUNK));
  return out;
}

function unchunk(cells) { return cells.filter(function (c) { return c !== '' && c !== null; }).map(function (c) { return String(c).replace(/^~/, ''); }).join(''); }
function joinText(row) { return unchunk(row.slice(6)); }

function randomCode() {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now());
  var code = '';
  for (var i = 0; i < CODE_LENGTH; i++) code += ALPHABET.charAt((bytes[i] + 256) % ALPHABET.length);
  return code;
}

function hash(text) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

/** Kopīgs skaitītājs minūtē (bez IP — Apps Script to nedod). */
function allow(name, limit) {
  var cache = CacheService.getScriptCache(), key = 'rate:' + name + ':' + Math.floor(Date.now() / 60e3);
  var count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), 120);
  return count <= limit;
}

/** Skaitītājs brīvi izvēlētā logā (sekundes, ≤ 6 h kešatmiņā). */
function allowSpan(name, limit, seconds) {
  var cache = CacheService.getScriptCache(), key = 'span:' + name + ':' + Math.floor(Date.now() / (seconds * 1000));
  var count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), Math.min(21600, seconds + 60));
  return count <= limit;
}

function peek(name) {
  return Number(CacheService.getScriptCache().get('rate:' + name + ':' + Math.floor(Date.now() / 60e3)) || 0);
}

/** Dienas skaitītājs (kešatmiņa ≤ 6 h, tāpēc robeža ir aptuvena, bet pietiekama ļaunprātīgai pildīšanai). */
function allowDay(name, limit) {
  var cache = CacheService.getScriptCache(), key = 'day:' + name + ':' + new Date(Date.now()).toISOString().slice(0, 10);
  var count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), 21600);
  return count <= limit;
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

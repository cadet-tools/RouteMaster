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
 * Izvietošana: docs/APPS-SCRIPT.md. Pēc izvietošanas palaid install() vienreiz (V3 prasa arī e-pasta sūtīšanas atļauju).
 */

var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
var CODE_LENGTH = 5;
var VERSION = 4;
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

/* ---------- Uzturēšana ---------- */

/** Palaid vienreiz pēc izvietošanas: izveido tabulu un ikdienas tīrīšanu (tā arī uztur projektu aktīvu). */
function install() {
  table('codes'); table('inboxes'); table('inbox_items'); table('inbox_receipts'); table('mail_codes'); table('mail_verified');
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

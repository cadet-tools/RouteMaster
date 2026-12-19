/**
 * Route saimes īso kodu serveris (Google Apps Script), V1.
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
 * Nākotnei (attālināts darbs bez QR): "iesūtne" — vadītājs izveido iesūtni (publisks id + slepena atslēga),
 * dalībnieks ieliek šifrētu iesniegumu, vadītājs savāc visus ar atslēgu. Klienta puse vēl nav pieslēgta.
 *
 * Izvietošana: docs/APPS-SCRIPT.md. Pēc izvietošanas palaid install() vienreiz.
 */

var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
var CODE_LENGTH = 5;
var MAX_TEXT = 60000;              // rakstzīmes; garākie RouteCheck QR teksti ir daži KB
var CHUNK = 40000;                 // šūnas robeža ir 50 000
var KINDS = { task: { ttl: 12 * 3600e3, reads: 1000 }, submission: { ttl: 30 * 60e3, reads: 1 }, incident: { ttl: 30 * 60e3, reads: 1 },
              unlock: { ttl: 30 * 60e3, reads: 1 }, permission: { ttl: 30 * 60e3, reads: 1 }, result: { ttl: 30 * 60e3, reads: 1 } };
var TEXT_RULE = /^[\x21-\x7e]+$/;
var LINK_RULE = /(^|[#?&\/])(task|submit|incident|unlock|permission|result|receipt)=[A-Za-z0-9_\-.~%]+/;
var LIMITS = { putPerMinute: 300, missPerMinute: 60, inboxPutPerMinute: 300 };
var INBOX_TTL = 14 * 24 * 3600e3;  // iesūtne derīga 14 dienas
var INBOX_MAX = 500;               // darbi vienā iesūtnē

function doGet() {
  return json({ ok: true, service: 'route-shortcode', version: 1 });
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
  if (!allow('put', LIMITS.putPerMinute)) return { ok: false, error: 'busy' };
  var ttl = Math.min(rule.ttl, Math.max(60e3, Number(body.ttlMs) || rule.ttl));
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = table('codes');
    var now = Date.now();
    // Tas pats uzdevuma teksts atkārtoti dod to pašu kodu, kamēr tas derīgs (vadītājs var nospiest pogu vairākas reizes).
    if (kind === 'task') {
      var same = findRow(sheet, function (row) { return row[1] === kind && Number(row[3]) > now && joinText(row) === text; });
      if (same) return { ok: true, code: String(same.values[0]), expires: Number(same.values[3]) };
    }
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
  table('inboxes').appendRow([id, hash(key), Date.now(), Date.now() + INBOX_TTL, 0]);
  return { ok: true, inbox: id, key: key, expires: Date.now() + INBOX_TTL };
}

function inboxPut(body) {
  var id = String(body.inbox || ''), text = String(body.text || '');
  if (!/^[a-f0-9]{20}$/.test(id)) return { ok: false, error: 'bad-inbox' };
  if (!text || text.length > MAX_TEXT || !TEXT_RULE.test(text) || !/(^|[#?&\/])submit=/.test(text)) return { ok: false, error: 'bad-text' };
  if (!allow('inboxPut', LIMITS.inboxPutPerMinute)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var boxes = table('inboxes'), now = Date.now();
    var box = findRow(boxes, function (row) { return row[0] === id && Number(row[3]) > now; });
    if (!box) return { ok: false, error: 'not-found' };
    if (Number(box.values[4]) >= INBOX_MAX) return { ok: false, error: 'full' };
    boxes.getRange(box.index, 5).setValue(Number(box.values[4]) + 1);
    table('inbox_items').appendRow([id, now].concat(chunks(text)));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function inboxTake(body) {
  var id = String(body.inbox || ''), key = String(body.key || '');
  if (!/^[a-f0-9]{20}$/.test(id) || !key) return { ok: false, error: 'bad-inbox' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var boxes = table('inboxes');
    var box = findRow(boxes, function (row) { return row[0] === id; });
    if (!box || box.values[1] !== hash(key)) { allow('miss', LIMITS.missPerMinute); return { ok: false, error: 'not-found' }; }
    var items = table('inbox_items'), values = items.getDataRange().getValues(), texts = [];
    for (var r = values.length - 1; r >= 0; r--) {
      if (values[r][0] !== id) continue;
      texts.unshift(unchunk(values[r].slice(2)));
      items.deleteRow(r + 1);
    }
    boxes.getRange(box.index, 5).setValue(0);
    return { ok: true, texts: texts };
  } finally { lock.releaseLock(); }
}

/* ---------- Uzturēšana ---------- */

/** Palaid vienreiz pēc izvietošanas: izveido tabulu un ikdienas tīrīšanu (tā arī uztur projektu aktīvu). */
function install() {
  table('codes'); table('inboxes'); table('inbox_items');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cleanup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(3).create();
  cleanup();
  return 'Gatavs';
}

/** Dzēš beigušos kodus un iesūtnes. Palaižas katru dienu. */
function cleanup() {
  var now = Date.now();
  [['codes', 3], ['inboxes', 3]].forEach(function (pair) {
    var sheet = table(pair[0]), values = sheet.getDataRange().getValues();
    for (var r = values.length - 1; r >= 0; r--) if (values[r][0] && Number(values[r][pair[1]]) <= now) sheet.deleteRow(r + 1);
  });
  var live = {};
  table('inboxes').getDataRange().getValues().forEach(function (row) { if (row[0]) live[row[0]] = true; });
  var items = table('inbox_items'), rows = items.getDataRange().getValues();
  for (var r = rows.length - 1; r >= 0; r--) if (rows[r][0] && !live[rows[r][0]]) items.deleteRow(r + 1);
  PropertiesService.getScriptProperties().setProperty('lastCleanup', String(now));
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

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

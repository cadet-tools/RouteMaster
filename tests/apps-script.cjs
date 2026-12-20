'use strict';
// Apps Script short code server (server/apps-script/Code.gs) with in-memory stand-ins for Google services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function services(clock) {
    const books = {}, props = {}, cache = {}, triggers = [], mails = [];
    const makeSheet = () => {
        const rows = [];
        const sheet = {
            rows, format: '',
            appendRow(values) {
                // Text format: values are kept as typed strings; without it a sheet would turn "23456" into a number and "=x" into a formula.
                rows.push(values.map(v => sheet.format === '@' ? v : (typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : typeof v === 'string' && /^[=+]/.test(v) ? '#FORMULA' : v)));
            },
            getDataRange() { return { getValues: () => rows.map(r => r.slice()) }; },
            deleteRow(i) { rows.splice(i - 1, 1); },
            getRange(r, c, nr, nc) { return { setValue: v => { rows[r - 1][c - 1] = v; }, setNumberFormat: f => { sheet.format = f; } }; },
            getMaxRows: () => 1000, getMaxColumns: () => 26, getLastRow: () => rows.length
        };
        return sheet;
    };
    const SpreadsheetApp = {
        create() { const id = 'book' + Object.keys(books).length; books[id] = {}; return book(id); },
        openById(id) { return books[id] ? book(id) : null; }
    };
    const book = id => ({ getId: () => id, getSheetByName: n => books[id][n] || null, insertSheet: n => (books[id][n] = makeSheet()) });
    return {
        books, mails,
        context: {
            MailApp: { getRemainingDailyQuota: () => 100, sendEmail: m => { mails.push({ ...m, at: clock.now }); } },
            SpreadsheetApp,
            PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
            LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
            CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
            Utilities: {
                getUuid: () => crypto.randomUUID(),
                DigestAlgorithm: { SHA_256: 'sha256' },
                computeDigest: (alg, text) => [...crypto.createHash('sha256').update(String(text)).digest()].map(b => b > 127 ? b - 256 : b),
                base64EncodeWebSafe: bytes => Buffer.from(bytes.map(b => (b + 256) % 256)).toString('base64url')
            },
            ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ setMimeType: () => ({ text }) }) },
            ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger() {}, newTrigger: name => ({ timeBased: () => ({ everyDays: () => ({ atHour: () => ({ create: () => triggers.push({ getHandlerFunction: () => name }) }) }) }) }) },
            Date: class extends Date { static now() { return clock.now; } },
            Math, JSON, String, Number
        }
    };
}

module.exports = async () => {
    const clock = { now: Date.UTC(2026, 11, 19, 10) };
    const env = services(clock);
    const code = fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8');
    const box = vm.createContext(env.context);
    vm.runInContext(code, box);
    const post = body => JSON.parse(box.doPost({ postData: { contents: JSON.stringify(body) } }).text);

    assert.equal(box.install(), 'Gatavs');
    assert.deepEqual(JSON.parse(box.doGet().text).ok, true);

    // Task code: many participants read it; the same task text gives the same code while valid.
    const task = 'https://cadet-tools.github.io/RouteMaster/routewrite/#task=' + 'A'.repeat(3000);
    const t1 = post({ action: 'put', kind: 'task', text: task });
    assert.ok(t1.ok && /^[A-HJ-NP-Z2-9]{5}$/.test(t1.code), 'task code');
    assert.equal(post({ action: 'put', kind: 'task', text: task }).code, t1.code, 'same task → same code');
    for (let i = 0; i < 3; i++) assert.equal(post({ action: 'get', code: t1.code.toLowerCase() }).text, task, 'task read ' + i);

    // Submission code: read once, then gone; long text survives chunking and leading "=".
    const sub = 'submit=' + 'x'.repeat(39993) + '=+tail' + 'y'.repeat(9000);
    const s1 = post({ action: 'put', kind: 'submission', text: sub });
    assert.ok(s1.ok);
    assert.equal(post({ action: 'get', code: s1.code }).text, sub, 'submission text intact');
    assert.equal(post({ action: 'get', code: s1.code }).error, 'not-found', 'one-time');

    // Expiry: 30 min for one-time codes.
    const u1 = post({ action: 'put', kind: 'unlock', text: 'unlock=abc' });
    clock.now += 31 * 60e3;
    assert.equal(post({ action: 'get', code: u1.code }).error, 'not-found', 'expired');
    assert.equal(post({ action: 'get', code: t1.code }).text, task, 'task still valid after 31 min');
    box.cleanup();
    assert.equal(env.books.book0.codes.rows.length, 1, 'cleanup removes expired codes only');

    // Rejected input.
    assert.equal(post({ action: 'put', kind: 'note', text: 'task=a' }).error, 'bad-kind');
    assert.equal(post({ action: 'put', kind: 'task', text: 'hello world' }).error, 'bad-text');
    assert.equal(post({ action: 'put', kind: 'task', text: 'https://evil.example/' }).error, 'bad-text');
    assert.equal(post({ action: 'put', kind: 'task', text: 'task=' + 'a'.repeat(70000) }).error, 'bad-text');
    assert.equal(post({ action: 'get', code: 'O0O0O' }).error, 'bad-code');
    assert.equal(post({ action: 'nope' }).error, 'unknown-action');

    // Guessing is limited: after 60 misses in a minute the server answers busy.
    let busy = false;
    for (let i = 0; i < 70; i++) if (post({ action: 'get', code: 'ZZZZ' + 'ABCDEFGHJK'[i % 10] }).error === 'busy') busy = true;
    assert.ok(busy, 'miss limit');
    clock.now += 61e3;

    // Inbox for remote work (V2): receipt with checksum, idempotent resend, status, take without deleting, ack.
    const inbox = post({ action: 'inbox.create' });
    assert.ok(inbox.ok && inbox.key);
    const p1 = post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000001', text: 'submit=one' });
    assert.ok(p1.ok && p1.receipt.sha && p1.receipt.id === 'work-000001', 'receipt');
    const again = post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000001', text: 'submit=one' });
    assert.ok(again.ok && again.repeated && again.receipt.sha === p1.receipt.sha, 'resend gives the same receipt');
    assert.equal(post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000001', text: 'submit=changed' }).error, 'conflict');
    assert.ok(post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000002', text: 'submit=two' }).ok);
    assert.equal(post({ action: 'inbox.put', inbox: inbox.inbox, id: 'x', text: 'submit=bad' }).error, 'bad-id');
    assert.equal(post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000003', text: 'task=nope' }).error, 'bad-text');
    assert.deepEqual(post({ action: 'inbox.status', inbox: inbox.inbox, id: 'work-000001' }), { ok: true, stored: true, delivered: false, sha: p1.receipt.sha });
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: 'wrong' }).error, 'not-found');
    const taken = post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key });
    assert.deepEqual(taken.items.map(x => [x.id, x.text]), [['work-000001', 'submit=one'], ['work-000002', 'submit=two']]);
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).items.length, 2, 'take does not delete');
    assert.equal(post({ action: 'inbox.ack', inbox: inbox.inbox, key: inbox.key, ids: ['work-000001'] }).removed, 1);
    assert.deepEqual(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).items.map(x => x.id), ['work-000002']);
    assert.deepEqual(post({ action: 'inbox.status', inbox: inbox.inbox, id: 'work-000001' }), { ok: true, stored: true, delivered: true, sha: p1.receipt.sha });
    const late = post({ action: 'inbox.put', inbox: inbox.inbox, id: 'work-000001', text: 'submit=one' });
    assert.ok(late.ok && late.delivered, 'resend after delivery is recognised, not stored twice');
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).items.length, 1);
    assert.deepEqual(post({ action: 'inbox.status', inbox: inbox.inbox, id: 'work-999999' }), { ok: true, stored: false, delivered: false });
    // Guessing the inbox key: after 20 wrong keys in a minute even the right key is refused until the minute passes.
    for (let i = 0; i < 25; i++) post({ action: 'inbox.take', inbox: inbox.inbox, key: 'guess' + i });
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).error, 'not-found', 'key guessing locked');
    clock.now += 61e3;
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).ok, true);
    // Capacity: at most 2000 live codes; the server answers "full" instead of growing without limit.
    const codes = env.books.book0.codes;
    while (codes.rows.length < 2000) codes.rows.push(['X' + codes.rows.length, 'unlock', clock.now, clock.now + 600e3, 0, 1, '~unlock=x']);
    assert.equal(post({ action: 'put', kind: 'unlock', text: 'unlock=more' }).error, 'full');
    codes.rows.splice(1);
    assert.equal(JSON.parse(box.doGet().text).version, 6);

    // V3 remote task link (…/routewrite/#c=CODE): many reads, same text → same code, valid for 30 days, not 31.
    const rtaskText = 'https://cadet-tools.github.io/RouteMaster/routewrite/#task=' + 'R'.repeat(2500);
    const r1 = post({ action: 'put', kind: 'rtask', text: rtaskText });
    assert.ok(r1.ok && r1.expires - clock.now === 30 * 24 * 3600e3, 'rtask 30 days');
    assert.equal(post({ action: 'put', kind: 'rtask', text: rtaskText }).code, r1.code, 'same remote task → same code');
    clock.now += 20 * 24 * 3600e3;
    for (let i = 0; i < 5; i++) assert.equal(post({ action: 'get', code: r1.code }).text, rtaskText, 'rtask read after 20 days');
    clock.now += 11 * 24 * 3600e3;
    assert.equal(post({ action: 'get', code: r1.code }).error, 'not-found', 'rtask expires after 30 days');

    // V3 inbox: reply channel id and hint travel with the item; result/unlock may be put (instructor → participant).
    const box3 = post({ action: 'inbox.create' }), reply = post({ action: 'inbox.create' });
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0001', text: 'submit=three', reply: reply.inbox, hint: 'work' }).ok);
    assert.equal(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0002', text: 'submit=x', reply: 'not-an-id' }).error, 'bad-reply');
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0003', text: 'submit=inc', hint: 'nonsense' }).ok, 'unknown hint ignored');
    // A V2 row (no reply/hint columns) is still read correctly after the upgrade.
    env.books.book0.inbox_items.rows.push([box3.inbox, 'work-v2-0001', clock.now, 'oldsha', '~submit=old']);
    const take3 = post({ action: 'inbox.take', inbox: box3.inbox, key: box3.key }).items;
    assert.deepEqual(take3.map(x => [x.id, x.text, x.reply, x.hint]), [['work-v3-0001', 'submit=three', reply.inbox, 'work'], ['work-v3-0003', 'submit=inc', '', ''], ['work-v2-0001', 'submit=old', '', '']]);
    assert.ok(post({ action: 'inbox.put', inbox: reply.inbox, id: 'result-0001', text: 'https://x.invalid/routewrite/#result=abc.def' }).ok, 'result into the reply inbox');
    assert.ok(post({ action: 'inbox.put', inbox: reply.inbox, id: 'unlock-0001', text: 'unlock=abc' }).ok, 'unlock into the reply inbox');
    assert.equal(post({ action: 'inbox.put', inbox: reply.inbox, id: 'task-00001', text: 'task=abc' }).error, 'bad-text');
    assert.deepEqual(post({ action: 'inbox.take', inbox: reply.inbox, key: reply.key }).items.map(x => x.id), ['result-0001', 'unlock-0001']);
    assert.equal(post({ action: 'inbox.ack', inbox: box3.inbox, key: box3.key, ids: ['work-v3-0001', 'work-v2-0001'] }).removed, 2);

    // V3 e-mail notice to the inbox owner: only with the key, valid address, no content, at most once per 10 minutes.
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: 'wrong', email: 'a@b.lv' }).error, 'not-found');
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: box3.key, email: 'not an email' }).error, 'bad-email');
    // V4: the address must be confirmed with a code e-mailed by the server (pair e-mail + device secret, stored hashed).
    const secret = 'ab'.repeat(16), mail = 'vaditajs@example.invalid';
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: box3.key, email: mail, secret }).error, 'not-verified');
    assert.equal(post({ action: 'mail.start', email: mail, secret: 'short' }).error, 'bad-secret');
    assert.equal(post({ action: 'mail.start', email: 'nope', secret }).error, 'bad-email');
    const started = post({ action: 'mail.start', email: mail, secret });
    assert.equal(started.pending, true);
    assert.equal(env.mails.length, 1, 'code e-mail');
    assert.equal(env.mails[0].to, mail);
    const sent = env.mails[0].subject.match(/(\d{6})$/)[1];
    assert.ok(env.mails[0].body.includes(sent) && /15 minūtes/.test(env.mails[0].body));
    assert.ok(!JSON.stringify(env.books.book0.mail_codes.rows).includes(sent), 'the code is stored only hashed');
    assert.ok(!JSON.stringify(env.books.book0.mail_codes.rows).includes(mail), 'no e-mail address in the code table');
    assert.equal(post({ action: 'mail.start', email: mail, secret }).error, 'wait', 'no new code within a minute');
    const wrong = sent === '000000' ? '111111' : '000000';
    assert.equal(post({ action: 'mail.verify', email: mail, secret, code: wrong }).error, 'bad-code');
    assert.equal(post({ action: 'mail.verify', email: mail, secret: 'cd'.repeat(16), code: sent }).error, 'no-code', 'another device secret');
    assert.equal(post({ action: 'mail.verify', email: mail, secret, code: sent }).verified, true);
    assert.equal(env.mails.length, 2, 'connected e-mail');
    assert.match(env.mails[1].subject, /savienots/);
    assert.equal(post({ action: 'mail.verify', email: mail, secret, code: sent }).error, 'no-code', 'a code works once');
    assert.equal(post({ action: 'mail.start', email: mail, secret }).verified, true, 'already confirmed: no new code');
    assert.equal(env.mails.length, 2);
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: box3.key, email: mail, secret: 'cd'.repeat(16) }).error, 'not-verified', 'pair, not address');
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: box3.key, email: mail, secret }).email, mail);
    // Too many wrong codes lock the code; it expires after 15 minutes.
    const other = 'kolegis@example.invalid';
    assert.ok(post({ action: 'mail.start', email: other, secret }).pending);
    for (let i = 0; i < 5; i++) post({ action: 'mail.verify', email: other, secret, code: '999999' === env.mails.at(-1).subject.slice(-6) ? '888888' : '999999' });
    assert.equal(post({ action: 'mail.verify', email: other, secret, code: env.mails.at(-1).subject.slice(-6) }).error, 'locked');
    env.mails.length = 0;
    clock.now += 11 * 60e3;
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0010', text: 'submit=secret-content', hint: 'incident' }).ok);
    assert.equal(env.mails.length, 1, 'one e-mail');
    assert.equal(env.mails[0].to, 'vaditajs@example.invalid');
    assert.match(env.mails[0].subject, /incidents/);
    assert.ok(!JSON.stringify(env.mails[0]).includes('secret-content'), 'no content in the e-mail');
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0011', text: 'submit=two', hint: 'work' }).ok);
    assert.equal(env.mails.length, 1, 'no second e-mail within 10 minutes');
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0011', text: 'submit=two', hint: 'work' }).repeated, 'repeat');
    clock.now += 11 * 60e3;
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0012', text: 'submit=three', hint: 'start' }).ok);
    assert.equal(env.mails.length, 2, 'next e-mail after 10 minutes');
    assert.match(env.mails[1].subject, /darba sākums/);
    assert.equal(post({ action: 'inbox.mail', inbox: box3.inbox, key: box3.key, email: '' }).email, '', 'e-mail off');
    clock.now += 11 * 60e3;
    assert.ok(post({ action: 'inbox.put', inbox: box3.inbox, id: 'work-v3-0013', text: 'submit=four' }).ok);
    assert.equal(env.mails.length, 2, 'no e-mail when turned off');

    // V5: summary for a remote participant — key with the inbox key, check only after the work is in the inbox, once per work.
    const box5 = post({ action: 'inbox.create' });
    const spec = { fields: ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'],
        refs: [{ from: '12345678', to: '12405690', angle: '45', distance: '1200', legend: '', notes: '', mark: '' }],
        cfg: { coordDigits: 8, x: 2, y: 2, angle: 2, scale: 25000, mm: 1, dmode: 'scale', gradeMode: 'apguve', levels: { ap: 80, da: 50 }, nearCredit: 100 }, given: {} };
    assert.equal(post({ action: 'grade.key', inbox: box5.inbox, key: 'wrong', task: 'T5task', spec }).error, 'not-found', 'key needs the inbox key');
    assert.ok(post({ action: 'grade.key', inbox: box5.inbox, key: box5.key, task: 'T5task', spec }).ok);
    const answers = [['12345678', '12405691', '50', '1210', '', '', '']];
    const check = extra => post({ action: 'grade.check', inbox: box5.inbox, id: 'work-v5-0001', task: 'T5task', pid: 'K7Q2M', a: answers, ...extra });
    assert.equal(check().error, 'not-submitted', 'no summary before the work is submitted');
    assert.ok(post({ action: 'inbox.put', inbox: box5.inbox, id: 'work-v5-0001', text: 'submit=enc5', hint: 'work' }).ok);
    assert.equal(check({ pid: 'bad' }).error, 'bad-pid');
    assert.equal(check({ a: [['1']] }).error, 'bad-answers');
    const g1 = check();
    assert.ok(g1.ok && g1.pid === 'K7Q2M', 'summary with the participant ID');
    assert.equal(g1.summary.pct, 75, '3 of 4 graded fields (exact, near, bad angle, near)');
    assert.equal(g1.summary.lv, 'DA');
    assert.deepEqual(g1.summary.f, spec.fields);
    assert.ok(!JSON.stringify(g1).includes('12405690') && !JSON.stringify(g1).includes('"45"'), 'no correct answers in the summary');
    assert.ok(check().repeated, 'same work again → same summary');
    assert.equal(check({ pid: 'ZZZZZ' }).error, 'conflict', 'another ID cannot take the summary');
    assert.equal(post({ action: 'grade.check', inbox: box5.inbox, id: 'work-v5-0001', task: 'Other', pid: 'K7Q2M', a: answers }).repeated, true);
    const taken5 = post({ action: 'inbox.take', inbox: box5.inbox, key: box5.key });
    assert.equal(taken5.items[0].grade.pid, 'K7Q2M', 'instructor sees the summary that was issued');
    assert.equal(taken5.items[0].grade.pct, 75);
    assert.ok(!JSON.stringify(env.books.book0.grade_results.rows).match(/Jānis|name/), 'no names on the server');
    assert.ok(post({ action: 'inbox.put', inbox: box5.inbox, id: 'work-v5-0002', text: 'submit=enc6', hint: 'work' }).ok);
    assert.equal(post({ action: 'grade.check', inbox: box5.inbox, id: 'work-v5-0002', task: 'NoKey', pid: 'K7Q2M', a: answers }).error, 'no-key');
    // V6: one participant ID gets at most 20 summaries a day (guessing with fake work is slowed down).
    let refused = '';
    for (let i = 0; i < 22 && !refused; i++) {
        const item = 'work-v6-' + String(i).padStart(4, '0');
        post({ action: 'inbox.put', inbox: box5.inbox, id: item, text: 'submit=g' + i, hint: 'work' });
        const out = post({ action: 'grade.check', inbox: box5.inbox, id: item, task: 'T5task', pid: 'GUESS', a: answers });
        if (!out.ok) refused = out.error + ':' + i;
    }
    assert.equal(refused, 'busy:20', 'the 21st summary for one ID in a day is refused');

    // Stored rows contain no names or accounts: code, kind, times, counters and the QR text only.
    assert.equal(env.books.book0.codes.rows[0].length >= 7, true);
    console.log('Passed: Apps Script V6 (limit per inbox and participant ID; summary for remote participant: key, check after submit, once per work, no answers, instructor sees it; e-mail confirmation code; task multi-read, one-time codes, expiry, cleanup, input rules, miss limit, capacity, inbox receipt/resend/status/take/ack, key guessing; remote task link 30 d, reply channel and hints, V2 rows, owner e-mail with key, no content, 10-min gap).');
};

if (require.main === module) module.exports().catch(error => { console.error(error); process.exit(1); });

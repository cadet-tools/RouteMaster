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
                DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
                computeDigest: (alg, text) => [...crypto.createHash('sha256').update(String(text)).digest()].map(b => b > 127 ? b - 256 : b),
                computeHmacSha256Signature: (text, key) => [...crypto.createHmac('sha256', key).update(String(text)).digest()].map(b => b > 127 ? b - 256 : b),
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
    require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'student-scope.cjs')], {stdio:'inherit'});
    require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'v5124-security.cjs')], {stdio:'inherit'});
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
    assert.equal(JSON.parse(box.doGet().text).version, 13);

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

    {
    // V7 security (synthetic data): sessions, one authoritative grading per submission, no separate grading API.
    const box7 = post({ action: 'inbox.create' }), other7 = post({ action: 'inbox.create' });
    const spec = { fields: ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'],
        refs: [{ from: '12345678', to: '12405690', angle: '45', distance: '1200', legend: '', notes: '', mark: '' }],
        cfg: { coordDigits: 8, x: 2, y: 2, angle: 2, scale: 25000, mm: 1, dmode: 'scale', gradeMode: 'apguve', levels: { ap: 80, da: 50 }, nearCredit: 100 }, given: {},
        meta: { access: 'shared', seats: 3, limit: 20, feedback: 'end' } };
    const answers = [['12345678', '12405691', '50', '1210', '', '', '']];
    assert.equal(post({ action: 'grade.key', inbox: box7.inbox, key: 'wrong', task: 'T7', spec }).error, 'not-found', 'grading data only with the inbox key');
    assert.ok(post({ action: 'grade.key', inbox: box7.inbox, key: box7.key, task: 'T7', spec }).ok);
    const open = (att, pid = 'K7Q2M', extra = {}) => post({ action: 'session.open', inbox: box7.inbox, task: 'T7', attempt: att, pid, ...extra });
    // Structurally valid v2 test envelope, deliberately not authenticated by Master.
    const packet = id => 'submit=' + Buffer.concat([Buffer.from([2, 0, 4]), Buffer.alloc(64, 1), Buffer.alloc(12, 2), crypto.createHash('sha256').update(id).digest()]).toString('base64url');
    const submit = (token, id, a = answers, text = packet(id)) => post({ action: 'work.submit', inbox: box7.inbox, token, id, text, a });
    // 19: the old separate grading call no longer grades (and is recorded).
    assert.equal(post({ action: 'grade.check', inbox: box7.inbox, id: 'x'.repeat(10), task: 'T7', pid: 'K7Q2M', a: answers }).error, 'gone');
    // 3 / 5: no grading without a session; a made-up session is refused.
    assert.equal(submit('f'.repeat(64), 'work-v7-0000').error, 'bad-session');
    assert.equal(submit('nonsense', 'work-v7-0000').error, 'bad-session');
    const s1 = open('attempt-0001');
    assert.ok(s1.ok && /^[a-f0-9]{64}$/.test(s1.token) && s1.deadline === s1.startedAt + 20 * 60e3, 'server session with server time and limit');
    assert.ok(!JSON.stringify(env.books.book0.sessions.rows).includes(s1.token), 'only a hash of the session key is stored');
    assert.equal(open('attempt-0001').error, 'exists', 'one session per attempt');
    // 2: an invalid encrypted submission / wrong shape is refused without a result.
    assert.equal(submit(s1.token, 'work-v7-0001', answers, 'garbage').error, 'bad-text');
    assert.equal(submit(s1.token, 'work-v7-0001', [['1']]).error, 'bad-answers');
    // The real submission: work stored in the inbox, graded once, totals now, details only after release.
    const r1 = submit(s1.token, 'work-v7-0001');
    assert.ok(r1.ok && r1.receipt.sha && r1.pid === 'K7Q2M');
    assert.ok(r1.pending && !r1.summary && !r1.detail, 'shared link must not disclose even totals');
    assert.equal(r1.detail, undefined, 'detailed feedback waits for the end of the group');
    assert.ok(!JSON.stringify(r1).includes('12405690') && !JSON.stringify(r1).includes('"45"'), 'no correct answers');
    // 7: the same request again (network retry) returns the same result.
    const r1b = submit(s1.token, 'work-v7-0001');
    assert.ok(r1b.ok && r1b.repeated && r1b.pending && !r1b.summary);
    // 6 / 9 / 12: changed answers or a second work in the same session are refused — no second grading.
    assert.equal(submit(s1.token, 'work-v7-0001', [['12345678', '12405690', '45', '1200', '', '', '']]).error, 'already-submitted');
    assert.equal(submit(s1.token, 'work-v7-0002').error, 'already-submitted');
    // 4: another participant's ID cannot be used — the session carries the ID, not the request.
    assert.equal(open('attempt-dupe').error, 'pid-used');
    const s2 = open('attempt-0002', 'ZZZZZ');
    assert.equal(submit(s2.token, 'work-v7-0001').error, 'conflict', 'another session cannot take over an item');
    assert.equal(submit(s1.token, 'work-v7-0001', answers, packet('changed')).error, 'already-submitted', 'changed ciphertext on retry');
    assert.equal(submit(s2.token, 'work-v7-9999', answers, 'submit=xyz').error, 'bad-text');
    const r2 = post({ action: 'work.submit', inbox: box7.inbox, token: s2.token, id: 'work-v7-0003', text: packet('work-v7-0003'), a: answers, pid: 'K7Q2M' });
    assert.equal(r2.pid, 'ZZZZZ', 'ID comes from the session');
    // 20: new IDs and new browsers cannot get more graded attempts than the seats the instructor set.
    assert.ok(open('attempt-0003', 'AAAAA').ok);
    assert.equal(open('attempt-0004', 'BBBBB').error, 'seats-full');
    // 10: a session belongs to its task; another task without grading data has no session.
    assert.equal(post({ action: 'session.open', inbox: box7.inbox, task: 'OTHER', attempt: 'attempt-0009', pid: 'K7Q2M' }).error, 'no-key');
    assert.equal(post({ action: 'session.open', inbox: other7.inbox, task: 'T7', attempt: 'attempt-0009', pid: 'K7Q2M' }).error, 'no-key');
    // 11: after the work time (server clock) the work is kept, but there is no summary.
    const s3 = (() => { assert.ok(post({ action: 'session.revoke', inbox: box7.inbox, key: box7.key, task: 'T7', attempt: 'attempt-0003' }).ok); return open('attempt-0005', 'CCCCC'); })();
    assert.ok(s3.ok, 'a revoked session frees its seat');
    clock.now += 25 * 60e3;
    const late = submit(s3.token, 'work-v7-0005');
    assert.ok(late.ok && late.late && !late.summary, 'late work stored, no summary');
    // 17: the instructor allows a correction → exactly one new submission.
    assert.ok(post({ action: 'session.allow', inbox: box7.inbox, key: box7.key, task: 'T7', attempt: 'attempt-0001' }).ok);
    const fixed = submit(s1.token, 'work-v7-0011', [['12345678', '12405690', '45', '1200', '', '', '']]);
    assert.ok(fixed.ok && fixed.pending && !fixed.summary, 'corrected work graded after permission');
    assert.equal(submit(s1.token, 'work-v7-0012').error, 'already-submitted', 'only one correction');
    assert.equal(post({action:'session.allow',inbox:box7.inbox,key:box7.key,task:'T7',attempt:'attempt-0001'}).error,'state');
    // Revoked session cannot submit.
    assert.equal(submit(post({ action: 'session.open', inbox: box7.inbox, task: 'T7', attempt: 'attempt-0003', pid: 'AAAAA' }).token || 'x', 'work-v7-0013').error, 'bad-session');
    // Details after release; the participant asks with the session key.
    assert.equal(post({ action: 'work.result', token: s1.token }).detail, undefined);
    assert.ok(post({ action: 'grade.release', inbox: box7.inbox, key: box7.key, task: 'T7' }).ok);
    assert.ok(post({ action: 'work.result', token: s1.token }).pending, 'manual detail release is not group end');
    assert.ok(post({ action: 'group.end', inbox: box7.inbox, key: box7.key, task: 'T7' }).ok);
    const res = post({ action: 'work.result', token: s1.token });
    assert.ok(res.detail && res.detail.f.length === 7 && res.summary.pct === 100, 'detailed summary after release');
    // 13 / 15: the instructor gets works with the answers checksum and the server's incident records (also when Master was closed).
    const taken7 = post({ action: 'inbox.take', inbox: box7.inbox, key: box7.key });
    const graded = taken7.items.find(x => x.id === 'work-v7-0011').grade;
    assert.equal(graded.ah, crypto.createHash('sha256').update(JSON.stringify([['12345678', '12405690', '45', '1200', '', '', '']])).digest('hex'), 'answers checksum for Master comparison');
    assert.equal(graded.att, 'attempt-0001');
    const types = taken7.incidents.map(x => x.type).sort();
    for (const t of ['bad-answers', 'change-attempt', 'late', 'old-api', 'seats-full', 'session-repeat']) assert.ok(types.includes(t), 'incident ' + t + ' in ' + types);
    const change = taken7.incidents.find(x => x.type === 'change-attempt');
    assert.ok(change.count >= 2 && change.rejected && change.pid === 'K7Q2M', 'repeated incidents merged with a count');
    assert.ok(post({ action: 'inbox.ack', inbox: box7.inbox, key: box7.key, ids: ['work-v7-0011'], incidents: taken7.incidents.map(x => x.id) }).ok);
    assert.equal(post({ action: 'inbox.take', inbox: box7.inbox, key: box7.key }).incidents.length, 0, 'acknowledged incidents removed');
    assert.equal(post({ action: 'work.result', token: s1.token }).delivered, true, 'participant sees the instructor received it');
    // Individual one-time access codes (instructor option): code required, used once.
    const hx = t => crypto.createHash('sha256').update(t).digest('hex');
    assert.ok(post({ action: 'grade.key', inbox: box7.inbox, key: box7.key, task: 'T7C', spec: { ...spec, meta: { access: 'codes', seats: 2, limit: 0, codes: [hx('code|ABCDEFGH'), hx('code|HJKLMNPQ')] } } }).ok);
    // V9 regression: explicit mode, exact number of unique hashes and a versioned acknowledgement.
    const register = (task, meta) => post({ action: 'grade.key', inbox: box7.inbox, key: box7.key, task, spec: { ...spec, meta } });
    const h1 = hx('code|ABCDEFGH'), h2 = hx('code|HJKLMNPQ');
    assert.equal(register('V9BAD', {seats:2, codes:[]}).error, 'bad-access');
    assert.equal(register('V9BAD', {access:'codes',seats:2,codes:[]}).error, 'bad-access');
    assert.equal(register('V9BAD', {access:'codes',seats:2,codes:[h1,h1]}).error, 'bad-access');
    assert.equal(register('V9BAD', {access:'codes',seats:2,codes:[h1,'bad']}).error, 'bad-access');
    assert.equal(register('V9BAD', {access:'shared',seats:2,codes:[h1,h2]}).error, 'bad-access');
    const confirmed = register('V9OK', {access:'codes',seats:2,codes:[h1,h2]});
    assert.deepEqual([confirmed.ok,confirmed.version,confirmed.access,confirmed.codeCount,confirmed.seats],[true,13,'codes',2,2]);
    assert.equal(register('V9OK', {access:'shared',seats:2,codes:[]}).error,'access-locked');
    assert.equal(register('V9OK', {access:'codes',seats:1,codes:[h1]}).error,'access-locked');
    const openV9 = (task, extra={}) => post({action:'session.open',inbox:box7.inbox,task,attempt:'v9-attempt-01',pid:'V9ABC',...extra});
    assert.equal(openV9('V9BAD',{code:'ABCDEFGH'}).error,'no-key');
    assert.ok(register('V9SHARED',{access:'shared',seats:2}).ok);
    assert.equal(openV9('V9SHARED',{code:'ABCDEFGH'}).error,'access-mode','personal link must never acquire shared session');
    // Simulate an existing V8 grade key with implicit mode. V9 refuses all new starts.
    assert.ok(register('V9OLD',{access:'shared',seats:2}).ok);
    const legacy = env.books.book0.grade_keys.rows.find(r => r[1] === 'V9OLD');
    const oldSpec = JSON.parse(legacy.slice(3).map(c=>String(c).slice(1)).join(''));
    delete oldSpec.meta.access;
    legacy.splice(3,legacy.length-3,'~'+JSON.stringify(oldSpec));
    assert.equal(openV9('V9OLD',{code:'ABCDEFGH'}).error,'access-not-ready');
    assert.equal(openV9('V9OLD').error,'access-not-ready');
    assert.equal(register('V9OLD',{access:'codes',seats:2,codes:[h1,h2]}).error,'access-locked');
    assert.equal(env.books.book0.sessions.rows.filter(r=>r[2]==='V9BAD'||r[2]==='V9OLD').length,0);
    const oc = (att, code) => post({ action: 'session.open', inbox: box7.inbox, task: 'T7C', attempt: att, pid: 'K7Q2M', ...(code ? { code } : {}) });
    assert.equal(oc('attempt-c001').error, 'code-required');
    assert.equal(oc('attempt-c001', 'ZZZZZZZZ').error, 'bad-code');
    const c1 = oc('attempt-c001', 'abcdefgh'); assert.ok(c1.ok); assert.equal(c1.access,'codes'); assert.equal(c1.version,13);
    assert.equal(env.books.book0.sessions.rows.find(r=>r[3]==='attempt-c001')[5],h1,'F column holds personal code hash');
    assert.ok(post({action:'inbox.put',inbox:box7.inbox,id:'legacy-0001',text:packet('legacy-0001'),hint:'work'}).ok);
    assert.equal(submit(c1.token,'legacy-0001',answers,packet('legacy-0001')).error,'conflict','legacy pre-seeded item cannot receive a grade');
    const cr = submit(c1.token, 'work-c-0001'); assert.equal(cr.summary.pct, 75, 'individual summary immediately');
    const c2 = oc('attempt-c003', 'HJKLMNPQ'); assert.ok(c2.ok);
    assert.equal(submit(c2.token, 'work-v7-0011').error, 'conflict', 'acknowledged id cannot be reused');
    assert.equal(submit(c2.token, 'work-c-0001').error, 'conflict', 'cross-task/id collision');
    assert.equal(post({action:'work.result',token:c1.token}).summary.pct,75);
    assert.ok(post({ action:'session.revoke', inbox:box7.inbox,key:box7.key,task:'T7C',attempt:'attempt-c001' }).ok);
    assert.equal(post({action:'work.result',token:c1.token}).error,'revoked');
    assert.equal(oc('attempt-c002', 'ABCDEFGH').error, 'code-used');
    // 12 (repeat of the earlier finding): five guesses of an unknown angle are no longer possible — one grading per session,
    // the extra seats run out, and the per-field detail is not given before release.
    assert.ok(post({ action: 'grade.key', inbox: box7.inbox, key: box7.key, task: 'TG', spec: { ...spec, meta: { access: 'shared', seats: 1, limit: 0, feedback: 'end' } } }).ok);
    const g1 = post({ action: 'session.open', inbox: box7.inbox, task: 'TG', attempt: 'attempt-g001', pid: 'GUESS' });
    const first = post({ action: 'work.submit', inbox: box7.inbox, token: g1.token, id: 'work-g-0001', text: packet('g1'), a: [['12345678', '12405690', '90', '1200', '', '', '']] });
    assert.ok(first.ok && first.pending && !first.summary && !first.detail);
    let refusedAll = true;
    for (const [i, angle] of ['180', '45', '270', '10'].entries()) {
        const again = post({ action: 'work.submit', inbox: box7.inbox, token: g1.token, id: 'work-g-001' + (i + 2), text: packet('g' + i), a: [['12345678', '12405690', angle, '1200', '', '', '']] });
        const fresh = post({ action: 'session.open', inbox: box7.inbox, task: 'TG', attempt: 'attempt-g00' + (i + 2), pid: 'GUESS' });
        if (again.ok || fresh.ok) refusedAll = false;
    }
    assert.ok(refusedAll, 'no further gradings for guessing');
    const deadline = clock.now + 60000;
    assert.ok(post({action:'grade.key',inbox:box7.inbox,key:box7.key,task:'TIMED',spec:{...spec,meta:{access:'shared',seats:3,dl:deadline,feedback:'now'}}}).ok);
    const timed = post({action:'session.open',inbox:box7.inbox,task:'TIMED',attempt:'timed-0001',pid:'TIMED'});
    const waiting = submit(timed.token,'work-timed-01');
    assert.ok(waiting.pending && waiting.availableAt === deadline + 180001 && !waiting.summary && !waiting.detail);
    clock.now = deadline + 180000;
    assert.ok(post({action:'work.result',token:timed.token}).pending);
    clock.now++;
    assert.equal(post({action:'work.result',token:timed.token}).summary.pct,75);
    assert.equal(post({action:'session.open',inbox:box7.inbox,task:'TIMED',attempt:'timed-0002',pid:'TIMEX'}).error,'deadline');
    assert.equal(post({action:'work.result',token:s1.token}).summary.pct,100,'original result unchanged');
    // Simulate inconsistent legacy result ownership: fail closed.
    const old = env.books.book0.results.rows.find(r => r[1] === 'work-v7-0011');
    old[8] = 'f'.repeat(64);
    assert.equal(post({action:'work.result',token:s1.token}).error,'conflict');
    old[8] = env.books.book0.sessions.rows.find(r => r[3] === 'attempt-0001')[0];
    assert.ok(!JSON.stringify(env.books.book0.results.rows).match(/Jānis|name/), 'no names on the server');
    // ---- V10: «when everybody submitted, or after the link deadline» (feedback 'all') ----
    {
    const st = task => post({ action: 'grade.status', inbox: box7.inbox, key: box7.key, task });
    assert.equal(post({ action: 'grade.status', inbox: box7.inbox, key: 'wrong', task: 'A1' }).error, 'not-found', 'status only with the inbox key');
    // Shared link, 3 seats.
    assert.ok(register('A1', { access: 'shared', seats: 3, feedback: 'all' }).ok);
    const op = (att, pid) => post({ action: 'session.open', inbox: box7.inbox, task: 'A1', attempt: att, pid });
    const a1 = op('all-att-001', 'ALLAA'), a2 = op('all-att-002', 'ALLBB'), a3 = op('all-att-003', 'ALLCC');
    assert.ok(a1.ok && a2.ok && a3.ok);
    let s0 = st('A1');
    assert.deepEqual([s0.version, s0.feedback, s0.seats, s0.submitted, s0.remaining, s0.released], [13, 'all', 3, 0, 3, false]);
    const w1 = submit(a1.token, 'all-work-001');
    assert.ok(w1.ok && w1.pending && !w1.summary && !w1.detail, 'not released before everybody submitted');
    // Duplicates, retries and refused requests do not raise the count.
    assert.ok(submit(a1.token, 'all-work-001').repeated);
    assert.equal(submit(a1.token, 'all-work-099').error, 'already-submitted');
    assert.equal(submit(a2.token, 'all-work-001').error, 'conflict');
    assert.equal(submit(a2.token, 'all-bad-0001', answers, 'garbage').error, 'bad-text');
    assert.equal(submit(a2.token, 'all-bad-0002', [['1']]).error, 'bad-answers');
    assert.equal(st('A1').submitted, 1, 'duplicates and invalid requests not counted');
    // An unfinished work (session started, nothing submitted) does not count; a revoked session does not count.
    submit(a2.token, 'all-work-002');
    assert.equal(st('A1').submitted, 2);
    assert.ok(post({ action: 'session.revoke', inbox: box7.inbox, key: box7.key, task: 'A1', attempt: 'all-att-002' }).ok);
    assert.deepEqual([st('A1').submitted, st('A1').released], [1, false], 'revoked session removed from the count');
    const a4 = op('all-att-004', 'ALLDD');
    assert.ok(a4.ok, 'a revoked seat can be used again');
    submit(a3.token, 'all-work-003');
    assert.deepEqual([st('A1').submitted, st('A1').remaining, st('A1').released], [2, 1, false], '2 of 3');
    assert.ok(post({ action: 'work.result', token: a1.token }).pending, 'still waiting');
    // A correction permission does not count twice.
    assert.ok(post({ action: 'session.allow', inbox: box7.inbox, key: box7.key, task: 'A1', attempt: 'all-att-001' }).ok);
    assert.equal(st('A1').submitted, 2);
    // The last valid submission releases automatically — the instructor's device is not needed.
    const last = submit(a4.token, 'all-work-004');
    assert.ok(last.ok && last.summary && last.detail, 'last participant gets the full summary');
    s0 = st('A1');
    assert.deepEqual([s0.submitted, s0.remaining, s0.released, s0.reason], [3, 0, true, 'all-submitted']);
    assert.ok(s0.releasedAt > 0);
    const r3 = post({ action: 'work.result', token: a3.token });
    assert.ok(r3.summary && r3.detail && r3.detail.f.length === 7, 'everybody gets the detailed summary');
    // The correction after release: the detail matches the newest accepted work.
    const fixedAll = submit(a1.token, 'all-work-011', [['12345678', '12405690', '45', '1200', '', '', '']]);
    assert.ok(fixedAll.ok && fixedAll.summary.pct === 100 && fixedAll.detail, 'corrected work graded and detailed');
    const again = post({ action: 'work.result', token: a1.token });
    assert.equal(again.summary.pct, 100); assert.equal(again.receipt.id, 'all-work-011', 'result follows the newest accepted work');
    // Participants stay isolated: each token returns only its own work.
    assert.equal(post({ action: 'work.result', token: a3.token }).receipt.id, 'all-work-003');
    // Once released it is never taken back, even if a session is revoked later.
    assert.ok(post({ action: 'session.revoke', inbox: box7.inbox, key: box7.key, task: 'A1', attempt: 'all-att-003' }).ok);
    assert.equal(st('A1').released, true, 'release not withdrawn');
    // The publication's seats cannot be changed to release early (policy is immutable).
    assert.ok(register('A2', { access: 'shared', seats: 3, feedback: 'all' }).ok);
    assert.equal(register('A2', { access: 'shared', seats: 1, feedback: 'all' }).error, 'access-locked');
    // Not everybody submitted → after the link deadline (existing rule).
    const dlA = clock.now + 60000;
    assert.ok(register('A3', { access: 'codes', seats: 2, codes: [h1, h2], dl: dlA, feedback: 'all' }).ok);
    const c31 = post({ action: 'session.open', inbox: box7.inbox, task: 'A3', attempt: 'all-c-001', pid: 'ALLEE', code: 'ABCDEFGH' });
    const c3r = submit(c31.token, 'all-work-c01');
    assert.ok(c3r.summary && !c3r.detail, 'individual link: short summary at once, detail waits');
    assert.deepEqual([st('A3').submitted, st('A3').remaining], [1, 1]);
    clock.now = dlA + 1;
    const afterDl = post({ action: 'work.result', token: c31.token });
    assert.ok(afterDl.detail, 'detail after the link deadline');
    assert.equal(st('A3').reason, 'deadline');
    // Late work never counts.
    assert.ok(register('A4', { access: 'shared', seats: 1, limit: 1, feedback: 'all' }).ok);
    const l1 = post({ action: 'session.open', inbox: box7.inbox, task: 'A4', attempt: 'all-l-001', pid: 'ALLFF' });
    clock.now += 5 * 60e3;
    assert.ok(submit(l1.token, 'all-work-l01').late);
    assert.deepEqual([st('A4').submitted, st('A4').released], [0, false], 'late work not counted');
    // Existing V9 modes unchanged: 'end' does not release when everybody submitted.
    assert.ok(register('A5', { access: 'shared', seats: 1, feedback: 'end' }).ok);
    const e1 = post({ action: 'session.open', inbox: box7.inbox, task: 'A5', attempt: 'all-e-001', pid: 'ALLGG' });
    assert.ok(submit(e1.token, 'all-work-e01').pending, "'end' still waits for the group end");
    assert.deepEqual([st('A5').feedback, st('A5').released], ['end', false]);
    // ---- V12: the instructor's approved final grade reaches only that participant, only for that accepted work ----
    const fin = (task, attempt, percent, extra = {}) => post({ action: 'grade.final', inbox: box7.inbox, key: box7.key, task, attempt, percent, ...extra });
    assert.equal(post({ action: 'grade.final', inbox: box7.inbox, key: 'wrong', task: 'A1', attempt: 'all-att-001', percent: 100 }).error, 'not-found', 'only with the inbox key');
    assert.equal(fin('A1', 'all-att-001', 101).error, 'bad-request');
    assert.equal(fin('A1', 'all-att-001', '100').error, 'bad-request');
    assert.equal(fin('A1', 'nobody-0001', 50).error, 'no-result');
    const mine = () => post({ action: 'work.result', token: a1.token });
    assert.equal(mine().final, null, 'waiting for the approval');
    assert.equal(fin('A1', 'all-att-001', 100, { receipt: 'AAAAAAAA' }).error, 'stale', 'another version of the work');
    assert.ok(fin('A1', 'all-att-001', 100, { receipt: mine().receipt.sha.slice(0, 8) }).ok);
    assert.equal(mine().final.pct, 100); const approvedAt = mine().final.at;
    clock.now += 1000; assert.ok(fin('A1', 'all-att-001', 100).ok);
    assert.equal(mine().final.at, approvedAt, 'a repeated approval changes nothing');
    assert.equal(post({ action: 'work.result', token: a4.token }).final, null, 'another participant is not affected');
    assert.ok(fin('A1', 'all-att-001', null).ok); assert.equal(mine().final, null, 'an approval that is no longer valid');
    const other = () => post({ action: 'work.result', token: a4.token }).final;
    assert.ok(fin('A1', 'all-att-004', 75).ok); assert.equal(other().pct, 75);
    assert.ok(post({ action: 'session.allow', inbox: box7.inbox, key: box7.key, task: 'A1', attempt: 'all-att-004' }).ok);
    assert.ok(submit(a4.token, 'all-work-012').ok); assert.equal(other(), null, 'a corrected work waits again');
    // The release time does not change: before the group ends there is neither a summary nor the approval.
    assert.ok(fin('A5', 'all-e-001', 75).ok);
    const hidden = post({ action: 'work.result', token: e1.token });
    assert.ok(hidden.pending && !hidden.summary && hidden.final === undefined);
    // No names on the server; releases keep times and the reason only.
    assert.ok(env.books.book0.releases.rows.some(r => r[1] === 'A1' && r[6] === 'all-submitted'));
    }
    }

    // ---- V13: with the licence key, new work needs a permission; everything that is already issued does not ----
    {
        const key = 'f'.repeat(64), sign = (ends, n = 'ab'.repeat(8), k = key) => ends + '.' + n + '.' + crypto.createHmac('sha256', k).update(ends + '.' + n).digest('hex'), sec = Math.floor(clock.now / 1000), good = sign(sec + 600);
        const task = (text, extra = {}) => post({ action: 'put', kind: 'rtask', text: 'https://x.invalid/#task=' + text, ...extra });
        const before = post({ action: 'inbox.create' }), early = task('agrak'); assert.ok(before.ok && early.ok, 'without the key as V12');
        env.context.PropertiesService.getScriptProperties().setProperty('LICENCE_KEY', key);
        for (const ticket of [undefined, '', 'x', good + 'a', sign(sec - 1), sign(sec + 600, 'ab'.repeat(8), 'e'.repeat(64)), (sec + 700) + good.slice(10)]) { assert.equal(post({ action: 'inbox.create', ticket }).error, 'no-licence'); assert.equal(task('jauns', { ticket }).error, 'no-licence'); }
        assert.ok(post({ action: 'inbox.create', ticket: good }).ok && task('jauns', { ticket: good }).ok);
        assert.equal(task('agrak').code, early.code, 'an issued task keeps its code'); assert.ok(post({ action: 'get', code: early.code }).ok);
        for (const [kind, text] of [['submission', 'submit=abc'], ['result', 'result=abc'], ['unlock', 'unlock=abc'], ['rtask', 'https://x.invalid/#result=abc'], ['permission', 'permission=abc'], ['incident', 'incident=abc']]) assert.ok(post({ action: 'put', kind, text }).ok, kind);
        const put13 = post({ action: 'inbox.put', inbox: before.inbox, id: 'work-v13-1', text: 'submit=abcdef' }); assert.ok(put13.ok, 'a participant never needs it'); assert.equal(post({ action: 'inbox.take', inbox: before.inbox, key: before.key }).items.length, 1);
        assert.ok(post({ action: 'inbox.ack', inbox: before.inbox, key: before.key, ids: ['work-v13-1'] }).ok); env.context.PropertiesService.getScriptProperties().setProperty('LICENCE_KEY', '');
    }

    // Stored rows contain no names or accounts: code, kind, times, counters and the QR text only.
    assert.equal(env.books.book0.codes.rows[0].length >= 7, true);
    console.log('Passed: Apps Script V13 (issuing permission; final grade status per accepted work; all-submitted release: unique valid submissions, duplicates/invalid/late/revoked not counted, correction not double-counted, server decision, never withdrawn, deadline fallback, status for the instructor, corrected work detail, isolation; V9: explicit access, complete code registration, legacy refusal, immutable policy, ownership, collision protection before/after acknowledgement, packet shape, shared summary embargo, server deadline, sessions, one grading per submission, retries, changed answers refused, seats, codes, task binding, late work, correction permission, release, incidents merged and acknowledged, old API closed, guessing scenario refused; e-mail confirmation code; task multi-read, one-time codes, expiry, cleanup, input rules, miss limit, capacity, inbox receipt/resend/status/take/ack, key guessing; remote task link 30 d, reply channel and hints, V2 rows, owner e-mail with key, no content, 10-min gap).');
};

module.exports.services = services;
if (require.main === module) module.exports().catch(error => { console.error(error); process.exit(1); });


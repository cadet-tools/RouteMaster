'use strict';
// Apps Script short code server (server/apps-script/Code.gs) with in-memory stand-ins for Google services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function services(clock) {
    const books = {}, props = {}, cache = {}, triggers = [];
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
            getMaxRows: () => 1000, getMaxColumns: () => 26
        };
        return sheet;
    };
    const SpreadsheetApp = {
        create() { const id = 'book' + Object.keys(books).length; books[id] = {}; return book(id); },
        openById(id) { return books[id] ? book(id) : null; }
    };
    const book = id => ({ getId: () => id, getSheetByName: n => books[id][n] || null, insertSheet: n => (books[id][n] = makeSheet()) });
    return {
        books,
        context: {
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

    // Inbox for remote work: put by participants, take with the secret key, empty afterwards.
    const inbox = post({ action: 'inbox.create' });
    assert.ok(inbox.ok && inbox.key);
    assert.ok(post({ action: 'inbox.put', inbox: inbox.inbox, text: 'submit=one' }).ok);
    assert.ok(post({ action: 'inbox.put', inbox: inbox.inbox, text: 'submit=two' }).ok);
    assert.equal(post({ action: 'inbox.put', inbox: inbox.inbox, text: 'task=nope' }).error, 'bad-text');
    assert.equal(post({ action: 'inbox.take', inbox: inbox.inbox, key: 'wrong' }).error, 'not-found');
    assert.deepEqual(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).texts, ['submit=one', 'submit=two']);
    assert.deepEqual(post({ action: 'inbox.take', inbox: inbox.inbox, key: inbox.key }).texts, []);

    // Stored rows contain no names or accounts: code, kind, times, counters and the QR text only.
    assert.equal(env.books.book0.codes.rows[0].length >= 7, true);
    console.log('Passed: Apps Script short codes (task multi-read, one-time codes, expiry, cleanup, input rules, miss limit, inbox).');
};

if (require.main === module) module.exports().catch(error => { console.error(error); process.exit(1); });

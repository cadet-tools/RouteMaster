// The test server: the real server/apps-script/Code.gs (test-env/build.mjs wraps it, unchanged) on a Durable Object with
// SQLite in place of Google's services. Its data is only here; the public server is never reached. E-mails stay in its own
// mailbox (/pasts).
import { DurableObject } from 'cloudflare:workers';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { createServer } from '../dist-test/code-gs.mjs';
import { maskAddress } from './mailbox.mjs';

const DAY = 864e5, TRIES = 10, WINDOW = 10 * 60e3;

// One sheet: rows in memory in sheet order, every change also written to the table. Values keep their type, as in a
// sheet with text format, which Code.gs always sets.
class Sheet {
    constructor(sql, name) {
        this.sql = sql; this.name = name;
        this.rows = [...sql.exec('SELECT id, cells FROM cells WHERE sheet = ? ORDER BY id', name)].map(r => ({ id: r.id, cells: JSON.parse(r.cells) }));
    }
    appendRow(values) {
        const cells = values.map(v => v ?? '');
        const { id } = this.sql.exec('INSERT INTO cells (sheet, cells) VALUES (?, ?) RETURNING id', this.name, JSON.stringify(cells)).one();
        this.rows.push({ id, cells });
    }
    deleteRow(index) {
        const [row] = this.rows.splice(index - 1, 1);
        if (row) this.sql.exec('DELETE FROM cells WHERE id = ?', row.id);
    }
    getDataRange() { return { getValues: () => this.rows.map(r => r.cells.slice()) }; }
    getRange(row, column) {
        return {
            setNumberFormat() {},
            setValue: value => {
                const target = this.rows[row - 1];
                while (target.cells.length < column) target.cells.push('');
                target.cells[column - 1] = value;
                this.sql.exec('UPDATE cells SET cells = ? WHERE id = ?', JSON.stringify(target.cells), target.id);
            }
        };
    }
    getLastRow() { return this.rows.length; }
    getMaxRows() { return 1000; }
    getMaxColumns() { return 26; }
}

function google(sql) {
    const sheets = {}, cache = new Map();
    const property = key => [...sql.exec('SELECT value FROM props WHERE key = ?', key)][0]?.value ?? null;
    const setProperty = (key, value) => { sql.exec('INSERT INTO props (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, String(value)); };
    const open = name => sheets[name] ||= new Sheet(sql, name);
    const book = {
        getId: () => 'test',
        getSheetByName: name => property('sheet:' + name) ? open(name) : null,
        insertSheet(name) { setProperty('sheet:' + name, '1'); return open(name); }
    };
    return {
        SpreadsheetApp: { create: () => book, openById: () => book },
        PropertiesService: { getScriptProperties: () => ({ getProperty: property, setProperty }) },
        // Requests run one at a time here: Code.gs has no waiting inside, so nothing can come between.
        LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
        CacheService: { getScriptCache: () => ({
            get(key) { const hit = cache.get(key); if (hit && hit.until > Date.now()) return hit.value; cache.delete(key); return null; },
            put(key, value, seconds = 600) {
                if (cache.size > 2000) for (const [k, v] of cache) if (v.until <= Date.now()) cache.delete(k);
                cache.set(key, { value, until: Date.now() + seconds * 1000 });
            }
        }) },
        Utilities: {
            getUuid: () => randomUUID(),
            DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
            // Google returns signed bytes.
            computeDigest: (_, text) => [...createHash('sha256').update(String(text)).digest()].map(b => b > 127 ? b - 256 : b),
            computeHmacSha256Signature: (text, key) => [...createHmac('sha256', key).update(String(text)).digest()].map(b => b > 127 ? b - 256 : b),
            base64EncodeWebSafe: bytes => Buffer.from(bytes.map(b => b & 255)).toString('base64url').replace(/^(.*)$/s, text => text + '='.repeat((4 - text.length % 4) % 4))
        },
        MailApp: {
            getRemainingDailyQuota: () => 100,
            sendEmail({ to, subject, body }) {
                sql.exec('INSERT INTO mails (at, mail) VALUES (?, ?)', Date.now(), JSON.stringify({ to: maskAddress(to), subject, body }));
                sql.exec('DELETE FROM mails WHERE id <= (SELECT MAX(id) FROM mails) - 100');
            }
        },
        ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ setMimeType: () => text }) },
        // The daily cleanup is this object's own alarm.
        ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ everyDays: () => ({ atHour: () => ({ create() {} }) }) }) }) }
    };
}

export class TestServer extends DurableObject {
    constructor(ctx, env) {
        super(ctx, env);
        const { sql } = ctx.storage;
        sql.exec('CREATE TABLE IF NOT EXISTS cells (id INTEGER PRIMARY KEY AUTOINCREMENT, sheet TEXT NOT NULL, cells TEXT NOT NULL)');
        sql.exec('CREATE INDEX IF NOT EXISTS cells_sheet ON cells (sheet, id)');
        sql.exec('CREATE TABLE IF NOT EXISTS props (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
        sql.exec('CREATE TABLE IF NOT EXISTS mails (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, mail TEXT NOT NULL)');
        this.server = createServer(google(sql));
        this.tries = new Map();
        ctx.blockConcurrencyWhile(async () => {
            if (await ctx.storage.getAlarm() === null) { this.server.install(); await ctx.storage.setAlarm(Date.now() + DAY); }
        });
    }
    // key: what the licence server signs its permissions with; kept, so that server may be away for a while. Separate test addresses have none.
    post(contents, key = null) {
        if (key && key !== this.key) { this.ctx.storage.sql.exec('INSERT INTO props (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', 'LICENCE_KEY', key); this.key = key; }
        return this.server.doPost({ postData: { contents } });
    }
    info() { return this.server.doGet(); }
    mails() { return [...this.ctx.storage.sql.exec('SELECT at, mail FROM mails ORDER BY id DESC')].map(r => ({ at: r.at, ...JSON.parse(r.mail) })); }
    alarm() { this.server.cleanup(); return this.ctx.storage.setAlarm(Date.now() + DAY); }
    loginBlocked(who) {
        const recent = (this.tries.get(who) || []).filter(at => at > Date.now() - WINDOW);
        if (recent.length) this.tries.set(who, recent); else this.tries.delete(who);
        return recent.length >= TRIES;
    }
    loginFailed(who) { this.tries.set(who, [...this.tries.get(who) || [], Date.now()]); }
}

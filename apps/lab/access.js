// Piekļuves koda paraugs. Visi lēmumi ir tīrās funkcijās ar dotu laiku, lai tos bez izmaiņām var pārcelt uz serveri.
// SVARĪGI: šobrīd termiņu pārbauda tikai pati ierīce, tāpēc tā ir demonstrācija, nevis aizsardzība. Īstai piekļuvei vajag serveri.
const routeAccess = (() => {
    const DAY = 86400000, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', STARTS = ['first', 'now', 'date'];
    const code = () => { const raw = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => ABC[x % 32]).join(''); return raw.slice(0, 4) + '-' + raw.slice(4); };
    const plain = text => String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const desk = value => value?.v === 1 && Array.isArray(value.grants) ? value : { v: 1, grants: [] };
    const change = (d, id, how) => ({ ...d, grants: d.grants.map(g => g.id === id ? { ...how(g), rev: g.rev + 1 } : g) });
    // `start`: first — termiņš sākas pirmajā atvēršanā; now — izsniedzot; date — norādītā brīdī.
    function issue(d, { id, name = '', topics = [], modes = ['learn', 'train', 'test'], days, start = 'first', from = 0, finishStarted = true }, now) {
        if (!(days > 0 && days <= 366) || !STARTS.includes(start) || !topics.length) throw Object.assign(Error('grant'), { code: 'grant' });
        const at = start === 'now' ? now : start === 'date' ? from : 0, grant = { kind: 'lab.access', version: 1, id, rev: 1, code: code(), name: String(name).slice(0, 80), topics: [...topics], modes: [...modes], days, start, from: at, until: at ? at + days * DAY : 0, finishStarted, issuedAt: now, openedAt: 0, revokedAt: 0 };
        return { desk: { ...d, grants: [...d.grants, grant] }, grant };
    }
    const open = (grant, now) => grant.openedAt ? grant : { ...grant, openedAt: now, ...(grant.start === 'first' && { from: now, until: now + grant.days * DAY }) };
    const status = (grant, now) => grant.revokedAt ? 'revoked' : grant.from && now < grant.from ? 'waiting' : grant.until && now >= grant.until ? 'expired' : grant.openedAt ? 'active' : 'unopened';
    // Atkārtota ieeja ar to pašu kodu termiņu nesāk no jauna.
    function redeem(d, text, now) {
        const grant = d.grants.find(g => plain(g.code) === plain(text)); if (!grant) throw Object.assign(Error('unknown'), { code: 'unknown' });
        const opened = open(grant, now); return { desk: { ...d, grants: d.grants.map(g => g === grant ? opened : g) }, grant: opened, status: status(opened, now) };
    }
    // Pagarina no beigām, ja tās vēl nav pienākušas, citādi no šī brīža. Neatvērtam kodam palielina dienu skaitu.
    const extend = (d, id, days, now) => change(d, id, g => ({ ...g, days: g.days + days, revokedAt: 0, until: g.until ? Math.max(g.until, now) + days * DAY : 0 }));
    const revoke = (d, id, now) => change(d, id, g => ({ ...g, revokedAt: now }));
    // Vai drīkst sākt jaunu darbu; `started` ir jau iesākts, ko pēc termiņa drīkst pabeigt, ja tā atļauts. Atsaukts kods aptur arī to.
    function may(grant, { topic, mode, started = false }, now) {
        const now2 = status(grant, now); if (now2 === 'expired' && started && grant.finishStarted) return 'yes';
        return now2 !== 'active' ? now2 : topic && !grant.topics.includes(topic) ? 'topic' : mode && !grant.modes.includes(mode) ? 'mode' : 'yes';
    }
    // Ierīcē esošo kopiju nomaina tikai jaunāks tā paša koda ieraksts; atvēršanas brīdi patur.
    function merge(own, next) { if (!own || own.id !== next.id) return next; if (next.rev < own.rev) return own; return own.openedAt && !next.openedAt ? { ...next, openedAt: own.openedAt, ...(next.start === 'first' && { from: own.from, until: own.from + next.days * DAY }) } : next; }
    function read(value) { if (value?.kind !== 'lab.access' || value.version !== 1 || !/^[\w-]{1,60}$/.test(value.id || '') || !Array.isArray(value.topics) || !Array.isArray(value.modes) || !(value.days > 0) || !STARTS.includes(value.start)) throw Object.assign(Error('unknown'), { code: 'unknown' }); return value; }
    return { DAY, desk, issue, redeem, open, status, extend, revoke, may, merge, read };
})();
if (typeof module !== 'undefined') module.exports = routeAccess;

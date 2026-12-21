// V5.12.4 — isolate local learner state, not the server's task ID or cryptographic payload.
const routeStudentStorage = (() => {
    const prefix = 'routemaster:routewrite:v1:';
    const slots = 'routemaster:routewrite:v2:slot:';
    const managed = key => typeof key === 'string' && key.startsWith(prefix) &&
        /^(?:draft:|lock:|completion:|mode:|inbox:|student-task$)/.test(key.slice(prefix.length));
    const valid = value => /^[a-f0-9]{64}$/.test(value || '');
    let scope = '';
    const physical = key => scope && managed(key) ? slots + scope + ':' + key.slice(prefix.length) : key;
    function eventKey(key) {
        if (typeof key !== 'string') return key;
        if (key.startsWith(slots)) {
            const own = slots + scope + ':';
            return scope && key.startsWith(own) ? prefix + key.slice(own.length) : null;
        }
        return scope && managed(key) ? null : key;
    }
    function keys() {
        const out = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = eventKey(localStorage.key(i));
            if (key !== null) out.push(key);
        }
        return out;
    }
    const hashCode = async code => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('RouteWrite local slot v2|' + code.toUpperCase()))), b => b.toString(16).padStart(2, '0')).join('');
    const taskHint = hash => { try { const h = sessionStorage.getItem('routemaster:routewrite:v2:slot-for:' + hash); return valid(h) ? h : ''; } catch { return ''; } };
    const remember = (hash, value) => { try { sessionStorage.setItem('routemaster:routewrite:v2:slot-for:' + hash, value || ''); } catch { } };
    async function forTask(hash) {
        const code = typeof routePersonalCode !== 'undefined' ? routePersonalCode.get(hash) : '';
        return code ? hashCode(code) : taskHint(hash);
    }
    function use(value) { const next = valid(value) ? value : ''; const changed = scope !== next; scope = next; return changed; }
    // A teacher's result/unlock URL does not include the personal code. Recover only the
    // slot matching the encrypted result or the signed permission's attempt. Normal signature/expiry checks still run.
    function candidates(taskId, kinds) {
        const out = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key?.startsWith(slots)) continue;
            const rest = key.slice(slots.length), sep = rest.indexOf(':');
            const slot = rest.slice(0, sep), tail = rest.slice(sep + 1);
            if (!valid(slot) || !kinds.some(kind => tail === kind + ':' + taskId)) continue;
            try { const record = JSON.parse(localStorage.getItem(key) || 'null'); if (record?.attempt) out.push({slot, record}); } catch { }
        }
        return out;
    }
    async function forRoute(hash) {
        if (hash.startsWith('#task=')) return forTask(hash);
        const code = typeof routePersonalCode !== 'undefined' ? routePersonalCode.from(location.search) : '';
        if (hash.startsWith('#receipt=')) return code ? hashCode(code) : taskHint(hash);
        if (hash.startsWith('#result=')) {
            try {
                const raw = extract(hash, 'result'), dot = raw.lastIndexOf('.'), taskId = raw.slice(0, dot), data = unb64(raw.slice(dot + 1));
                for (const {slot, record} of candidates(taskId, ['completion'])) {
                    if (record.closed || !record.attempt) continue;
                    try { await crypto.subtle.decrypt({name:'AES-GCM', iv:data.slice(0,12)}, await fbKey(taskId, record.attempt), data.slice(12)); return slot; } catch { }
                }
            } catch { }
        } else if (hash.startsWith('#unlock=')) {
            try {
                const data = decodeObj(extract(hash, 'unlock').split('.')[0]);
                const match = candidates(data.task, data.reopen ? ['completion'] : ['lock']).find(({record}) => record.attempt === data.id);
                if (match) return match.slot;
            } catch { }
        } else if (code) return hashCode(code);
        return '';
    }
    return {getItem: key => localStorage.getItem(physical(key)), setItem: (key,value) => localStorage.setItem(physical(key),value),
        removeItem: key => localStorage.removeItem(physical(key)), get length() { return keys().length; }, key: i => keys()[i] ?? null,
        eventKey, use, scope: () => scope, forTask, forRoute, remember, hashCode, candidates};
})();


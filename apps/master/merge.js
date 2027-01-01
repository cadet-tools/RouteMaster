// Three-way merge of two instructor workspaces for Google Drive synchronisation. No storage, network or screen here.
// `base` is the last state both devices had: it tells a new record from a deleted one and shows which device changed
// what. Whatever only one device changed is taken as it is. When both changed the same record, `side` decides, and the
// record is listed in `conflicts`, so that the leader is asked and nothing is overwritten silently.
const routeMerge = (() => {
    const prefix = 'route-suite:v1:', noticeKey = prefix + 'notices', masterKey = prefix + 'master';
    // The moment when a device did something by its own clock. A difference only here is no difference in the work.
    const clocks = new Set(['mt','received','time','lastBackup','revoked','issuedAt']);
    const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
    function same(a,b,loose) {
        if (a === b) return true;
        if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x,i) => same(x,b[i],loose));
        if (!isObject(a) || !isObject(b)) return false;
        const keys = x => Object.keys(x).filter(k => !loose || !clocks.has(k));
        const list = keys(a);
        return list.length === keys(b).length && list.every(k => Object.hasOwn(b,k) && same(a[k],b[k],loose));
    }
    const later = (a,b) => {
        const out = {...a,...b};
        for (const k of Object.keys(out)) if (clocks.has(k) && a[k] !== undefined && b[k] !== undefined) out[k] = a[k] > b[k] ? a[k] : b[k];
        return out;
    };
    // Settings of a device, not work: both devices must only come to the same value, there is nothing to ask.
    const either = (base,a,b) => same(a,base) ? b : same(b,base) ? a : JSON.stringify(a) > JSON.stringify(b) ? a : b;

    function merge(base,mine,theirs,side,keep = new Set()) {
        const conflicts = [], lost = new Set();
        const clash = (a,b,at,deleted) => {
            if (!conflicts.some(c => c.kind === at.kind && c.id === at.id)) conflicts.push({kind:at.kind,id:at.id,name:[...new Set([at.name,at.other].filter(Boolean))].join('» / «'),deleted:!!deleted});
            return side === 'mine' ? a : b;
        };
        function three(o,a,b,rule,at) {
            if (same(a,b)) return a;
            if (a === undefined || b === undefined) {
                const rest = a === undefined ? b : a;
                if (o === undefined) return rest;
                if (at.refs.some(id => keep.has(id))) return rest;
                if (same(rest,o,true)) return undefined;
                const chosen = clash(a,b,at,true);
                // The changed record stays: what was deleted together with it (its activity, card, review copy) stays too.
                if (chosen !== undefined) for (const id of at.family || at.refs) lost.add(id);
                return chosen;
            }
            // Something deleted may have to stay after all (`keep`), so the lists are gone through also when one side is unchanged.
            if (!keep.size || !rule.deep) {
                if (same(a,o)) return b;
                if (same(b,o)) return a;
            }
            return rule(o,a,b,at);
        }
        const deep = rule => Object.assign(rule,{deep:true});
        const atom = (o,a,b,at) => same(a,b,true) ? isObject(a) ? later(a,b) : a : same(a,o,true) ? b : same(b,o,true) ? a : clash(a,b,at);
        const most = (o,a,b) => a > b ? a : b;
        // Every named field by its own rule, any other one by `rest`.
        const fields = (rules,rest = atom) => deep((o,a,b,at) => {
            const out = {};
            for (const k of new Set([...Object.keys(b),...Object.keys(a)])) {
                const v = three(o?.[k],a[k],b[k],clocks.has(k) ? most : rules[k] || rest,at);
                if (v !== undefined) out[k] = v;
            }
            return out;
        });
        // The names on both devices, so that the leader recognises the record.
        const both = (about,id,a,b,at) => ({...about(id,a || b,at),other:b && about(id,b,at).name});
        const each = (rule,about) => deep((o,a,b,at) => {
            const out = {};
            for (const k of new Set([...Object.keys(b),...Object.keys(a)])) {
                const v = three(o?.[k],a[k],b[k],rule,both(about,k,a[k],b[k],at));
                if (v !== undefined) out[k] = v;
            }
            return out;
        });
        const list = (key,rule,about) => deep((o,a,b,at) => {
            const map = x => new Map((x || []).map(v => [v?.[key],v])), [mo,ma,mb] = [o,a,b].map(map);
            if (ma.size !== a.length || mb.size !== b.length || ma.has(undefined) || mb.has(undefined)) return atom(o,a,b,at);
            const common = (x,y) => JSON.stringify([...x.keys()].filter(k => mo.has(k) && y.has(k)));
            const first = common(mb,ma) === JSON.stringify([...mo.keys()].filter(k => ma.has(k) && mb.has(k))) ? ma : mb;
            const out = [];
            for (const k of new Set([...first.keys(),...(first === ma ? mb : ma).keys()])) {
                const v = three(mo.get(k),ma.get(k),mb.get(k),rule,both(about,k,ma.get(k),mb.get(k),at));
                if (v !== undefined) out.push(v);
            }
            return out;
        });
        const set = (o = [],a = [],b = []) => [...new Set([...b.filter(x => a.includes(x) || !o.includes(x)),...a.filter(x => !o.includes(x))])];
        const named = kind => (id,x) => ({kind,id,name:x.name,refs:[id]});
        const inside = kind => (id,x,at) => ({kind,id,name:x.name || at.name,refs:[id],family:[id,...(at.family || at.refs)]});

        // A card or its review copy. The definition is one whole (answers, grading, publication and keys belong together);
        // works, incidents and permissions are added to it by any device.
        const lists = {subs:list('id',atom,inside('work')),incidents:list('incidentId',atom,inside('incident')),permissions:list('incidentId',atom,inside('incident'))};
        const card = copy => (o,a,b,at) => {
            const split = x => { const body = {...x}, rest = {}; for (const k of Object.keys(lists)) { if (body[k]) rest[k] = body[k]; delete body[k]; } return [body,rest]; };
            const [[bo,lo],[ba,la],[bb,lb]] = [o || {},a,b].map(split);
            let body;
            // RouteCheck keeps a copy of a card that belongs to RouteCards: the newer one is right.
            const [ra,rb] = [ba,bb].map(x => x.routeContext && x.routeReviewRevision || 0);
            if (copy && ra && rb && ra !== rb) body = ra > rb ? ba : bb;
            else body = three(o ? bo : undefined,ba,bb,atom,at);
            const out = {...body};
            for (const k of Object.keys(lists)) if (la[k] || lb[k]) out[k] = three(lo[k] || [],la[k] || [],lb[k] || [],lists[k],at);
            return out;
        };
        const blank = r => !r.published && !r.routeContext && Object.keys(lists).every(k => !r[k]?.length) && (r.refs || []).every(x => !x.from && !x.to && !x.angle && !x.distance);
        const family = (id,r) => [id,...(r.routeContext ? [r.routeContext.activity] : [])];
        const workspace = copy => deep((o,a,b,at) => {
            const about = (id,r) => ({kind:'card',id,name:r.title,refs:[id],family:family(id,r)});
            // Opening a tool makes an empty card on each device: one is enough.
            const empty = Object.values(b.tasks).filter(blank), mine = {...a.tasks};
            for (const [id,r] of Object.entries(mine)) if (!o?.tasks[id] && !b.tasks[id] && blank(r) && empty.some(x => !o?.tasks[x.id] && x.title === r.title)) delete mine[id];
            const out = fields({tasks:each(card(copy),about),tomb:each(most,id => ({kind:'card',id,refs:[id]})),
                pending:list('t',atom,(id,x,at) => at),insDefault:set,profile:fields({},either)},either)(o,{...a,tasks:mine},b,at);
            if (out.tomb) for (const id of keep) delete out.tomb[id];
            if (!out.tasks[out.activeId]) out.activeId = [b.activeId,a.activeId].find(id => out.tasks[id]) || Object.keys(out.tasks)[0] || '';
            return out;
        });
        const master = fields({
            groups:list('id',fields({}),named('group')), people:list('id',fields({}),named('person')),
            activities:list('id',fields({groups:set}),named('activity')),
            final:each(atom,key => ({kind:'grade',id:key,refs:[key.split(':')[2],key.split(':')[3]]}))
        });
        // The works of both devices; when they were graded by different settings, the older number makes RouteCheck recalculate.
        const results = (o,a,b,at) => ({...a,...b,reviewRevision:Math.min(a.reviewRevision || 0,b.reviewRevision || 0),
            results:three(o?.results || [],a.results,b.results,list('id',atom,inside('work')),at)});
        const inbox = (o,a,b,at) => {
            const out = fields({boxes:list('id',atom,(id,x,at) => at)})(o,a,b,at);
            if (out.boxes.length > 6) out.boxes = [...out.boxes].sort((x,y) => x.expires-y.expires).slice(-6);
            return out;
        };
        // Own readers and print profiles. Older versions numbered profiles p1, p2…: different new ones with the same number are both kept.
        const setups = (o,a,b,at) => {
            const old = new Set((o?.presets || []).map(x => x.id)), apart = (x,y) => x.map(v => { const w = y.find(z => z.id === v.id); return w && !old.has(v.id) && !same(v,w) && JSON.stringify(v) > JSON.stringify(w) ? {...v,id:v.id.slice(0,58)+'-b'} : v; });
            return fields({readers:list('id',either,named('setting')),presets:list('id',atom,named('setting'))},either)(o,{...a,presets:apart(a.presets,b.presets)},{...b,presets:apart(b.presets,a.presets)},at);
        };
        function ruleOf(key) {
            if (/^routemaster:route(cards|check):v1:v4:workspace$/.test(key)) return [workspace(key.includes('routecheck')),{kind:'card',id:key,refs:[]}];
            const [type,...ids] = key.slice(prefix.length).split(':'), task = ids[2], at = kind => ({kind,id:task,refs:[task],family:[task,ids[0]]});
            switch (type) {
                case 'master': return [master,{kind:'master',id:type,refs:[]}];
                case 'inbox': return [inbox,{kind:'inbox',id:type,refs:[]}];
                case 'card-templates': return [list('id',atom,named('template')),{kind:'template',id:type,refs:[]}];
                case 'map-setups': return [setups,{kind:'setting',id:type,refs:[]}];
                case 'assignment': return [atom,at('card')];
                case 'managed-review': return [card(true),at('card')];
                case 'results': return [results,at('work')];
                case 'starts': return [list('id',atom,inside('start')),at('start')];
                case 'incidents': return [(o,a,b) => ({...a,...b,count:Math.max(a.count,b.count)}),at('incident')];
                case 'map': case 'map-pub': return [atom,{kind:'map',id:ids[0],refs:[ids[0]]}];
                // RouteGo: a course and an issued version are whole; results and placed signs of both devices are kept.
                case 'go-course': case 'go-issue': return [fields({closed:either}),{kind:'course',id:ids[0],refs:[ids[0]]}];
                case 'go-preset': return [atom,{kind:'setting',id:ids[0],refs:[]}];
                case 'go-results': return [fields({results:list('id',atom,inside('work')),placed:each(atom,(id,x,at) => at)}),{kind:'work',id:ids[0],refs:[ids[0]]}];
                case 'master-profile': return [atom,{kind:'profile',id:type,refs:[]}];
                default: return [either,{kind:'setting',id:type,refs:[]}];
            }
        }
        const [mo,ma,mb] = [base,mine,theirs].map(x => new Map(x)), entries = [];
        oneGroup(mo,ma,mb);
        const titleOf = key => {
            const name = prefix + 'assignment:' + key.slice(prefix.length).split(':').slice(1).join(':');
            return JSON.parse(ma.get(name) || mb.get(name) || 'null')?.title;
        };
        for (const key of new Set([...mb.keys(),...ma.keys()])) {
            const [o,a,b] = [mo,ma,mb].map(m => m.get(key));
            if (key === noticeKey) { entries.push([key,joinNotices(a,b)]); continue; }
            const parse = raw => { if (raw === undefined) return undefined; try { return JSON.parse(raw); } catch { return raw; } };
            const [po,pa,pb] = [o,a,b].map(parse), [rule,at] = ruleOf(key);
            const value = three(po,pa,pb,rule,{...at,name:(pa || pb)?.title || (pa || pb)?.name || titleOf(key)});
            if (value === undefined) continue;
            entries.push([key,value === pb || same(value,pb) ? b : value === pa || same(value,pa) ? a : JSON.stringify(value)]);
        }
        entries.sort(([x],[y]) => x < y ? -1 : 1);
        const fresh = [...lost].filter(id => id && !keep.has(id));
        if (fresh.length) return {...merge(base,mine,theirs,side,new Set([...keep,...fresh])),conflicts};
        return {entries,conflicts};
    }
    // The same new group made on both devices is one group, unless both are already used in assignments.
    function oneGroup(mo,ma,mb) {
        const read = m => JSON.parse(m.get(masterKey) || 'null'), [o,a,b] = [mo,ma,mb].map(read);
        if (!a || !b) return;
        const old = new Set((o?.groups || []).map(g => g.id)), name = g => g.name.trim().toLowerCase();
        const used = (m,id) => [...m].some(([k,v]) => k !== masterKey && k !== noticeKey && (k.includes(id) || v.includes(id)));
        for (const g of a.groups) {
            const twin = !old.has(g.id) && b.groups.find(x => x.id !== g.id && !old.has(x.id) && !a.groups.some(y => y.id === x.id) && name(x) === name(g));
            if (!twin || b.groups.some(x => x.id === g.id)) continue;
            const [first,last] = [[ma,a,g],[mb,b,twin]].sort((x,y) => x[2].id < y[2].id ? -1 : 1);
            const [from,to] = !used(last[0],last[2].id) ? [last,first] : !used(first[0],first[2].id) ? [first,last] : [];
            if (!from) continue;
            from[0].set(masterKey,from[0].get(masterKey).split(from[2].id).join(to[2].id));
            const next = read(from[0]); next.groups.find(x => x.id === to[2].id).name = to[2].name; from[0].set(masterKey,JSON.stringify(next));
        }
    }
    // Notices are partly written by the program itself: every device counts what it has already seen.
    function joinNotices(mine,theirs) {
        if (!mine || !theirs || mine === theirs) return mine || theirs;
        const a = JSON.parse(mine), b = JSON.parse(theirs), cases = {...b.cases};
        // The same review record: the device that did something with it last is right.
        const last = c => Math.max(c.at || 0,c.lastCheck?.at || 0,...(c.history || []).map(x => x.at || 0));
        for (const [id,c] of Object.entries(a.cases || {})) {
            const y = cases[id];
            if (!y || last(c) > last(y) || (last(c) === last(y) && (c.archived && !y.archived || c.archived === y.archived && JSON.stringify(c) > JSON.stringify(y)))) cases[id] = c;
        }
        // A notice deleted on one device stays deleted, unless its content has changed since (family.js, signature).
        const gone = (v,x) => {
            if (!v.dismissed?.[x.id] || v.items.some(y => y.id === x.id)) return false;
            try { const [,group,title,detail,href] = JSON.parse(v.dismissed[x.id]); return JSON.stringify([group,title,detail,href]) === JSON.stringify([x.group || '',x.title,x.detail,x.href]); }
            catch { return false; }
        };
        const items = new Map();
        for (const x of [...a.items,...b.items]) {
            if (gone(a,x) || gone(b,x)) continue;
            const y = items.get(x.id), newer = !y || x.at > y.at ? x : y;
            items.set(x.id,y && y.at === x.at ? {...newer,read:!!(x.read || y.read)} : newer);
        }
        const seen = {...b.seen};
        for (const [k,v] of Object.entries(a.seen || {})) seen[k] = {i:Math.max(v.i,seen[k]?.i || 0),r:Math.max(v.r,seen[k]?.r || 0)};
        return JSON.stringify({...b,...a,cases,seen,dismissed:{...b.dismissed,...a.dismissed},items:[...items.values()].sort((x,y) => y.at-x.at).slice(0,200)});
    }
    return {merge};
})();
if (typeof module !== 'undefined') module.exports = routeMerge;

// The builder inserts the same packet decoder and image detector as RouteCheck.
const masterIntake = (() => {
    /* ROUTE_DECODERS */
    let panel, camera, busy = false;
    // V5.9.6: remote work is also received in the background on every RouteMaster page (not only «Iesniegumi»).
    let bg = null;
    function backgroundScreen() {
        if (!bg) {
            const make = tag => document.createElement(tag);
            bg = {background:true, t:(lv,en) => document.documentElement.lang === 'en' ? en : lv,
                status:make('p'), hint:make('p'), live:make('div'), log:make('ol'), refresh() {}};
        }
        return bg;
    }
    const alive = screen => !!screen && (screen.background || panel === screen);
    // V5.12.7: reception failures carry a cause, so the instructor sees why (and a retry can say what changed).
    const fail = code => Object.assign(Error(code), {code});
    let staleMatch = false;
    const uiText = text => document.documentElement.lang === 'lv' ? text :
        'Camera unavailable. Check permissions and restart scanning.';

    // RouteCheck scanner overlay: state line, flash, progress, received list.
    const ICON = {ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',bad:'<path d="M6 6l12 12M18 6L6 18"/>',warn:'<path d="M12 5v9M12 18.5v.5"/>'};
    const $ = id => document.getElementById(id);
    function hint(screen,text,tone = '') {
        screen.hint.textContent = text;
        const state = $('sc-state'), label = $('sc-text');
        if (state) { state.className = 'sc-state ' + tone; label.textContent = text; }
        screen.live.classList.toggle('sc-camera-live',tone === 'live');
    }
    function flash(tone,head,sub = '') {
        const f = $('sc-flash'), stage = f?.parentElement;
        if (!f || panel?.live.hidden) return;
        const badge = document.createElement('div'), title = document.createElement('b'), detail = document.createElement('span');
        badge.className = 'sc-badge ' + tone;
        badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[tone] + '</svg>';
        title.textContent = head; detail.textContent = sub;
        f.replaceChildren(badge,title,...(sub ? [detail] : []));
        f.className = 'sc-flash ' + tone; f.hidden = false; void f.offsetWidth; f.classList.add('on');
        stage.dataset.hit = tone;
        clearTimeout(panel.flashTimer);
        panel.flashTimer = setTimeout(() => { f.classList.remove('on'); delete stage.dataset.hit; }, tone === 'ok' ? 1600 : 2400);
        const list = $('sc-list'), row = document.createElement('div');
        row.className = 'sc-item ' + tone;
        row.append(document.createElement('i'),title.cloneNode(true),detail.cloneNode(true));
        list.prepend(row);
        while (list.children.length > 20) list.lastChild.remove();
    }
    function progress(got,n) {
        const bar = $('sc-prog');
        if (!bar) return;
        bar.hidden = !n;
        bar.firstElementChild.style.width = (n ? Math.round(got/n*100) : 0) + '%';
    }
    async function routeWrite(token) {
        const saved = routeSuite.read('master'), master = saved || {activities:[],groups:[]};
        let match;
        staleMatch = false;
        for (const activity of master.activities) for (const group of activity.groups) {
            const context = {activity:activity.id,group};
            for (const item of routeSuite.assignments(context)) {
                const record = routeSuite.read('managed-review:' + routeSuite.suffix(context) + ':' + item.task);
                if (!item.publication || item.inactive || record?.id !== item.task || record.published?.id !== item.publication ||
                    record.routeReviewRevision !== item.reviewRevision || routeSuite.suffix(record.routeContext) !== routeSuite.suffix(context)) {
                    // Diagnostics only: the work belongs to a task that was changed, replaced or switched off here.
                    if (!staleMatch && record?.keys?.encPriv) try { const key = await crypto.subtle.importKey('jwk', record.keys.encPriv, EC, false, ['deriveBits']); if (await decryptPacket(token,key)) staleMatch = true; } catch { }
                    continue;
                }
                let packet;
                try {
                    const key = await crypto.subtle.importKey('jwk', record.keys.encPriv, EC, false, ['deriveBits']);
                    packet = await decryptPacket(token,key);
                } catch { continue; }
                if (packet?.task !== item.publication) { if (packet) staleMatch = true; continue; }
                if (match) throw fail('conflict');
                // V5.11.3 remote: «Esmu gatavs» — the participant started the work (encrypted like a submission).
                if (packet.kind === 'start') {
                    match = {target:'start', packet, context, task:item.task, title:item.title, activity:activity.name,
                        group:master.groups.find(x => x.id === group)?.name, publication:item.publication};
                    continue;
                }
                const request = ['incident','receipt_return'].includes(packet.kind);
                if (!request && !Array.isArray(packet.a)) throw fail('bad-packet');
                match = {target:request ? 'RouteCards' : 'RouteCheck', context, task:item.task,
                    title:item.title, activity:activity.name, group:master.groups.find(x => x.id === group)?.name,
                    publication:item.publication, revision:item.reviewRevision};
            }
        }
        if (!match) {
            // The task can be on this device but outside RouteMaster (a quick group made in RouteCards). Say so and offer to link it.
            const outside = await unlinkedTask(token);
            if (outside) throw Object.assign(fail('unlinked'), {task:outside.record, packet:outside.packet});
            if (!saved) throw fail('no-data');
        }
        return match;
    }
    const looseTasks = () => (typeof routeData !== 'undefined' ? routeData.cards() : []).filter(r => r?.published && !r.routeContext && !r.routeDetached && r.keys?.encPriv);
    async function unlinkedTask(token) {
        for (const record of looseTasks()) {
            try {
                const key = await crypto.subtle.importKey('jwk', record.keys.encPriv, EC, false, ['deriveBits']);
                const packet = await decryptPacket(token,key);
                if (packet?.task === record.published.id) return {record, packet};
            } catch { }
        }
        return null;
    }
    // Reading a one-time short code and saving the work are two steps. The server forgets the code after the first one, so
    // the (still encrypted) content is kept on this device until the work is saved. Work that needs an activity first, or
    // could not be saved, waits here too. A saved code is remembered for two days: typed again, it shows «Jau saņemts».
    const KEPT = 'route-suite:v1:intake-kept', KEEP_SAVED = 48 * 3600e3;
    let keptMemory = null;
    function kept() {
        if (keptMemory) return keptMemory;
        try { const list = JSON.parse(localStorage.getItem(KEPT) || '[]'); return Array.isArray(list) ? list.filter(x => typeof x?.text === 'string') : []; } catch { return []; }
    }
    function writeKept(list) {
        list = list.filter(x => x.state !== 'saved' || Date.now() - x.at < KEEP_SAVED);
        try { localStorage.setItem(KEPT, JSON.stringify(list)); keptMemory = null; return true; }
        // Full storage: the work stays at least in this tab, and the leader is told not to close it.
        catch { keptMemory = list; trace('E', 'krātuve pilna, saturs tikai šajā cilnē'); return false; }
    }
    function keep(text, facts = {}) {
        const list = kept(), old = list.find(x => x.text === text);
        if (old) Object.assign(old, facts);
        else list.push({id:qrSum(text) + '-' + Date.now().toString(36), text, at:Date.now(), state:'waiting', reason:'', ...facts});
        writeKept(list);
    }
    function settle(text) {
        const list = kept(), entry = list.find(x => x.text === text);
        if (!entry) return;
        if (entry.code) { writeKept(list.map(x => x === entry ? {id:x.id, text, code:x.code, at:Date.now(), state:'saved'} : x)); }
        else writeKept(list.filter(x => x !== entry));
    }
    const waiting = () => kept().filter(x => x.state === 'waiting');

    // V5.14.0 developer log: every stage of one reception, tied together by a short check value. Never a code, a link, a name,
    // an answer or a key.
    let flow = '';
    const trace = (level, text) => routeDev.log(level, 'Saņemšana: ' + text, flow && 'saņemšana ' + flow);
    const KIND = {submission:'jauns darbs', update:'labots darbs', incident:'incidents', permission:'labošanas pieprasījums', start:'darba sākums'};

    async function findTask(token) {
        try {
            const match = await routeWrite(token);
            if (!match) throw fail(staleMatch ? 'task-changed' : 'no-task');
            return match;
        } catch (error) {
            trace('W', 'aktivitāte un grupa — nav atrasta (' + (error?.code || 'kļūda') + ')');
            throw Object.assign(error, {stage:'aktivitāte un grupa'});
        }
    }

    // Only installed handlers can interpret codes. Never open a scanned URL.
    const handlers = [{
        parse: value => value.match(/(?:^|#)submit=([\w-]+)$/)?.[1],
        match: findTask,
        accept: (match, token, screen) => match.target === 'start' ? acceptStart(match) : acceptCard(match, token, screen)
    }, {
        // RouteGo (docs/ROUTEGO-ROUTELAB.md): a course result or the report of the person who placed the signs. Only in a build with maps.
        parse: value => typeof routeGoMaster === 'undefined' ? undefined : value.match(/(?:^|#)go=1&submit=([\w-]+)$/)?.[1],
        match: async token => {
            let found;
            try { found = await routeGoMaster.match(token, decryptPacket); } catch { throw fail('bad-packet'); }
            if (!found) throw fail('no-task');
            const context = found.issue.context;
            return {...found, target:'RouteGo', context, title:found.issue.course.name, activity:context ? routeData.activityName(context.activity) : '', group:context ? routeData.groupName(context.group) : ''};
        },
        accept: async match => { try { return await routeGoMaster.accept(match); } catch (error) { throw fail(error?.code === 'conflict' ? 'conflict' : 'save-failed'); } }
    }];
    // Finds the owner of a kept code without saving or showing anything.
    const owner = async text => { for (const handler of handlers) { const token = handler.parse(text); if (token) return handler.match(token); } return null; };

    // V5.11.3: a start notice is kept with the assignment (who, when, personal deadline). The same attempt again is a
    // duplicate; the same name with another attempt (another browser or device) is flagged as a repeated start.
    function acceptStart(match) {
        const p = match.packet, key = 'starts:' + routeSuite.suffix(match.context) + ':' + match.task;
        const list = Array.isArray(routeSuite.read(key)) ? routeSuite.read(key) : [];
        const id = String(p.id || '').slice(0, 40), name = String(p.name || '').trim().slice(0, 120);
        const norm = value => String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
        const duplicate = list.some(x => x.id === id);
        const repeat = !duplicate && !!name && list.some(x => x.id !== id && norm(x.name) === norm(name));
        if (!duplicate) {
            list.push({id, name, group:String(p.group || '').slice(0, 60), at:+p.at || Date.now(), limit:Math.max(0, +p.limit || 0), dl:+p.dl || 0, repeat, received:Date.now()});
            routeSuite.write(key, list.slice(-500));
        }
        const at = +p.at || Date.now(), until = +p.limit > 0 ? at + p.limit * 60000 : 0;
        return {kind:'start', id, name, duplicate, repeat, at, until, href:'#activities/' + match.context.activity + '/' + match.context.group};
    }

    async function acceptCard(match,token,screen) {
        const {target,context,task,publication,revision} = match;
        const url = new URL(routeFamily.url(target,context,task),location.href);
        url.searchParams.set('return','inbox');
        url.searchParams.set('view','transfer');
        const frame = document.createElement('iframe');
        frame.hidden = true;
        frame.title = target;
        let timer;
        try {
            await new Promise((resolve,reject) => {
                frame.onload = resolve;
                frame.onerror = reject;
                timer = setTimeout(reject,15000);
                frame.src = url.href;
                document.body.append(frame);
            });
            if (!alive(screen)) throw Error();
            const submit = allow => frame.contentWindow.receiveFromMaster(token,task,publication,revision,allow,screen.remoteItem ? {sha:String(screen.remoteItem.sha || ''), ...(screen.remoteItem.grade ? {grade:screen.remoteItem.grade} : {})} : false);
            let result = await submit(false);
            if (result.kind === 'otherIns') {
                // V5.10.1: in the background nobody can answer — the work stays on the server (not acknowledged) until
                // the instructor decides on «Iesniegumi». Before, it was declined silently but still acknowledged.
                if (!alive(screen)) return null;
                if (screen.background) return {held:true, name:String(result.name || ''), ins:String(result.ins || '')};
                if (!await routeConfirm({title:screen.t('Izvēlēts cits vadītājs', 'Another instructor selected'),
                    text:String(result.name) + ' ' + screen.t('izvēlējās vadītāju', 'chose the instructor') + ' «' + String(result.ins) + '».\n' + screen.t('Pieņemt šo darbu?', 'Accept this submission?'),
                    ok:screen.t('Pieņemt darbu', 'Accept'), cancel:screen.t('Nepieņemt', 'Decline')})) return null;
                result = await submit(true);
            }
            url.searchParams.set('view',result.kind === 'incident' ? 'incidents' : result.kind === 'permission' ? 'permissions' : 'review');
            // V5.9.6: open exactly this participant's work (also used by notifications).
            if (!['incident','permission'].includes(result.kind) && result.submissionId) url.searchParams.set('work',result.submissionId);
            return {...result,href:url.href};
        } finally { clearTimeout(timer); frame.remove(); }
    }

    function report(screen,match,result) {
        const {t,log,status} = screen;
        if (result.kind === 'quarantine') {
            status.dataset.state = 'warning';
            status.textContent = t('Aizdomīgs darbs — nav pieņemts rezultātos', 'Suspicious work — not accepted into results') + ' · ' + result.trust.reasons.join(', ');
            if (!screen.remoteItem && typeof routeNotices !== 'undefined') caseNotice({kind:'incident',category:'security',group:match.group,id:'manual:' + Date.now(), title:t('Aizdomīgs iesniegums nav pieņemts','Suspicious submission not accepted'),detail:[match.title,match.group,result.name,status.textContent].filter(Boolean).join(' · ')},'quarantine',Date.now());
            return;
        }
        const type = result.kind === 'start' ? (result.repeat ? t('Atkārtots darba sākums!','Repeated start!') : t('Darba sākums','Work started')) :
            result.kind === 'incident' ? t('Incidents','Incident') :
            result.kind === 'permission' ? t('Labošanas pieprasījums','Correction request') :
            result.kind === 'placed' ? t('KP zīmes izvietotas','Control signs placed') :
            result.kind === 'update' ? t('Labots darbs','Updated work') : t('Darbs','Submission');
        const message = result.duplicate ? t('Jau saņemts','Already received') : t('Saņemts','Received');
        const label = [message,type,result.name,Number.isFinite(result.pct) ? result.pct+'%' : ''].filter(Boolean).join(' · ');
        status.textContent = label;
        status.dataset.state = result.duplicate ? 'duplicate' : 'saved';
        progress(0,0);
        if (!result.duplicate) screen.count = (screen.count || 0) + 1;
        const count = $('sc-count');
        if (count) { count.hidden = !screen.count; count.textContent = t('Saņemti','Received') + ': ' + screen.count; }
        flash(result.duplicate ? 'warn' : 'ok',[message,type].join(' · '),[result.name,Number.isFinite(result.pct) ? result.pct+'%' : '',match.title].filter(Boolean).join(' · '));
        const row = document.createElement('li');
        const description = document.createElement('div');
        const detail = document.createElement('small');
        detail.textContent = [match.activity,match.group,match.title].filter(Boolean).join(' · ');
        description.append(label,detail);
        const link = document.createElement('a');
        const request = result.kind === 'incident' || result.kind === 'permission';
        link.className = 'button' + (request ? ' primary' : '');
        link.href = result.href;
        link.textContent = result.kind === 'incident' ? t('Izskatīt incidentu','Review incident') :
            result.kind === 'permission' ? t('Izskatīt pieprasījumu','Review request') : t('Atvērt darbu','Open work');
        row.append(description,link);
        // Incidents and correction requests need the instructor now: a primary action right under the status.
        document.querySelector('#intake-action')?.remove();
        if (request) {
            const action = link.cloneNode(true);
            action.id = 'intake-action';
            action.classList.add('lg', 'mt-s');
            status.after(action);
            // A correction request handed over in person leaves the same notice as a remote one: it waits for a decision.
            // (An incident is announced by the bell itself, which watches the incident counters.)
            if (result.kind === 'permission' && !result.duplicate && !screen.remoteItem) notifyArrival({match, result, at:Date.now(), id:'request:' + (result.permissionId || result.incidentId || Date.now()), remote:false});
            if (screen.manualRun && !result.duplicate) location.assign(result.href);
        }
        log.prepend(row);
        if (log.children.length > 10) log.lastChild.remove();
        screen.refresh();
        if (!result.duplicate) {
            window.dispatchEvent(new Event('route-drive-receipt'));
            try {
                navigator.vibrate?.(60);
                if (screen.audio?.state === 'running' && routeSuite.read('instructor-sound') !== false) {
                    const audio = screen.audio, tone = audio.createOscillator(), gain = audio.createGain();
                    tone.frequency.value = 1046;
                    gain.gain.value = .07;
                    tone.connect(gain); gain.connect(audio.destination);
                    tone.start(); tone.stop(audio.currentTime+.12);
                }
            } catch { /* Optional feedback must not affect a saved receipt. */ }
        }
    }

    // V5.11.0: an 8-character receipt from a participant's message is checked against the works received remotely.
    function receiptLookup(screen,value) {
        const code = String(value || '').trim().replace(/^kv[īi]ts\s*/i, '');
        if (!/^[A-Za-z0-9_-]{8}$/.test(code) || typeof routeData === 'undefined') return false;
        const {t,status} = screen;
        for (const d of routeData.deliveries()) for (const w of d.results) if (String(w.detail?.receipt || '').toLowerCase() === code.toLowerCase()) {
            const href = routeFamily.url('RouteCheck', {activity:d.activity, group:d.group}, d.task) + '&view=review&work=' + encodeURIComponent(w.id);
            status.dataset.state = 'saved';
            status.innerHTML = '';
            status.append(t('Kvīts derīga: darbs saņemts', 'Receipt valid: work received') + ' — ' + (w.name || '') + ' · ' + [d.assignment?.title, routeData.groupName(d.group)].filter(Boolean).join(' · ') + (Number.isFinite(+w.percent) ? ' · ' + w.percent + '%' : '') + ' ');
            const a = document.createElement('a'); a.href = href; a.className = 'button'; a.textContent = t('Atvērt darbu', 'Open work'); status.append(a);
            return true;
        }
        status.dataset.state = 'error';
        status.textContent = t('Ar šo kvīti darbs šajā RouteMaster nav saņemts. Ja dalībnieks to tikko nosūtīja, pagaidi līdz 30 s; citādi lūdz nosūtīt darba saiti.', 'No work with this receipt has been received in this RouteMaster. If it was just sent, wait up to 30 s; otherwise ask for the work link.');
        return true;
    }
    async function process(screen,value,live) {
        if (!live && receiptLookup(screen,value)) return;
        const {t,status} = screen;
        value = value.trim();
        const code = value.startsWith('RCS1:') ? value.split(':',2)[1] : qrSum(value);
        // Keep the last receipt visible while the same phone remains in view.
        if (live && screen.last === code && Date.now() - screen.lastAt < 5000) {
            screen.lastAt = Date.now();
            return;
        }
        if (value.startsWith('RCS1:')) {
            if (value.length > 10000) throw Error();
            if (qrSplitIn.size > 24) qrSplitIn.clear();
            const part = takeSplitPart(value);
            if (!part || part.bad) throw Error();
            if (part.dup) return;
            if (!part.done) {
                status.dataset.state = 'reading';
                status.textContent = t('Saņemtās QR daļas','QR parts received') + ' ' + part.got + '/' + part.n;
                progress(part.got,part.n);
                hint(screen,status.textContent,'live');
                return;
            }
            value = part.value;
            qrSplitDone.clear();
        }
        // V5.9.5: a 5-character short code from RouteWrite (submission, incident, request) is resolved via the
        // Apps Script server. Submission codes are one-time: the resolved text is kept until it has been saved.
        const short = value.toUpperCase().replace(/[\s-]/g, '');
        if (/^[A-HJ-NP-Z2-9]{5}$/.test(short)) {
            if (!(typeof routeShortcode !== 'undefined' && routeShortcode.url)) throw Object.assign(Error(), {userText: t('Īso kodu serveris nav pieejams. Skenē QR vai ielīmē saiti.', 'The short code server is unavailable. Scan the QR or paste the link.')});
            status.dataset.state = 'reading';
            status.textContent = t('Saņem kodu no servera…', 'Fetching the code from the server…');
            let text, offline;
            try { text = await routeShortcode.provider.get(short); }
            catch (e) { offline = e; }
            const before = text ? null : kept().findLast(x => x.code === short);
            if (before) text = before.text;
            trace(text ? 'I' : 'W', 'īsais kods — ' + (before ? 'jau nolasīts, izmanto šajā ierīcē saglabāto saturu' : text ? 'atrasts' : offline ? 'serveris nav sasniedzams' : 'nav atrasts vai beidzies'));
            if (!text && offline) throw Object.assign(Error(), {userText: offline.message, stage:'īsais kods'});
            if (!text) throw Object.assign(Error(), {userText: t('Kods nav atrasts vai tā derīgums beidzies. Iesnieguma kods derīgs 30 min un tikai vienu reizi — lūdz dalībniekam jaunu kodu vai parādīt QR. Dalībnieka darbs paliek viņa ierīcē.', 'Code not found or expired. A submission code is valid 30 min and only once — ask for a new code or the QR. The work stays on the participant’s device.'), stage:'īsais kods'});
            value = text.trim();
            if (!before && handlers.some(h => h.parse(value))) keep(value, {code:short});
        }
        if (/(?:^|#)(?:task|result|receipt|unlock|share)=/.test(value)) {
            status.dataset.state = 'error';
            status.textContent = t('Šis kods nav iesniegums. Lūdz dalībniekam parādīt darba vai pieprasījuma QR.',
                'This is not a submission. Ask the participant to show their submission or request QR.');
            flash('bad',t('Nav iesniegums','Not a submission'),status.textContent);
            return;
        }
        status.dataset.state = 'reading';
        status.textContent = t('Atpazīst kodu…','Reading code…');
        for (const handler of handlers) {
            const token = handler.parse(value);
            if (!token || token.length > 100000) continue;
            screen.token = value;
            flow = String(qrSum(value)).slice(0,5);
            const match = await handler.match(token);
            if (!match) throw fail(staleMatch ? 'task-changed' : 'no-task');
            trace('I', 'aktivitāte un grupa — atrasta, saglabā ' + (match.target === 'start' ? 'RouteMaster' : match.target));
            if (!alive(screen)) throw fail('closed');
            let result;
            try {
                result = screen.remoteItem?.grade && match.target !== 'RouteCheck'
                    ? {kind:'quarantine', name:match.packet?.name || '', trust:{state:'mismatch',reasons:['iesnieguma veids']}}
                    : await handler.accept(match,token,screen);
            } catch (error) {
                // A browser error (an unreachable tool page) carries a number, not one of our causes.
                const cause = typeof error?.code === 'string' ? error.code : '';
                trace('E', 'saglabāšana — neizdevās (' + (cause || 'rīks neapstiprināja') + ')');
                throw Object.assign(cause ? error : fail('save-failed'), {stage:'saglabāšana'});
            }
            trace(result?.kind === 'quarantine' || !result || result.held ? 'W' : 'I', 'saglabāšana — ' + (result?.held ? 'gaida vadītāja lēmumu' : !result ? 'vadītājs nepieņēma' :
                result.kind === 'quarantine' ? 'nav pieņemts, nesakrīt dati' : result.duplicate ? 'jau bija saņemts' : 'saglabāts, ' + (KIND[result.kind] || result.kind)));
            if (!alive(screen) && !screen.remoteItem) return;
            if (result?.held) return {match, held:result};
            if (!result) { status.textContent = t('Darbs nav pieņemts.','Submission declined.'); return {match, declined:true}; }
            screen.last = code;
            screen.lastAt = Date.now();
            if (alive(screen)) report(screen,match,result);
            else if (screen.remoteItem) { const bg = backgroundScreen(); bg.remoteItem = screen.remoteItem; try { report(bg,match,result); } finally { bg.remoteItem = false; } }
            return {match,result};
        }
        throw fail('bad-format');
    }

    // A background round takes a moment now and then. A press on a button waits for it instead of being lost.
    const idle = async (ms = 20000) => { const end = Date.now() + ms; while (busy && Date.now() < end) await new Promise(r => setTimeout(r, 100)); return !busy; };

    async function read(screen,source) {
        if (panel !== screen || (busy && source !== screen.manual)) return;
        const {status,form,t} = screen;
        const button = form.querySelector('button');
        button.disabled = true;
        if (busy && (!await idle() || panel !== screen)) { button.disabled = false; return; }
        busy = true;
        screen.token = '';
        try {
            const value = await source();
            if (panel !== screen) return;
            screen.manualRun = source === screen.manual;
            begin(value, source !== screen.manual ? 'kamera' : form.elements.photo.files[0] ? 'QR attēls' : '');
            settled(screen, await process(screen,value,source !== screen.manual));
            if (source === screen.manual) form.reset();
        } catch (error) {
            trace('W', 'apstājās posmā «' + (error?.stage || 'koda atpazīšana') + '»');
            const stays = holds(screen, error);
            // The page was drawn again meanwhile: the kept work is tried once more in the new form.
            if (error?.code === 'closed') setTimeout(() => { if (panel && panel !== screen) receiveKept(panel); }, 0);
            status.dataset.state = stays ? 'warning' : 'error';
            status.textContent = stays ? (error.code === 'unlinked'
                ? t(`Darbs ir saņemts šajā ierīcē, bet vēl nav pievienots rezultātiem: uzdevums „${error.task.title}”${error.task.group ? ` (grupa „${error.task.group}”)` : ''} ir sākts bez RouteMaster aktivitātes. Zemāk izvēlieties aktivitāti un spiediet «Sasaistīt un saņemt».`,
                    `The work is on this device but not in the results yet: “${error.task.title}”${error.task.group ? ` (group “${error.task.group}”)` : ''} was started without a RouteMaster activity. Choose an activity below and press “Link and receive”.`)
                : reasonText(error.code, t) + ' ' + t('Darbs ir paturēts šajā ierīcē — skatiet «Saņemti, bet vēl nav pabeigti».', 'The work is kept on this device — see “Received, not finished yet”.'))
                : error?.userText || (error?.code && error.code !== 'bad-format' ? reasonText(error.code, t) : t('Neizdevās atrast vai saglabāt darbu. Pārbaudi QR, publicēto uzdevumu un šīs ierīces datus.',
                    'Could not match or save this code. Check the QR, published assignment and data on this device.'));
            if (stays && source === screen.manual) form.reset();
            flash(stays ? 'warn' : 'bad',stays ? t('Paturēts, gaida','Kept, waiting') : t('Neizdevās saņemt','Not received'),status.textContent);
        } finally { busy = false; button.disabled = false; }
    }

    function begin(value, source) {
        flow = '';
        const text = String(value || '').trim();
        trace('I', 'sākta — ' + (source || (/^[A-Z2-9\s-]{5,7}$/i.test(text) ? 'īsais kods' : /^RCS1:/.test(text) ? 'QR daļa' : 'saite')));
    }
    // After a finished run: a saved work leaves the waiting list, a declined or suspicious one stays there with its reason.
    function settled(screen, got) {
        if (!got || !screen.token) return;
        if (got.result && got.result.kind !== 'quarantine') settle(screen.token);
        else keep(screen.token, {reason:got.declined ? 'declined' : 'quarantine', title:got.match?.title || '', group:got.match?.group || ''});
        trace('I', 'pabeigta');
        paintKept();
    }
    // Which failed works are kept: everything from a used-up short code, and any recognised work that could not be saved yet.
    function holds(screen, error) {
        const text = screen.token;
        if (!text) return false;
        const known = kept().some(x => x.text === text && x.state === 'waiting');
        if (!known && !['unlinked','save-failed','closed'].includes(error?.code)) return false;
        keep(text, {state:'waiting', reason:error?.code || 'save-failed', ...(error?.task ? {task:error.task.id, title:String(error.task.title || ''), group:String(error.task.group || ''), name:String(error.packet?.name || '').slice(0,60), kind:String(error.packet?.kind || '')} : {})});
        paintKept();
        return true;
    }

    // «Iesniegumi»: works that are on this device but not in the results yet, each with its reason and the next step.
    function paintKept() {
        const screen = panel;
        if (!screen?.form?.isConnected) return;
        const {t} = screen, list = waiting(), old = $('intake-kept');
        if (!list.length) { old?.remove(); return; }
        const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
        const box = make('section', {id:'intake-kept', className:'card intake-kept'});
        const title = make('h2', {textContent:t('Saņemti, bet vēl nav pabeigti','Received, not finished yet') + ' '}, make('span', {className:'chip bad', textContent:String(list.length)}));
        box.append(title, make('p', {className:'muted', textContent:t('Šie darbi ir droši šajā ierīcē. Rezultātos tie parādīsies, kad pabeigsiet norādīto soli.','These works are safe on this device. They appear in the results once you finish the step shown.')}));
        const master = routeSuite.read('master') || {activities:[], groups:[]};
        const rows = make('ul', {className:'rows'});
        for (const entry of list) {
            const loose = entry.reason === 'unlinked' && entry.task;
            const what = entry.kind === 'incident' ? t('Incidents','Incident') : entry.kind === 'receipt_return' ? t('Labošanas pieprasījums','Correction request') : t('Darbs','Submission');
            const info = make('div', {}, make('strong', {textContent:[what, entry.name].filter(Boolean).join(' · ')}),
                make('small', {textContent:[entry.title, entry.group, new Date(entry.at).toLocaleString(lang(), {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'})].filter(Boolean).join(' · ')}),
                make('p', {className:'kept-why', textContent:reasonText(entry.reason || 'closed', t)}));
            const tools = make('div', {className:'tools'});
            const go = make('button', {type:'button', className:'primary', textContent:loose ? t('Sasaistīt un saņemt','Link and receive') : t('Mēģināt vēlreiz','Try again')});
            if (loose) {
                const select = make('select', {}, make('option', {value:'', textContent:t('Jauna aktivitāte','New activity') + ' «' + (entry.title || t('Klātiene','In person')) + '»'}),
                    ...master.activities.filter(a => !a.archived && a.remote !== true).map(a => make('option', {value:a.id, textContent:a.name})));
                info.append(make('label', {className:'kept-activity', textContent:t('Kurai klātienes aktivitātei pievienot','Add to which in-person activity')}, select));
                go.dataset.intakeLink = entry.id;
                go.onclick = () => linkKept(entry, select.value, go);
            } else { go.dataset.intakeRetry = entry.id; go.onclick = () => receiveKept(panel, entry.id); }
            const drop = make('button', {type:'button', className:'ghost', textContent:t('Noņemt','Remove')});
            drop.onclick = async () => {
                if (!await routeConfirm({title:t('Noņemt šo darbu no ierīces?','Remove this work from the device?'), text:t('Tas netiks pievienots rezultātiem. Dalībnieks savā ierīcē var parādīt darbu vēlreiz.','It will not be added to the results. The participant can show the work again on their device.'), ok:t('Noņemt','Remove'), cancel:t('Paturēt','Keep')})) return;
                writeKept(kept().filter(x => x.id !== entry.id)); paintKept();
            };
            tools.append(go, drop);
            const row = make('li', {}, info, tools);
            row.dataset.kept = entry.id;
            rows.append(row);
        }
        box.append(rows);
        if (old) old.replaceWith(box); else screen.form.closest('section').after(box);
    }

    // The task is linked in RouteCards itself (its own linking code, in a hidden frame), then every waiting work of it is received.
    async function linkKept(entry, activity, button) {
        const screen = panel, {t,status} = screen, frame = document.createElement('iframe');
        button.disabled = true;
        if (busy && (!await idle() || panel !== screen)) { button.disabled = false; return; }
        status.dataset.state = 'reading';
        status.textContent = t('Sasaista uzdevumu ar aktivitāti…','Linking the task to the activity…');
        flow = String(qrSum(entry.text)).slice(0,5);
        frame.hidden = true; frame.title = 'RouteCards';
        let timer;
        try {
            await new Promise((resolve,reject) => {
                frame.onload = resolve; frame.onerror = reject; timer = setTimeout(reject,15000);
                frame.src = 'routecards/?view=data';
                document.body.append(frame);
            });
            await frame.contentWindow.linkCardFromMaster(entry.task, activity);
            trace('I', 'sasaiste ar aktivitāti — izdevās');
        } catch (error) {
            trace('E', 'sasaiste ar aktivitāti — neizdevās');
            status.dataset.state = 'error';
            status.textContent = t('Sasaistīt neizdevās, darbs paliek šajā ierīcē. Aizveriet citas RouteCards cilnes un mēģiniet vēlreiz.','Linking failed; the work stays on this device. Close other RouteCards tabs and try again.') + (error?.message ? ' (' + error.message + ')' : '');
            button.disabled = false;
            return;
        } finally { clearTimeout(timer); frame.remove(); }
        await receiveKept(panel);
    }

    // Tries the kept works again: all that may succeed now (after linking, a reload, new data), or one the leader chose.
    let keptRun = false;
    async function receiveKept(screen, only = '') {
        if (panel !== screen || !screen?.form) return;
        paintKept();
        if (busy || keptRun) { setTimeout(() => receiveKept(panel, only), 300); return; }
        const {status,t} = screen;
        keptRun = true;
        try {
            for (const entry of waiting().filter(x => only ? x.id === only : !['declined','quarantine'].includes(x.reason))) {
                if (panel !== screen || busy) return;
                busy = true;
                try {
                    // Quietly look first: a work that still has nowhere to go must not show an error on every visit.
                    if (!only && !await owner(entry.text).catch(() => null)) continue;
                    screen.manualRun = false; screen.token = '';
                    flow = String(qrSum(entry.text)).slice(0,5);
                    trace('I', 'sākta — šajā ierīcē paturēts darbs');
                    settled(screen, await process(screen, entry.text, false));
                } catch (error) {
                    holds(screen, error);
                    if (panel !== screen) return;
                    status.dataset.state = 'error';
                    status.textContent = reasonText(error?.code || 'save-failed', t);
                } finally { busy = false; }
            }
        } finally { keptRun = false; }
    }

    function stop(message = '') {
        camera?.abort();
        camera = null;
        qrSplitIn.clear();
        qrSplitDone.clear();
        if (!panel) return;
        panel.audio?.close().catch(() => {});
        panel.audio = null;
        panel.wake?.release().catch(() => {});
        panel.wake = null;
        panel.last = '';
        panel.start.hidden = false;
        panel.live.hidden = true;
        document.body.classList.remove('scan-open');
        progress(0,0);
        hint(panel,message);
        if (panel.status.dataset.state === 'reading' && !busy) panel.status.textContent = '';
    }
    function close() { stop(); panel?.live.remove(); panel = null; }

    // V5.9.5 remote submissions: while "Iesniegumi" is open, items in the workspace inboxes are processed exactly
    // like a scanned QR and acknowledged only after they were saved (or were already saved before).
    // V5.12.7: one review record per remote item (ref «box:id»), with the facts that are known and a history.
    function caseNotice(n, type, at, meta = null) {
        if (typeof routeNotices === 'undefined') return false;
        const caseId = routeNotices.recordCase?.({id:n.id,title:n.title,detail:n.detail,group:n.group,type,at,ref:n.ref || '',meta});
        if (caseId === false) return false;
        const id = typeof caseId === 'string' ? caseId : n.id;
        if (routeNotices.add({...n,href:'#inbox/' + encodeURIComponent(id),target:'case:' + id,at}) === null) return false;
        if (panel) panel.refresh();
        return id;
    }
    let remoteTimer = 0, remoteBusy = false, lastTake = null;
    const remoteFailed = new Set(), remoteHeld = new Set(), quarantined = new Set();
    const itemKey = item => item.box.id + ':' + item.id;
    const lang = () => document.documentElement.lang === 'en' ? 'en-GB' : 'lv-LV';
    // What a failure means for the instructor. A server grade on an entry that cannot be read is not proof of forgery.
    function reasonText(code, t, graded = false) {
        return ({
            'no-task': graded ? t('Serveris darbu pieņēma un novērtēja, bet šajā ierīcē nav uzdevuma, ar kuru to atšifrēt (uzdevums dzēsts, aizstāts vai saglabāts citā ierīcē). Tas nav pierādīts viltojums.', 'The server accepted and graded the work, but this device has no assignment to decrypt it (deleted, replaced or kept on another device). This is not proven forgery.')
                : t('Šajā ierīcē nav atrasts uzdevums, kuram ieraksts pieder, vai to nevar atšifrēt.', 'No assignment for this entry on this device, or it cannot be decrypted.'),
            'task-changed': t('Uzdevums šajā ierīcē pēc iesniegšanas ir mainīts, aizstāts vai atslēgts. Darbs paliek serverī.', 'The assignment was changed, replaced or switched off on this device after submission. The work stays on the server.'),
            'bad-format': t('Ieraksts nav darba formātā vai ir bojāts.', 'The entry is not in work format or is damaged.'),
            'bad-packet': t('Datu neatbilstība: atšifrētais ieraksts nav derīgs darbs.', 'Data mismatch: the decrypted entry is not valid work.'),
            'conflict': t('Datu neatbilstība: ieraksts atbilst vairākiem uzdevumiem.', 'Data mismatch: the entry matches several assignments.'),
            'save-failed': t('Darbu neizdevās saglabāt (RouteCheck neatbildēja vai krātuve nav pieejama).', 'The work could not be saved (RouteCheck did not answer or storage is unavailable).'),
            'no-data': t('Šajā pārlūkā nav uzdevuma, kuram darbs pieder. Atver RouteMaster tajā ierīcē un pārlūkā, kur uzdevumu izsniedzi, vai ieslēdz sinhronizāciju.', 'This browser does not have the task this work belongs to. Open RouteMaster on the device and in the browser where you gave out the task, or turn on sync.'),
            'unlinked': t('Uzdevums ir sākts RouteCards bez RouteMaster aktivitātes, tāpēc nav zināms, kurai aktivitātei darbu pievienot.', 'The task was started in RouteCards without a RouteMaster activity, so it is not known which activity the work belongs to.'),
            'declined': t('Jūs šo darbu nepieņēmāt (dalībnieks izvēlējies citu vadītāju).', 'You did not accept this work (the participant chose another instructor).'),
            'quarantine': t('Darba dati nesakrīt, tāpēc tas nav pievienots rezultātiem. Pārbaudiet to ar dalībnieku.', 'The work data does not match, so it is not in the results. Check it with the participant.'),
            'closed': t('Pārbaude tika pārtraukta (lapa aizvērta).', 'The check was interrupted (page closed).')
        })[code] || t('Nezināma kļūda saņemšanā.', 'Unknown reception error.');
    }
    // Who and what an inbox item is, as far as the server's grade and this device's tasks tell (never invented).
    function itemFacts(item) {
        const g = item.grade || null;
        const task = g?.task && typeof routeData !== 'undefined' ? routeData.cards().find(r => r.published?.id === g.task) : null;
        const ctx = task ? routeData.deliveries().find(d => d.task === task.id) : null;
        return {pid:g?.pid || '', activity:ctx ? routeData.activityName(ctx.activity) : '', group:task?.group || (ctx ? routeData.groupName(ctx.group) : ''), card:task?.title || '',
            receipt:/^[A-Za-z0-9_-]{8,}$/.test(item.sha || '') ? item.sha.slice(0, 8) : '', sentAt:+item.at || 0, hint:item.hint || '', graded:!!g, late:!!g?.late};
    }
    // One notification per participant: who, what result, which card / group / activity — and a link to that work.
    function notifyArrival({match,result,at,id,remote = true}) {
        if (typeof routeNotices === 'undefined') return;
        const t = backgroundScreen().t;
        const who = result.name || t('Bez vārda', 'No name'), pct = Number.isFinite(result.pct) ? ' · ' + result.pct + '%' : '';
        const sent = remote && at ? ' · ' + t('nosūtīts', 'sent') + ' ' + new Date(at).toLocaleTimeString(lang(), {hour:'2-digit', minute:'2-digit'}) : '';
        const hm = ms => new Date(ms).toLocaleTimeString(lang(), {hour:'2-digit', minute:'2-digit'});
        if (result.kind === 'start') {
            return routeNotices.add({kind: result.repeat ? 'incident' : 'remote', category:result.repeat ? 'security' : 'start', group:match.group, id:'received:' + id, at, title: (result.repeat ? t('Atkārtots darba sākums', 'Repeated start') : t('Sāka darbu', 'Started')) + ': ' + who,
                detail: [match.title, match.group, match.activity].filter(Boolean).join(' · ') + ' · ' + t('sāka', 'started') + ' ' + hm(result.at) +
                    (result.until ? ' · ' + t('laiks līdz', 'time until') + ' ' + hm(result.until) : ' · ' + t('bez laika limita', 'no time limit')) +
                    (result.repeat ? ' · ' + t('šis vārds jau sāka darbu citā pārlūkā vai ierīcē', 'this name already started in another browser or device') : ''), href: result.href, target: result.id ? 'start:' + result.id : ''});
        }
        const head = result.kind === 'placed' ? t('KP zīmju izvietošana', 'Control signs placed') : result.kind === 'incident' ? t('Incidents', 'Incident') + ': ' + who
            : result.kind === 'permission' ? t('Labošanas pieprasījums', 'Correction request') + ': ' + who
            : (result.kind === 'update' ? t('Labots darbs', 'Updated work') : t('Jauns darbs', 'New work')) + ': ' + who + pct;
        const target = result.kind === 'incident' ? (result.incidentId ? 'incident:' + result.incidentId : 'view:incidents')
            : result.kind === 'permission' ? (result.incidentId || result.permissionId ? 'permission:' + (result.incidentId || result.permissionId) : 'view:permissions')
            : result.submissionId ? 'work:' + result.submissionId : '';
        return routeNotices.add({kind: result.kind === 'incident' || result.kind === 'permission' ? 'incident' : 'remote',
            category:result.kind === 'incident' ? 'incident' : result.kind === 'permission' ? 'review' : 'submission', group:match.group, id:'received:' + id, at, title: head, detail: [match.title, match.group, match.activity].filter(Boolean).join(' · ') + ' · ' + (remote ? t('attālināti', 'remotely') : t('klātienē', 'in person')) + sent, href: result.href, target});
    }
    // V5.12.8: the tools' «entries waiting» notice follows what Master sees on the server: updated in place, or removed
    // when everything was received (or is gone from the server). Entries that already have a review record are not counted.
    function syncPending(all, outcomes) {
        if (typeof routeNotices === 'undefined' || !routeNotices.read().items.some(x => x.id === 'remote-pending')) return;
        const known = new Set(routeNotices.cases().filter(c => c.ref && !c.archived).map(c => c.ref));
        const left = all.filter(item => !outcomes.get(itemKey(item))?.ok && !known.has(itemKey(item)));
        if (!left.length) { routeNotices.remove('remote-pending'); return; }
        const t = backgroundScreen().t;
        routeNotices.update?.('remote-pending', {title:t('Attālināti ieraksti gaida saņemšanu', 'Remote entries waiting') + ': ' + left.length,
            detail:t('pārbaudīts', 'checked') + ' ' + new Date().toLocaleTimeString(lang(), {hour:'2-digit', minute:'2-digit'}) + ' · ' + t('RouteMaster tos saglabā automātiski.', 'RouteMaster saves them automatically.'),
            category:left.every(i => i.hint === 'start') ? 'start' : 'submission'});
    }
    const waitFree = async (ms = 20000) => { const end = Date.now() + ms; while ((remoteBusy || busy) && Date.now() < end) await new Promise(r => setTimeout(r, 200)); return !remoteBusy && !busy; };
    // The server deletes an entry when it is acknowledged, but a browser writes localStorage to the disk only some seconds (at times a minute) later.
    // A browser that is killed in between would lose the work on both sides. So before the acknowledgement the received entry is put on the disk at once
    // (IndexedDB, durability «strict»), and localStorage gets a mark after the saved work. After a start: the mark is there — the work is there too;
    // the mark is missing — the browser lost its last writes, and the entry is received once more. What was deleted on purpose keeps its mark and does not return.
    const netName = 'route-received', markKey = 'route-suite:v1:receive-marks', whose = () => window.routeLicence?.owner?.()?.id || '';
    const marks = () => { try { const v = JSON.parse(localStorage.getItem(markKey)); return Array.isArray(v) ? v : []; } catch { return []; } };
    const net = async job => {
        const db = await new Promise((ok,no) => { const r = indexedDB.open(netName,1); r.onupgradeneeded = () => r.result.createObjectStore('entries',{keyPath:'key'}); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || Error('blocked')); });
        try { return await new Promise((ok,no) => { const tx = db.transaction('entries','readwrite',{durability:'strict'}); let out; job(tx.objectStore('entries'),v => { out = v; }); tx.oncomplete = () => ok(out); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); }
    };
    async function secure(list) {
        if (!list.length) return;
        try { localStorage.setItem(markKey,JSON.stringify([...new Set([...marks(),...list.map(x => x.key)])].slice(-2000))); } catch { /* without a mark the entry is only received once more */ }
        try { const owner = whose(), at = Date.now(); await net(store => { for (const x of list) store.put({...x,owner,at}); }); }
        catch (e) { routeDev.log('W','Saņemto darbu drošības kopija nav ierakstīta: ' + (e?.name || 'kļūda')); }
    }
    // Offered again in every round until it is saved: a work may first wait for the instructor's decision.
    let lost = null;
    async function lostEntries() {
        const known = new Set(marks());
        if (!lost) try {
            const all = await net((store,out) => { store.getAll().onsuccess = e => out(e.target.result); }), old = Date.now() - 36e5;
            const over = all.filter(x => known.has(x.key) && x.at < old); if (over.length) await net(store => { for (const x of over) store.delete(x.key); });
            lost = all.filter(x => !known.has(x.key) && x.owner === whose()); if (lost.length) routeDev.log('W','Pēc pārlūka avārijas atjauno saņemtos ierakstus: ' + lost.length);
        } catch (e) { lost = []; routeDev.log('W','Saņemto darbu drošības kopija nav nolasāma: ' + (e?.name || 'kļūda')); }
        return lost = lost.filter(x => !known.has(x.key));
    }
    // V5.12.7: returns what happened — {status, at, outcomes: Map(itemKey → {status, code, text})}. Never resolves silently.
    async function remoteRound(screen = panel || backgroundScreen(), only = '') {
        if (!only && panel && typeof location !== 'undefined' && location.hash.startsWith('#inbox/')) screen = backgroundScreen();
        const at = Date.now(), outcomes = new Map(), report = status => ({status, at, outcomes});
        if (typeof routeInbox === 'undefined' || !routeInbox.live().length) return report('no-inbox');
        if (navigator.onLine === false) return report('offline');
        if (camera) return report('camera');
        if (remoteBusy || busy) { if (!only || !await waitFree()) return report('busy'); }
        if (!alive(screen)) screen = backgroundScreen();
        remoteBusy = true;
        const {t} = screen;
        try {
            const all = await routeInbox.take();
            for (const x of await lostEntries()) {
                if (x.item) { if (!all.some(item => itemKey(item) === x.key)) all.push(x.item); }
                else if (x.incident) { (all.incidents ||= []); if (!all.incidents.some(i => i.id === x.incident.id)) all.incidents.push(x.incident); }
            }
            const items = all.filter(item => (!only || itemKey(item) === only) && !quarantined.has(itemKey(item)) && !remoteFailed.has(itemKey(item)) && !(screen.background && remoteHeld.has(itemKey(item))));
            lastTake = {at, errors:[...(all.errors || [])], items:all.map(item => ({key:itemKey(item), at:+item.at || 0, hint:item.hint || '', pid:item.grade?.pid || '', graded:!!item.grade}))};
            const clock = new Date().toLocaleTimeString(lang(), {hour:'2-digit', minute:'2-digit'});
            // V5.12.0: the server's incident records (also from the time Master was closed) — shown, then acknowledged.
            if (all.incidents?.length && typeof routeNotices !== 'undefined') {
                const kinds = {
                    'bad-session': t('Nederīga dalībnieka sesija', 'Invalid participant session'), 'change-attempt': t('Mēģinājums mainīt iesniegtās atbildes vai iesniegt vēlreiz', 'Attempt to change submitted answers or submit again'),
                    'item-conflict': t('Darba ID jau pieder citam iesniegumam', 'Work ID already belongs to a submission'), 'result-owner': t('Rezultāts neatbilst dalībnieka sesijai', 'Result does not belong to the participant session'), 'pid-used': t('Dalībnieka ID jau izmantots', 'Participant ID already in use'), 'bad-text': t('Nederīgs šifrētā darba formāts', 'Invalid encrypted work format'),
                    'bad-answers': t('Bojāts vai viltots iesniegums', 'Damaged or forged submission'), 'late': t('Iesniegts pēc darba laika (bez kopsavilkuma)', 'Submitted after the work time (no summary)'),
                    'deadline-start': t('Mēģinājums sākt pēc saites termiņa', 'Attempt to start after the link expired'), 'session-repeat': t('Atkārtota darba sākšana tam pašam mēģinājumam', 'Repeated start of the same attempt'),
                    'seats-full': t('Mēģinājums sākt, kad visas vietas aizņemtas', 'Attempt to start when all seats are taken'), 'bad-code': t('Nederīgs individuālās saites kods', 'Invalid individual link code'),
                    'access-not-ready': t('Uzdevuma piekļuve nav reģistrēta V9', 'Assignment access is not registered on V9'), 'access-mode': t('Saite neatbilst piekļuves veidam', 'Link does not match access mode'), 'code-required': t('Trūkst individuālās saites koda', 'Missing individual link code'),
                    'code-used': t('Individuālā saite jau izmantota', 'Individual link already used'), 'revoked-submit': t('Iesniegums anulētā sesijā', 'Submission in a revoked session'),
                    'old-api': t('Vecās vērtēšanas pieprasījums (vairs netiek vērtēts)', 'Old grading request (no longer graded)')
                };
                const byBox = new Map();
                for (const x of all.incidents) {
                    const when = new Date(x.last || x.at).toLocaleString(lang(), {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
                    const task = typeof routeData !== 'undefined' ? routeData.cards().find(r => r.published?.id === x.task || r.id === x.task) : null;
                    const recorded = caseNotice({kind:'incident', category:'security', group:task?.group, id:'srv:' + x.id, title:t('Aizdomīgi attālināti ieraksti', 'Suspicious remote entries') + ': ' + (kinds[x.type] || x.type) + (x.count > 1 ? ' ×' + x.count : ''),
                        detail:[when, task ? [task.title, task.group].filter(Boolean).join(' · ') : '', x.pid ? t('dalībnieka ID (nepārbaudīts) ', 'participant ID (unverified) ') + x.pid : t('ID nav zināms', 'ID unknown'), x.att ? t('mēģinājums ', 'attempt ') + String(x.att).slice(0, 6) : '',
                            x.rejected ? t('serveris noraidīja', 'refused by the server') : '', x.summary ? t('kopsavilkums izsniegts', 'summary given') : t('kopsavilkums nav izsniegts', 'no summary given')].filter(Boolean).join(' · ')}, 'security', x.last || x.at,
                        {pid:x.pid || '', card:task?.title || '', group:task?.group || '', problem:kinds[x.type] || x.type, status:x.rejected ? t('serveris noraidīja', 'refused by the server') : t('reģistrēts serverī', 'recorded on the server'), action:t('Izvērtējiet notikumu; servera pierādījumi netiek dzēsti.', 'Assess the event; server evidence is not deleted.')});
                    if (recorded) (byBox.get(x.box) || byBox.set(x.box, []).get(x.box)).push(x.id);
                }
                await secure([...byBox.values()].flat().map(id => ({key:'srv:' + id, incident:all.incidents.find(x => x.id === id)})));
                for (const [box, ids] of byBox) await routeInbox.ack(box, [], ids);
            }
            if (only && !items.length) {
                // The entry is not on the server any more (received elsewhere, cleaned up) or the inbox could not be read.
                const [boxId] = only.split(':');
                const status = all.failedBoxes?.includes(boxId) ? 'server' : !routeInbox.live().some(b => b.id === boxId) ? 'expired' : 'not-found';
                outcomes.set(only, {status, text:status === 'server' ? t('Serveris nav sasniedzams vai neatbildēja.', 'The server is unreachable or did not answer.')
                    : status === 'expired' ? t('Iesūtnes derīguma termiņš ir beidzies; ieraksts serverī vairs nav pieejams.', 'The inbox has expired; the entry is no longer available on the server.')
                    : t('Serverī šī ieraksta vairs nav (iespējams, saņemts citā ierīcē vai dzēsts pēc termiņa).', 'The entry is no longer on the server (received on another device or removed after expiry).')});
            }
            if (!items.length) {
                if (!all.errors?.length) syncPending(all, outcomes);
                if (screen.remote) screen.remote.textContent = all.errors?.length && all.errors.length >= routeInbox.live().length
                    ? t('Attālinātos darbus neizdevās pārbaudīt', 'Remote work could not be checked') + ' (' + clock + '). ' + t('QR un īsie kodi darbojas.', 'QR and short codes still work.')
                    : t('Attālinātie darbi: jaunu nav · pārbaudīts', 'Remote work: nothing new · checked') + ' ' + clock + t(' (ik pēc 30 s visās RouteMaster lapās).', ' (every 30 s on all RouteMaster pages).');
                return report(all.errors?.length && all.errors.length >= routeInbox.live().length ? 'server' : 'ok');
            }
            const done = new Map();
            let saved = 0, failed = 0, starts = 0, requests = 0;
            for (const item of items) {
                const key = itemKey(item), facts = itemFacts(item);
                if (!alive(screen)) screen = backgroundScreen();
                busy = true;
                try {
                    screen.manualRun = false;
                    screen.remoteItem = item;
                    let got;
                    begin('', 'attālināti');
                    try { got = await process(screen, item.text, false); } finally { screen.remoteItem = false; }
                    if (screen.status.dataset.state === 'error') throw fail('save-failed');
                    // Waiting for the instructor's decision or declined: never acknowledged, so nothing is lost.
                    if (got?.held || got?.declined || !got) {
                        remoteHeld.add(key);
                        if (got?.declined) remoteFailed.add(key);
                        outcomes.set(key, got?.held ? {status:'held', text:t('Gaida jūsu lēmumu: dalībnieks izvēlējies citu vadītāju.', 'Waiting for your decision: the participant chose another instructor.')}
                            : {status:'declined', text:t('Darbs netika pieņemts; tas paliek serverī.', 'The work was not accepted; it stays on the server.')});
                        if (got?.held && typeof routeNotices !== 'undefined') caseNotice({kind:'incident', category:'review', group:got.match?.group, id:'held:' + key, ref:key,
                            title:t('Darbs gaida tavu lēmumu', 'Work waits for your decision') + ': ' + (got.held.name || t('Bez vārda', 'No name')),
                            detail:[got.match?.title, got.match?.group].filter(Boolean).join(' · ') + ' · ' + t('dalībnieks izvēlējies vadītāju', 'participant chose the instructor') + ' «' + got.held.ins + '». ' + t('Atver «Iesniegumi», lai pieņemtu.', 'Open «Submissions» to accept.')}, 'held', item.at,
                            {...facts, name:got.held.name || '', activity:got.match?.activity || facts.activity, group:got.match?.group || facts.group, card:got.match?.title || facts.card, status:t('gaida lēmumu', 'awaiting decision'), problem:t('Izvēlēts cits vadītājs', 'Another instructor selected') + ' «' + got.held.ins + '»', action:t('Atveriet ierakstu un pieņemiet vai noraidiet darbu.', 'Open the entry and accept or decline the work.')});
                        continue;
                    }
                    remoteHeld.delete(key);
                    if (typeof routeNotices !== 'undefined') routeNotices.remove('held:' + key);
                    // V5.12.4: fail closed; do not acknowledge quarantined packets.
                    if (got?.result?.kind === 'quarantine') {
                        quarantined.add(key);
                        remoteHeld.add(key);
                        const reasons = got.result.trust?.reasons || [];
                        const text = got.result.trust?.state === 'unverified' ? t('Nav derīga servera apstiprinājuma (servera sesija)', 'No valid server confirmation (server session)') : t('Datu neatbilstība', 'Data mismatch') + ': ' + reasons.join(', ');
                        outcomes.set(key, {status:'quarantine', text});
                        if (typeof routeNotices !== 'undefined') caseNotice({kind:'incident', category:'security', group:got.match?.group, id:'quarantine:' + key, ref:key,
                            title:t('Aizdomīgs iesniegums nav pieņemts','Suspicious submission not accepted'),
                            detail:[got.result.name, got.match?.title, got.match?.group, reasons.join(', '), t('Ieraksts paliek serverī; nav gala vērtējuma','Entry remains on server; no final grade')].filter(Boolean).join(' · ')}, 'quarantine', item.at,
                            {...facts, name:got.result.name || '', activity:got.match?.activity || facts.activity, group:got.match?.group || facts.group, card:got.match?.title || facts.card, status:t('karantīnā', 'quarantined'), problem:text, action:t('Nesaskaņots darbs netiek iekļauts rezultātos. Pārbaudiet ar dalībnieku; pierādījumi paliek serverī.', 'The work is kept out of results. Check with the participant; evidence stays on the server.')});
                        continue;
                    }
                    if (got?.result) {
                        const noticed = notifyArrival({...got, at:item.at, id:key});
                        trace(noticed === null ? 'E' : 'I', 'paziņojums — ' + (noticed === null ? 'neizdevās saglabāt' : 'izveidots'));
                        if (noticed === null) throw Object.assign(fail('save-failed'), {stage:'paziņojums'});
                    }
                    if (typeof routeNotices !== 'undefined') { routeNotices.archiveCase?.('held:' + key); routeNotices.archiveCase?.('failed:' + key); routeNotices.archiveCase?.('quarantine:' + key); }
                    // Protect mixed-version tabs too: the old importer may return a work without trust.
                    if (got?.match?.target !== 'RouteGo' && (!item.grade && ['submission','new','update','work'].includes(got?.result?.kind)) || got?.result?.mismatch?.length) { // RouteGo rezultātu serveris nevērtē: kodus pārbauda vadītāja ierīce.
                        if (typeof routeNotices !== 'undefined') routeNotices.add({kind:'incident', category:'security', group:got.match?.group, id:'unverified:' + key, ref:key,
                            title:t('Attālināts darbs bez derīga servera apstiprinājuma','Remote work without valid server confirmation'),
                            detail:t('Pārbaudiet pirms gala vērtējuma.','Investigate before final grading.'), href:got.result.href || '#inbox', target:got.result.submissionId ? 'work:' + got.result.submissionId : ''});
                    }
                    // V5.12.8: a work start, an incident or a request is not «submitted work» (texts and counters).
                    const kind = got?.result?.kind;
                    outcomes.set(key, got?.result?.duplicate ? {status:'duplicate', text:t('Šis ieraksts jau bija saņemts un saglabāts.', 'This entry had already been received and saved.'), ok:true}
                        : kind === 'start' ? {status:'saved', text:t('Darba sākums saņemts.', 'Work start received.'), ok:true}
                        : kind === 'incident' || kind === 'permission' ? {status:'saved', text:t('Saņemts un saglabāts izskatīšanai.', 'Received and saved for review.'), ok:true}
                        : {status:'saved', text:t('Saņemts un saglabāts rezultātos.', 'Received and saved in results.'), ok:true});
                    (done.get(item.box) || done.set(item.box, []).get(item.box)).push(item.id);
                    if (kind === 'start') starts++; else if (kind === 'incident' || kind === 'permission') requests++; else saved++;
                    if (panel) panel.refresh();
                } catch (error) {
                    if (!alive(screen)) continue;
                    remoteFailed.add(key); failed++;
                    trace('W', 'apstājās posmā «' + (error?.stage || 'koda atpazīšana') + '», ieraksts paliek serverī');
                    const code = error?.code || 'save-failed', text = reasonText(code, t, !!item.grade);
                    // Data that does not fit (conflict, broken packet) is a security matter; a missing task is a reception error.
                    const security = ['conflict','bad-packet'].includes(code);
                    outcomes.set(key, {status:security ? 'mismatch' : code, code, text});
                    caseNotice({kind:'error', category:security ? 'security' : 'error', group:facts.group, id:'failed:' + key, ref:key,
                        title:security ? t('Datu neatbilstība attālinātā ierakstā','Data mismatch in a remote entry') : t('Saņemšanas kļūda','Reception error') + (item.grade?.pid ? ': ID ' + item.grade.pid : ''),
                        detail:[facts.card, facts.group, text, t('Ieraksts paliek serverī.','The entry stays on the server.')].filter(Boolean).join(' · ')}, security ? 'quarantine' : 'failed', item.at,
                        {...facts, status:security ? t('karantīnā', 'quarantined') : t('nav saņemts', 'not received'), problem:text, code,
                            action:code === 'no-task' || code === 'task-changed' ? t('Atveriet šo ierīci ar uzdevumu (vai ielādējiet sinhronizāciju) un spiediet «Pārbaudīt vēlreiz».', 'Use the device with the assignment (or sync it) and press «Retry».')
                                : security ? t('Neiekļaujiet rezultātos; izvērtējiet ar dalībnieku.', 'Keep out of results; assess with the participant.') : t('Spiediet «Pārbaudīt vēlreiz»; ja atkārtojas, lūdziet dalībniekam darba saiti.', 'Press «Retry»; if it repeats, ask the participant for the work link.')});
                }
                finally { busy = false; }
            }
            // V5.11.3: notices first, then acknowledgement — leaving the page while acknowledging must not lose a notice.
            await secure(items.filter(item => done.get(item.box)?.includes(item.id)).map(item => ({key:itemKey(item), item})));
            for (const [box, ids] of done) await routeInbox.ack(box, ids);
            // What was saved now is no longer «waiting on the server».
            if (lastTake) lastTake.items = lastTake.items.filter(i => !outcomes.get(i.key)?.ok);
            syncPending(all, outcomes);
            if (screen.remote) screen.remote.textContent = t('Attālināti saņemti darbi', 'Remote work received') + ': ' + saved +
                (starts ? ' · ' + t('darba sākumi', 'work starts') + ': ' + starts : '') + (requests ? ' · ' + t('incidenti un pieprasījumi', 'incidents and requests') + ': ' + requests : '') +
                (failed ? ' · ' + t('neizdevās saglabāt', 'could not be saved') + ': ' + failed + ' — ' + t('tie paliek serverī; skatiet «Gaida izskatīšanu».', 'they stay on the server; see «Awaiting review».') : '');
            if (saved) routeDev.log('I', 'Attālināti saņemti darbi: ' + saved);
            if (starts || requests) routeDev.log('I', 'Attālināti saņemti darba sākumi: ' + starts + ', incidenti/pieprasījumi: ' + requests);
            if (failed) routeDev.log('W', 'Attālināti ieraksti nav saņemti: ' + failed, [...outcomes.values()].filter(x => !x.ok).map(x => x.status).join(', '));
            return report('ok');
        } catch (error) {
            if (screen.remote) screen.remote.textContent = t('Attālinātos darbus šobrīd nevar pārbaudīt. QR un īsie kodi darbojas.', 'Remote work cannot be checked right now. QR and short codes still work.');
            return report(navigator.onLine === false ? 'offline' : 'server');
        } finally { remoteBusy = false; }
    }
    // «Pārbaudīt vēlreiz» for one review record: waits for a background round instead of skipping, takes the
    // cross-tab lock, and returns a structured outcome that is kept with the record.
    async function retry(caseId) {
        const t = backgroundScreen().t;
        const c = typeof routeNotices !== 'undefined' ? routeNotices.cases().find(x => x.id === caseId) : null;
        const key = c?.ref || String(caseId).split(':').slice(1).join(':');
        const word = {offline:t('Nav interneta savienojuma.', 'No internet connection.'), server:t('Serveris nav sasniedzams vai neatbildēja.', 'The server is unreachable or did not answer.'),
            busy:t('Notiek cita pārbaude; mēģiniet pēc brīža.', 'Another check is running; try again shortly.'), camera:t('Aizveriet kameru un mēģiniet vēlreiz.', 'Close the camera and try again.'),
            'no-inbox':t('Šajā ierīcē nav aktīvas iesūtnes.', 'No active inbox on this device.')};
        // Released only inside the lock and after a round of this tab (browsers without Web Locks): a background round
        // already running must not take the entry before this check does.
        const run = async () => { await waitFree(); for (const set of [remoteFailed,remoteHeld,quarantined]) set.delete(key); return remoteRound(panel || backgroundScreen(), key); };
        const out = navigator.locks?.request ? await navigator.locks.request('route-remote-round', run).catch(() => run()) : await run();
        const one = out?.outcomes?.get(key) || {status:out?.status || 'unknown', text:word[out?.status] || t('Pārbaudi neizdevās pabeigt.', 'The check could not be completed.')};
        if (c) routeNotices.checkCase?.(c.id, {status:one.status, text:one.text, ok:!!one.ok});
        routeDev.log(one.ok ? 'I' : 'W', 'Atkārtota pārbaude: ' + one.status, String(caseId).slice(0, 24));
        return one;
    }
    async function start(screen) {
        if (camera || panel !== screen) return;
        const {t,start,live,video} = screen;
        const controller = camera = new AbortController();
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (Audio && routeSuite.read('instructor-sound') !== false) {
            try { screen.audio = new Audio(); screen.audio.resume().catch(() => {}); } catch { }
        }
        const ready = t('Ietver visu dalībnieka QR rāmī','Fit the participant’s whole QR inside the frame');
        start.hidden = true;
        live.hidden = false;
        document.body.classList.add('scan-open');
        live.querySelector('#scan-stop').focus();
        hint(screen,t('Ieslēdz kameru…','Starting camera…'));
        const torch = $('sc-torch');
        torch.hidden = true;
        try {
            const handle = await startScanner(video, async value => {
                if (camera !== controller) return;
                hint(screen,ready,'live');
                await read(screen,() => value);
            }, {
                signal:controller.signal,
                onEnd:() => { if (camera === controller) stop(t('Kamera apturēta. Ieslēdz to vēlreiz.','Camera stopped. Start it again.')); },
                onUnread:() => { hint(screen,t('Ietver visu QR un tā baltās malas rāmī. Pamēģini attālināt kameru un novērst atspīdumu.','Fit the whole QR code and white border inside the frame. Move the camera back and reduce glare.'),'live'); }
            });
            if (camera !== controller) return;
            hint(screen,ready,'live');
            try { torch.hidden = !handle?.track?.getCapabilities?.().torch; } catch { }
            torch.onclick = async () => {
                try { const on = torch.getAttribute('aria-pressed') !== 'true'; await handle.track.applyConstraints({advanced:[{torch:on}]}); torch.setAttribute('aria-pressed',on); } catch { }
            };
            try { const wake = await navigator.wakeLock?.request('screen'); if (camera === controller) screen.wake = wake; else await wake?.release(); } catch { }
        } catch (error) {
            if (camera === controller) stop(error.message.replace('„Atsākt”','„Sākt skenēšanu”'));
        }
    }
    function mount(t,refresh) {
        const el = id => document.getElementById(id);
        const form = el('intake');
        // The overlay lives on body like RouteCheck, outside card styles.
        document.querySelectorAll('body > #scan-live').forEach(x => x.remove());
        document.body.append(el('scan-live'));
        const screen = panel = {t,refresh,form,status:el('intake-status'),log:el('scan-log'),
            start:el('scan-start'),live:el('scan-live'),hint:el('camera-status'),video:el('scan-video')};
        screen.start.onclick = () => start(screen);
        form.elements.code?.addEventListener('input', event => paintCode(event.target));
        form.elements.photo?.addEventListener('change', event => {
            if (!event.target.files[0]) return;
            screen.status.dataset.state = '';
            screen.status.textContent = t('Attēls izvēlēts. Spiediet «Saņemt», lai to nolasītu.','Image chosen. Press “Receive” to read it.');
        });
        if (typeof routeInbox !== 'undefined' && routeInbox.live().length) {
            screen.remote = document.createElement('p');
            screen.remote.className = 'hint';
            screen.remote.id = 'remote-status';
            screen.remote.textContent = t('Pārbauda attālināti iesūtītos darbus…', 'Checking remotely submitted work…');
            screen.status.after(screen.remote);
            setTimeout(remoteTick, 300);
        }
        el('scan-stop').onclick = () => stop();
        screen.manual = async () => {
            const input = form.elements.code.value.trim();
            const file = form.elements.photo.files[0];
            if (!!input === !!file) throw Error();
            if (!file) return input;
            const detect = await makeDetector();
            const bitmap = await createImageBitmap(file);
            try { return await detect(bitmap); } finally { bitmap.close(); }
        };
        setTimeout(() => receiveKept(screen), 0);
    }
    // Capitals and wide letters suit a short code. A full link is shown exactly as it is.
    const paintCode = field => field.classList.toggle('is-link', field.value.trim().length > 8);
    // The task was linked, or data arrived, in another tab.
    addEventListener('storage', event => { if (event.key === KEPT) paintKept(); else if (/^route-suite:v1:(master$|assignment:)/.test(event.key || '') && panel && waiting().length) setTimeout(() => receiveKept(panel), 500); });
    // One timer for the whole page: every 30 s (and when the tab returns or goes online) take remote work.
    // Several RouteMaster tabs: only one takes remote work at a time (Web Locks), the others skip that round.
    const remoteTick = () => navigator.locks?.request ? navigator.locks.request('route-remote-round', {ifAvailable:true}, lock => lock ? remoteRound() : null).catch(() => {}) : remoteRound();
    remoteTimer = setInterval(remoteTick, 30000);
    addEventListener('online', remoteTick);
    document.addEventListener('visibilitychange', remoteTick);
    setTimeout(remoteTick, 2500);
    addEventListener('pagehide',close);
    addEventListener('keydown',e => { if (e.key === 'Escape' && camera) stop(); });
    document.addEventListener('visibilitychange',() => { if (document.hidden && camera) stop(); });
    return {mount,close,remote:() => remoteRound(),retry,snapshot:() => lastTake,reasonText,active:()=>!!camera || busy,busy:()=>remoteBusy || busy,receive:form => { if (panel?.form === form) return read(panel,panel.manual); }};
})();

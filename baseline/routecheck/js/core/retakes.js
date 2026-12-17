// Pārkārtošanas dalībnieki un iepriekšējie vērtējumi glabājas nodarbību vadītāja kartītē.
const retakeNameKey = value => String(value || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('lv');
const retakeKey = person => JSON.stringify([retakeNameKey(person.name), retakeNameKey(person.group), retakeNameKey(person.school)]);
function retakeParticipant(retake, person) {
    const key = retakeKey(person);
    return retake.participants.find(p => retakeKey(p) === key)
        || retake.participants.find(p => (!p.group || retakeNameKey(p.group) === retakeNameKey(person.group))
            && (!p.school || retakeNameKey(p.school) === retakeNameKey(person.school))
            && retakeNameKey(p.name) === retakeNameKey(person.name));
}
function retakePerson(name, group, school) {
    name = String(name || '').trim().slice(0, 120);
    group = String(group || '').trim().slice(0, 60);
    if (name.length < 3 || !/\p{L}{2}/u.test(name)) throw Error('Ieraksti izglītojamā vārdu un uzvārdu.');
    if (!group) throw Error('Ieraksti izglītojamā kursu vai grupu.');
    return { name, group, school: String(school || '').trim().slice(0, 100) };
}
// Izmanto esošo pārkārtojuma saiti arī vecām kopijām un importētiem uzdevumiem.
function retakeGroup(record) {
    const seen = new Set();
    let group = record;
    while (group?.retake) {
        if (seen.has(group.id)) return record;
        seen.add(group.id);
        const source = Object.hasOwn(workspace.tasks, group.retake.source) && workspace.tasks[group.retake.source];
        if (!source) break;
        group = source;
    }
    return group;
}
function groupRetakes(record) {
    if (!record) return [];
    return sortedTasks().filter(r => r.retake && r.id !== record.id && retakeGroup(r) === record).reverse();
}
const hasRetakes = record => Object.values(workspace.tasks).some(r => r.id !== record.id && r.retake?.source === record.id);
async function createRetake(ids, extra) {
    const source = workspace.activeId;
    const participants = subs.filter(s => ids.has(s.id)).map(s => {
        const pct = assess(s).pct;
        return { name: s.name, group: s.group || group, school: s.school || '', previous: { id: s.id, pct, mark: markOf(pct) } };
    });
    for (const person of extra) participants.push(retakePerson(person.name, person.group, person.school));
    if (!participants.length) throw Error('Atzīmē vai pievieno vismaz vienu izglītojamo.');
    const seen = new Set();
    for (const person of participants) {
        const key = retakeKey(person);
        if (seen.has(key)) throw Error('Izvēlies vienu ierakstu izglītojamajam „' + person.name + '” šajā grupā.');
        seen.add(key);
    }
    validateRefs();
    const groups = new Set(participants.map(p => p.group));
    const schools = new Set(participants.map(p => p.school));
    captureActive();
    const previous = workspace.tasks[source], record = copyCardSettings(previous, newRecord());
    Object.assign(record, {
        title: retakeGroup(previous).title.slice(0, 104) + uiText(' (pārkārtošana)'),
        group: groups.size === 1 ? participants[0].group : '',
        school: schools.size === 1 ? participants[0].school : '',
        retake: { source, participants }
    });
    delete record.cfg.plan;
    workspace.tasks[record.id] = record;
    await activate(record.id);
    logCardDiagnostic('task', 'retake_created', record, { sourceCardId: source });
    await publish(true);
}

function checkRetakeSubmission(fresh, index) {
    const retake = activeRecord()?.retake;
    if (!retake) return;
    const participant = retakeParticipant(retake, fresh);
    if (!participant) throw Error('Šis izglītojamais un grupa nav pārkārtošanas sarakstā. Pārbaudi vārdu, grupu, skolu un uzdevuma QR.');
    if (index >= 0 && retakeParticipant(retake, subs[index]) !== participant) {
        throw Error('Šis pārkārtošanas mēģinājums jau ir saņemts citam izglītojamajam.');
    }
    if (subs.some((s, i) => i !== index && retakeParticipant(retake, s) === participant)) {
        throw Error('Šim izglītojamajam jau ir saņemts pārkārtošanas darbs.');
    }
}

// Sasaista mēģinājumus pēc saglabātā iepriekšējā darba ID un dalībnieka.
function relatedRetakeWorks(record, work) {
    const related = [{ record, work }];
    const visited = new Map([[record.id, new Set([work.id])]]);
    const add = (record, work) => {
        if (!work || visited.get(record.id)?.has(work.id)) return null;
        if (!visited.has(record.id)) visited.set(record.id, new Set());
        visited.get(record.id).add(work.id);
        return { record, work };
    };
    let first = related[0];
    while (first.record.retake) {
        const { retake } = first.record;
        const source = workspace.tasks[retake.source];
        const previousId = retakeParticipant(retake, first.work)?.previous?.id;
        const previous = source && add(source, source.subs?.find(s => s.id === previousId));
        if (!previous) break;
        related.unshift(previous);
        first = previous;
    }
    const retakes = Object.values(workspace.tasks).filter(r => r.retake);
    for (const previous of related) {
        for (const record of retakes) {
            if (record.retake.source !== previous.record.id) continue;
            const next = record.subs?.find(s => retakeParticipant(record.retake, s)?.previous?.id === previous.work.id);
            const item = add(record, next);
            if (item) related.push(item);
        }
    }
    const [original, ...repeated] = related;
    repeated.sort((a, b) => (a.record.created || 0) - (b.record.created || 0) || a.record.id.localeCompare(b.record.id));
    return [original, ...repeated];
}

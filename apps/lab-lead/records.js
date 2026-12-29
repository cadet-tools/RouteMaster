// RouteLab vadītāja ierakstu pārbaude pilnai kopijai un Google Drive sinhronizācijai. Būve to ieliek pirms backup.js (scripts/lab-build.mjs).
const routeLabRecords = (() => {
    const ID = /^[\w-]{1,60}$/, KEY = /^lab-lead:(?:(?:task|results):[\w-]{1,60}|profiles|desk)$/;
    function validate(id, item, size) {
        const bad = () => { throw Error(); }, [, type, task] = id.split(':'); if (size > 3e6) bad();
        if (type === 'task') { if (item?.task?.kind !== 'lab.task' || item.task.id !== task || typeof item.keys?.encPriv?.d !== 'string' || !item.task.rules || item.answers !== null && !Array.isArray(item.answers)) bad(); }
        else if (type === 'results') { if (item?.task !== task || !Array.isArray(item.entries) || item.entries.some(e => typeof e?.digest !== 'string' || e.result?.kind !== 'lab.result' || !Array.isArray(e.result.answers))) bad(); }
        else if (type === 'profiles') { if (!Array.isArray(item) || item.length > 100 || item.some(p => !ID.test(p?.id || '') || typeof p.name !== 'string' || !p.rules)) bad(); }
        else if (!Array.isArray(item?.grants) || item.grants.some(g => !ID.test(g?.id || '') || typeof g.code !== 'string')) bad();
    }
    return { test: id => KEY.test(id), validate };
})();
if (typeof module !== 'undefined') module.exports = routeLabRecords;

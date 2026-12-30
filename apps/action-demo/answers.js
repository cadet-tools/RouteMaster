// Demonstrācijas uzdevumu atbildes un vērtēšana. Tikai vadītāja lapām: dalībnieka lapa un tās bezsaistes krātuve šo failu nesatur.
const routeActionAnswers = (demo => {
    const RIGHT = { 'demo-scale': { value: 900, within: 10 }, 'demo-north': { value: '1' }, 'demo-first-aid': { value: '1,2,0' } };
    // Atbilde uz ekrāna: izvēles numuru pārvērš tekstā.
    function show(task, answer, en) {
        const name = i => task.options[+i]?.[en ? 1 : 0] ?? '?';
        return !answer ? '' : task.type === 'choice' ? name(answer) : task.type === 'sequence' ? answer.split(',').map(name).join(' → ') : answer + (task.unit ? ' ' + task.unit : '');
    }
    /** Vērtē pēdējo atbildi. state: ok, wrong, review (jāvērtē vadītājam), done (tikai dalībnieka apstiprinājums), open, skipped, unknown. */
    function grade(entries, review) {
        const last = entries.at(-1), task = last && demo.find(last.id, last.revision);
        if (!last) return { state: 'open', points: 0, max: 0, task: null, last: null };
        if (!task) return { state: 'unknown', points: 0, max: 0, task, last };
        const out = (state, points) => ({ state, points, max: task.points, task, last, late: task.limitSec > 0 && last.startedSec !== undefined && last.elapsedSec - last.startedSec > task.limitSec });
        if (last.status !== 'answered') return out(last.status, 0);
        if (Number.isInteger(review)) return out(review > 0 ? 'ok' : 'wrong', Math.min(review, task.points));
        const right = RIGHT[task.id];
        if (right) { const good = right.within === undefined ? last.answer === right.value : Math.abs(Number(last.answer) - right.value) <= right.within && last.answer !== ''; return out(good ? 'ok' : 'wrong', good ? task.points : 0); }
        return task.type === 'confirm' ? out('done', task.points) : out('review', 0);
    }
    return { grade, show };
})(typeof routeActionDemo !== 'undefined' ? routeActionDemo : require('./tasks.js'));
if (typeof module !== 'undefined') module.exports = routeActionAnswers;

// DEMONSTRĀCIJAS praktiskie uzdevumi RoutePlay un RouteAction saskarnes pārbaudei. Tas nav RouteAction: redaktora un bibliotēkas te nav.
// Pieraksts ir docs/ROUTE-DATA-CONTRACTS.md, «Darbība» (`action.task`). Distancē un dalībnieka uzdevumā ir tikai atsauce {id, revision}.
// Pareizās atbildes ir atsevišķā failā `answers.js`, ko dalībnieka lapā neielādē.
const routeActionDemo = (() => {
    const make = (id, type, points, title, prompt, more = {}) => ({ kind: 'action.task', version: 1, id: 'demo-' + id, revision: 1, demo: true, type, points, title, prompt, maxAttempts: 1, limitSec: 0, gradeAt: 'instructor', ...more });
    const list = [
        make('scale', 'number', 5, ['Attālums kartē', 'Distance on the map'], ['Kartes mērogs ir 1:25 000. Kartē starp diviem punktiem ir 36 mm. Cik metru tas ir dabā?', 'The map scale is 1:25 000. Two points are 36 mm apart on the map. How many metres is it on the ground?'], { unit: 'm', maxAttempts: 2 }),
        make('north', 'choice', 3, ['Ziemeļu puse', 'Finding north'], ['Kurš virziens ir pretējs azimutam 60°?', 'Which azimuth is opposite to 60°?'], { options: [['120°', '120°'], ['240°', '240°'], ['300°', '300°']] }),
        make('first-aid', 'sequence', 4, ['Rīcība negadījumā', 'Acting in an accident'], ['Sakārtojiet darbības pareizā secībā.', 'Put the actions in the right order.'], { options: [['Izsaukt palīdzību', 'Call for help'], ['Pārliecināties, vai vieta ir droša', 'Make sure the place is safe'], ['Pārbaudīt, vai cietušais reaģē', 'Check whether the person responds']], limitSec: 120 }),
        make('describe', 'text', 2, ['Apraksts', 'Description'], ['Ar pāris vārdiem aprakstiet, ko redzat ziemeļu virzienā.', 'Describe in a few words what you see to the north.']),
        make('orient', 'confirm', 1, ['Kartes orientēšana', 'Orienting the map'], ['Orientējiet karti pret ziemeļiem un atrodiet savu vietu.', 'Orient the map to the north and find your position.']),
        make('knot', 'inspect', 5, ['Mezgls', 'Knot'], ['Sasieniet astotnieka mezglu un parādiet to vadītājam.', 'Tie a figure-eight knot and show it to the instructor.'])
    ];
    const find = (id, revision) => list.find(x => x.id === id && x.revision === revision) || null;
    return { list, find };
})();
if (typeof module !== 'undefined') module.exports = routeActionDemo;

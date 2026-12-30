// Apzīmējumu treniņi no kopīgās bibliotēkas (symbols.js, docs/LEARNING-SYMBOLS.md). Sistēma, izdevums un grupas ir parametri, tāpēc jaunai
// sistēmai šeit nekas nav jāraksta. Uzdevumā ir konkrēta versija un zīmju ID, lai vecs uzdevums vienmēr rāda to pašu zīmi.
(() => {
    const X = typeof routeExercises !== 'undefined' ? routeExercises : require('./exercises.js'), S = typeof routeSymbols !== 'undefined' ? routeSymbols : require('./symbols.js');
    const { pick, shuffle, say } = X.tools, where = g => ({ system: g.system, version: g.systemVersion }), sign = (g, id) => S.get(id, where(g)), systemOf = g => S.systems().find(x => x.id === g.system && x.version === g.systemVersion), size = level => level === 1 ? 3 : level === 3 ? 6 : 4;
    const COLOURS = { black: ['Melna', 'Black'], red: ['Sarkanbrūna', 'Red-brown'], blue: ['Zila', 'Blue'], green: ['Zaļa', 'Green'], yellow: ['Gaiši dzeltena', 'Pale yellow'], brown: ['Brūna', 'Brown'], orange: ['Oranža', 'Orange'], purple: ['Violeta', 'Purple'], grey: ['Pelēka', 'Grey'] };
    // Vecās leģendas toņi ir sarkanbrūns un gaiši dzeltens; Studio komplektos krāsas ir tīras.
    const colour = (g, id, en) => (systemOf(g).studio && { red: ['Sarkana', 'Red'], yellow: ['Dzeltena', 'Yellow'] }[id] || COLOURS[id])[en ? 1 : 0];
    const WARM = ['red', 'brown', 'orange']; // blakus esošus toņus kopā variantos neliek: ekrānā tos viegli sajaukt
    function choose(random, p, fits = () => true) {
        const system = p.system || S.DEFAULT.system, systemVersion = p.version || S.latest(system), all = S.list({ system, version: systemVersion }), pool = all.filter(x => fits(x) && (!p.categories || p.categories.includes(x.category)));
        if (!pool.length) throw Object.assign(Error('symbol-category'), { code: 'symbol-category' });
        return { base: { system, systemVersion }, all, pool, symbol: pick(random, pool) };
    }
    const about = (g, en) => { const at = sign(g, g.symbol), system = systemOf(g), k = en ? 1 : 0; return [`${at.title[k]}. ${at.explain[k]}`, `${system.title[k]}, ${say(en, 'grupa', 'group')} «${system.categories.find(c => c.id === at.category).title[k]}».`]; };

    X.extend({
        'symbol-pick': { topic: 'topo-symbols', version: 1, input: 'choice', tools: [], title: ['Zīme pēc nosaukuma', 'Symbol from its name'],
            make(random, p) {
                const { base, all, pool, symbol } = choose(random, p), fits = x => x.id !== symbol.id && x.title[0] !== symbol.title[0] && !symbol.alike.includes(x.id), near = shuffle(random, pool.filter(fits)), close = p.level === 3 ? near.filter(x => x.category === symbol.category) : near;
                const others = []; // arī savā starpā variantos nav zīmju, ko vienu no otras neatšķir
                for (const x of [...close, ...near, ...shuffle(random, all.filter(fits))]) if (others.length < size(p.level) - 1 && !others.some(o => o.id === x.id || o.title[0] === x.title[0] || o.alike.includes(x.id))) others.push(x);
                return { ...base, symbol: symbol.id, choices: shuffle(random, [symbol.id, ...others.map(x => x.id)]) };
            },
            answer: g => g.choices.indexOf(g.symbol), options: (g, en) => g.choices.map((_, i) => say(en, 'Zīme ', 'Symbol ') + (i + 1)),
            prompt: (g, en) => say(en, `Kura zīme kartē nozīmē: ${sign(g, g.symbol).title[0]}?`, `Which symbol on the map means: ${sign(g, g.symbol).title[1]}?`),
            explain: (g, en) => [...about(g, en), ...g.choices.map((id, i) => `${i + 1}: ${sign(g, id).title[en ? 1 : 0]}${id === g.symbol ? ' ✓' : ''}`)] },
        'symbol-category': { topic: 'topo-symbols', version: 1, input: 'choice', tools: [], title: ['Zīmes grupa', 'Group of a symbol'],
            make(random, p) { const { base, all, symbol } = choose(random, p), twins = all.filter(x => symbol.alike.includes(x.id)).map(x => x.category), ids = S.systems().find(x => x.id === base.system && x.version === base.systemVersion).categories.map(c => c.id), others = shuffle(random, ids.filter(id => id !== symbol.category && !twins.includes(id))).slice(0, size(p.level) - 1); return { ...base, symbol: symbol.id, choices: ids.filter(id => id === symbol.category || others.includes(id)) }; },
            answer: g => g.choices.indexOf(sign(g, g.symbol).category), options: (g, en) => g.choices.map(id => systemOf(g).categories.find(c => c.id === id).title[en ? 1 : 0]),
            prompt: (g, en) => say(en, 'Kurai apzīmējumu grupai pieder šī zīme?', 'Which group of symbols does this one belong to?'), explain: about },
        'symbol-colour': { topic: 'topo-symbols', version: 1, input: 'choice', tools: [], title: ['Kartes krāsas', 'Map colours'],
            make(random, p) { const { base, all, symbol } = choose(random, p, x => COLOURS[x.colour]), colours = [...new Set(all.map(x => x.colour))].filter(c => COLOURS[c]); return { ...base, symbol: symbol.id, choices: shuffle(random, [symbol.colour, ...shuffle(random, colours.filter(c => c !== symbol.colour && !(WARM.includes(c) && WARM.includes(symbol.colour)))).slice(0, size(p.level) - 1)]) }; },
            answer: g => g.choices.indexOf(sign(g, g.symbol).colour), options: (g, en) => g.choices.map(id => colour(g, id, en)),
            prompt: (g, en) => say(en, `Kāda ir galvenā krāsa zīmei «${sign(g, g.symbol).title[0]}»?`, `What is the main colour of the symbol “${sign(g, g.symbol).title[1]}”?`),
            explain: (g, en) => [say(en, `Krāsa: ${colour(g, sign(g, g.symbol).colour, false).toLowerCase()}.`, `Colour: ${colour(g, sign(g, g.symbol).colour, true).toLowerCase()}.`), ...about(g, en)] }
    });

    if (typeof routeTrainer !== 'undefined') {
        const { s } = routePictures, { t } = routeModule, figure = node => routeModule.h('figure', { class: 'learn-fig' }, node);
        routeTrainer.views['symbol-category'] = routeTrainer.views['symbol-name'];
        // Visi varianti vienā zīmējumā, lai to pašu var pārvērst attēlā kontrolētam darbam.
        routeTrainer.views['symbol-pick'] = g => {
            const cols = g.choices.length > 4 ? 3 : 2, W = 150, H = 122, rows = Math.ceil(g.choices.length / cols), svg = s('svg', { viewBox: `0 0 ${cols * W} ${rows * H}`, class: 'learn-board', role: 'img', 'aria-label': t('Kartes zīmes ar numuriem', 'Numbered map symbols') });
            g.choices.forEach((id, i) => { const x = i % cols * W, y = Math.floor(i / cols) * H, one = S.draw(id, where(g)); for (const [k, v] of Object.entries({ x: x + 12, y: y + 26, width: 126, height: 84 })) one.setAttribute(k, v);
                svg.append(s('rect', { x: x + 4, y: y + 3, width: W - 8, height: H - 6, rx: 8, fill: '#fff', stroke: '#b8bfc9' }), one, s('text', { x: x + 14, y: y + 21, 'font-size': 16, 'font-weight': 700, fill: '#18211C' }, String(i + 1))); });
            return { node: figure(svg) };
        };
        // Zīmes te nerāda: krāsa ir atbilde.
    }
    if (typeof module !== 'undefined') module.exports = X;
})();

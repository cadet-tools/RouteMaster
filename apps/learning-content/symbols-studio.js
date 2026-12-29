// Studio apzīmējumu bibliotēka (dzinēja `mapEngine.cartography`) kā `routeSymbols` sistēmas (docs/LEARNING-SYMBOLS.md).
// Te nav neviena zīmējuma: grafiku, nosaukumus un avotus dod dzinējs. Ja fiksētajā dzinējā bibliotēkas vēl nav, nekas nemainās.
const routeSymbolsStudio = (() => {
    // Izdevumu nosaukumā raksta tikai tur, kur kopīgajā bibliotēkā ir vairāki.
    const EDITION = { 'lgia-topo50@2007': [', 4. izdevums', ', 4th edition'] };
    // Latviskā avota angliskie vārdi; pārējie komplekti avotu jau dod angliski.
    const english = text => [['Apzīmējumi topogrāfiskajai kartei mērogā 1:50 000, kartes civilajai versijai, 4. izdevums', 'Symbols for the topographic map at 1:50 000, civilian version, 4th edition'], ['Latvijas Ģeotelpiskās informācijas aģentūra', 'Latvian Geospatial Information Agency'], ['LĢIA', 'LGIA']].reduce((all, [lv, en]) => all.replaceAll(lv, en), text);
    // Zīmes, ko bez salīdzinājuma neatšķir: tikai platums, svītras garums, izmērs vai tuva nozīme ar to pašu rakstu.
    const ALIKE = { 'lgia-topo50': [['5.1a', '5.1b', '5.1c'], ['5.2a', '5.2b'], ['6.5a', '6.5b', '6.5c', '6.36'], ['6.6a', '6.6b'], ['8.1', '8.2'], ['8.3', '8.4', '3.40a'], ['5.4b', '5.5', '9.15', '6.29'], ['5.4a', '10.8'], ['2.1a', '2.2a', '3.29b'], ['4.10', '4.11'], ['6.19a', '6.19b'], ['10.4', '10.5'], ['3.13a', '3.13b'], ['8.6a', '8.6c', '3.4a'], ['2.6a1', '2.6a2', '2.6b'], ['3.31a', '3.31b'], ['3.32a', '3.32b'], ['9.23a', '9.23b', '9.23c'], ['9.24a', '9.24b', '9.24c'], ['9.25a1', '9.25a2', '9.25a3', '9.20', '9.21', '9.22']] };
    // Vecais ID (lgia-topo50@3) → Studio numurs. `same` ir tā pati nozīme; `near` nozīmē, ka robežas vai nosaukums izdevumos atšķiras.
    const same = { 'road-dual': '5.1a', 'road-1': '5.1c', 'gravel-1': '5.2b', 'earth-road': '5.4a', 'rail-1': '4.1a', 'rail-2': '4.1b', 'rail-narrow': '4.9', 'built-dense': '2.4a', 'built-sparse': '2.4b', building: '2.1a', 'building-notable': '2.2a', hospital: '3.18a', church: '2.3a', mast: '3.14b', chimney: '3.1', geodetic: '1.1', monument: '3.27', tank: '3.8a', 'wind-turbine': '3.20', quarry: '8.16a', chapel: '3.34', ruins: '2.6a2', windmill: '3.21', watermill: '3.19', power: '3.13a', 'water-3': '6.5b', 'water-0': '6.5a', height: '8.6a', 'contour-index': '8.1', contour: '8.2', 'contour-half': '8.3', cave: '8.13', knoll: '8.10a', cliff: '8.14', embankment: '6.19b', forest: '9.1', 'forest-open': '9.3', shrubs: '9.13', park: '9.16', orchard: '9.17', berries: '9.18b', 'forest-wet': '9.7a', 'tree-lone': '9.11', 'tree-group': '9.10', 'tree-row': '9.9', shelterbelt: '9.8', 'border-state': '10.1', 'border-region': '10.2', 'border-reserve': '10.5', 'border-park': '10.4', 'border-range': '10.6' };
    const near = { 'road-3': '5.1b', 'road-2': '5.1b', 'gravel-3': '5.2a', 'gravel-2': '5.2a', track: '5.4b', homestead: '2.4c', tower: '3.7b', 'water-tower': '3.7a', cemetery: '3.31a', 'water-25': '6.1a', 'water-5': '6.5c', clearing: '9.6', 'forest-young': '9.6', allotments: '2.5', grass: '9.20', bog: '9.24a', fen: '9.24c' };
    // Studio komplektā vēl nav; saraksts nodots kopīgajā žurnālā (Issue 100).
    const missing = ['street', 'built-industrial', 'tower-control', 'radar', 'dish', 'helipad', 'shore', 'bridge-road', 'bridge-rail', 'bridge-foot', 'hollow-index', 'hollow', 'hollow-half', 'cutting', 'grass-trees', 'heath', 'heath-trees'];
    const OLD = { system: 'lgia-topo50', version: '3' }, NEW = { system: 'lgia-topo50', version: '2007' };
    /** Vecās zīmes atbilstība Studio komplektā vai `null`. Izdotus uzdevumus ar to nepārraksta: tie rāda savu versiju. */
    const match = id => Object.hasOwn(same, id) ? { ...NEW, id: same[id], relation: 'same' } : Object.hasOwn(near, id) ? { ...NEW, id: near[id], relation: 'near' } : null;

    // Krāsas grupa pēc zīmējuma galvenās krāsas.
    function colourOf(hex) {
        if (/^#aa262a$/i.test(hex)) return 'brown'; // LĢIA kataloga reljefa krāsa
        const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        if (d < .1) return max < .35 ? 'black' : 'grey';
        const hue = (max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360;
        return hue < 12 || hue >= 330 ? 'red' : hue < 45 ? 'orange' : hue < 70 ? 'yellow' : hue < 170 ? 'green' : hue < 260 ? 'blue' : 'purple';
    }
    const painted = marks => marks.flatMap(m => [m.fill, m.stroke]).filter(c => /^#[0-9a-f]{6}$/i.test(c || '') && !/^#ffffff$/i.test(c));
    function main(symbol, marks) {
        const s = symbol.style, own = symbol.kind === 'line' ? (list => list.filter(c => !['black', 'grey'].includes(colourOf(c))).at(-1) || list.at(-1))((s?.strokes || []).map(x => x.color).filter(c => !/^#ffffff$/i.test(c))) : symbol.kind === 'area' ? s?.fill || s?.hatch?.color : null;
        const inked = painted(marks), tinted = inked.filter(c => colourOf(c) !== 'black'), all = (symbol.kind === 'area' || symbol.set === 'app6d') && tinted.length ? tinted : inked, often = [...new Set(all)].sort((a, b) => all.filter(c => c === b).length - all.filter(c => c === a).length)[0];
        return own || often || '#000000';
    }

    function systems(cartography) {
        return cartography.symbolSets().map(set => {
            const version = String(set.version), [lv, en] = EDITION[set.id + '@' + version] || ['', ''], found = cartography.searchSymbols({ sets: [set.id] }), alike = ALIKE[set.id] || [];
            const sample = (symbol, w, h) => cartography.sampleMarks(symbol, w, h);
            return {
                id: set.id, version, kind: set.field, title: [set.name.lv + lv, english(set.name.en) + en], scales: set.scale ? [set.scale] : [], studio: true, translation: set.translation,
                confirmed: set.geometry.licence !== 'unclear', note: ['', ''],
                source: { title: [set.standard.publisher + ', ' + set.standard.title + ', ' + set.standard.year, english(set.standard.publisher + ', ' + set.standard.title) + ', ' + set.standard.year], url: set.standard.url },
                terms: set.geometry.licence === 'unclear' ? [set.geometry.notice + '. Izmantošanas nosacījumi jāsaskaņo pirms publiskas izdošanas.', english(set.geometry.notice) + '. Terms of use must be agreed before public release.'] : [set.geometry.licence + ', ' + set.geometry.notice, set.geometry.licence + ', ' + set.geometry.notice],
                categories: cartography.symbolGroups(set.id).map(group => ({ id: group.id, title: [group.lv, group.en] })),
                items: found.map(symbol => {
                    const small = symbol.kind === 'point' || symbol.kind === 'description', size = small ? Math.max(cartography.standardSizeMm(symbol), .5) : 8, wide = symbol.kind === 'description' && size > 12, [W, H] = wide ? [size * 1.08, size * .36] : small ? [size * 2.4, size * 1.6] : [14, 9.3333]; // `wide`: apraksta rinda visā platumā
                    return {
                        id: symbol.code, title: [symbol.name.lv, symbol.name.en], kind: symbol.kind, category: symbol.group.id, colour: colourOf(main(symbol, sample(symbol, W, H))),
                        alike: [...new Set(alike.filter(group => group.includes(symbol.code)).flat())].filter(code => code !== symbol.code && found.some(x => x.code === code)), photo: null, fragment: null,
                        svg: () => cartography.symbolPicture(small ? sample(symbol, W, H) : sample(symbol, 12, symbol.kind === 'area' ? 7 : 8), W, H)
                    };
                })
            };
        });
    }
    return { OLD, NEW, same, near, missing, match, systems, connect(symbols, cartography) { if (!cartography) return false; symbols.connect(systems(cartography), NEW); return true; } };
})();
if (typeof module !== 'undefined') module.exports = routeSymbolsStudio;
else routeSymbolsStudio.connect(routeSymbols, typeof mapEngine !== 'undefined' && mapEngine.cartography);

const routeSuite = {
    read(key) {
        try { return JSON.parse(localStorage.getItem('route-suite:v1:' + key)); }
        catch { return null; }
    },
    write(key, value) { localStorage.setItem('route-suite:v1:' + key, JSON.stringify(value)); },
    remove(key) { localStorage.removeItem('route-suite:v1:' + key); },
    id(value) { return /^[\w-]{1,100}$/.test(value || '') ? value : ''; },
    context(params = new URLSearchParams(location.search)) {
        const activity = this.id(params.get('activity')), group = this.id(params.get('group'));
        const registered = this.read('master')?.activities?.find(entry => entry.id === activity);
        return registered?.groups.includes(group) ? { activity, group } : null;
    },
    isRegistered(context) {
        return !!context && !!this.context(new URLSearchParams(context));
    },
    // The map of a card (docs/MAP-INTEGRATION.md): open, print and edit it without looking for the project in RouteMap. The card
    // keeps its exact version; editing goes to the project and makes a new version, so tasks already given out do not change.
    mapLinks(link, { base = '../', en = false, open = false } = {}) {
        const version = this.id(link?.publishedMapId), project = this.id(link?.projectId);
        if (typeof routeMapStore === 'undefined' || !version && !project) return '';
        const map = version ? this.read('map-pub:' + version) : null, at = hash => base + 'routemap/#' + hash;
        const list = version ? [
            ['open', at('version/' + version), en ? 'Open the map' : 'Atvērt karti'],
            ['participant', at('version/' + version + '/participant'), en ? 'Print the participant map' : 'Drukāt dalībnieka karti'],
            ['instructor', at('version/' + version + '/instructor'), en ? 'Print the instructor map' : 'Drukāt vadītāja karti'],
            ['edit', at('version/' + version + '/edit'), en ? 'Edit (new version)' : 'Rediģēt (jauna versija)']
        ] : [['print', at(project + '/print'), en ? 'Print the map' : 'Drukāt karti']];
        if (project && (!version || this.read('map:' + project))) list.push(['project', at(project), en ? 'Open the project in RouteMap Studio' : 'Atvērt projektu RouteMap Studio']);
        const title = (en ? 'Map' : 'Karte') + (map?.number ? (en ? ' · version ' : ' · versija ') + map.number : '');
        const note = !version ? (en ? 'This card was made before map versions were kept: the links open the project as it is now.' : 'Kartīte veidota, pirms saglabāja kartes versijas: saites atver projektu tādu, kāds tas ir tagad.')
            : !map ? (en ? 'The map is not on this device. Sync or restore the data.' : 'Karte nav šajā ierīcē. Sinhronizē vai atjauno datus.')
            : en ? 'The card and its tasks stay with this version. After editing, publish the map and send the route to RouteCards again: a new card is made.'
            : 'Kartīte un tās uzdevumi paliek pie šīs versijas. Pēc labošanas publicē karti un nodod maršrutu RouteCards vēlreiz — tiks izveidota jauna kartīte.';
        return `<details class="map-links"${open ? ' open' : ''}><summary>${title}</summary><div class="row">${version && !map ? '' : list.map(([key, href, label]) => `<a class="button sm" data-map-link="${key}" href="${href}">${label}</a>`).join('')}</div><p class="hint">${note}</p></details>`;
    },
    // Simulated training grid: a real 1:realScale map whose grid is numbered as 1:scale. Takes a card's calc.simulation, a task's
    // `sim` or a result's `detail.sim`; null for anything else. The factor is always scale / realScale, never a fixed number.
    sim(value) {
        const { scale, realScale } = value || {};
        return Number.isSafeInteger(scale) && Number.isSafeInteger(realScale) && realScale > 0 && scale > realScale && scale <= 1e6 ? { scale, realScale } : null;
    },
    simText(value, en = false) {
        const sim = this.sim(value);
        if (!sim) return null;
        const number = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
        const metres = String(Math.round(1e4 * sim.realScale / sim.scale) / 10).replace('.', en ? '.' : ',');
        return { mark: (en ? 'Simulated training grid 1:' : 'Simulēts mācību režģis 1:') + number(sim.scale),
            unit: en ? `1 km on the map = ${metres} m on the ground` : `1 km kartē = ${metres} m dabā` };
    },
    simChip(value, en = false) {
        const text = this.simText(value, en);
        return text ? ` <span class="chip warn sim-grid-chip" title="${text.unit}">${text.mark}</span>` : '';
    },
    suffix(context) { return context ? context.activity + ':' + context.group : ''; },
    assignments(context) {
        const key = 'assignment:' + this.suffix(context) + ':';
        const prefix = 'route-suite:v1:';
        try {
            return Object.keys(localStorage).filter(name => name.startsWith(prefix + key))
                .map(name => this.read(name.slice(prefix.length))).filter(record => this.id(record?.task));
        } catch { return []; }
    }
};

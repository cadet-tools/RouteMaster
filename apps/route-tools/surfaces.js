// Darba virsmas instrumentiem: demonstrācijas lapa, tiešsaistes karte, Studio karte un savs attēls vai PDF.
// Studio kartes tikai nolasa: atvērtais projekts ir kopija atmiņā, un RouteMap Studio ierakstus šī lapa nekad neraksta.
const routeSurfaces = (() => {
    const { t } = routeModule;
    // Demonstrācijas lapas stūri LKS-92: vieta ir izdomāta, skaitļi vajadzīgi tikai režģim.
    const ORIGIN = { e: 501000, n: 302000 };
    const RIGHTS = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' };
    const blank = (engine, name, source) => { const made = engine.createProject({ name, source }); return typeof made.toJSON === 'function' ? made.toJSON() : JSON.parse(JSON.stringify(made)); };
    const withGrid = (project, type, stepM = 1000) => ({ ...project, grid: type === 'none' ? { type } : { type, stepM } });

    let sheet = null;
    async function demoSheet(engine, known) {
        sheet ||= routeTerrain.sheet().then(file => engine.openFile(file, { page: 1 }));
        const { blob } = await sheet, source = { ...(await sheet).source, rights: RIGHTS }, { widthPx: w, heightPx: h } = source;
        const place = (x, y) => ({ x, y, e: ORIGIN.e + x / w * routeTerrain.width, n: ORIGIN.n + (h - y) / h * routeTerrain.height });
        const placed = known ? engine.calibrate(source, [place(0, 0), place(w, 0), place(w, h), place(0, h)]).source : source;
        const project = blank(engine, known ? t('Demonstrācijas lapa', 'Demonstration sheet') : t('Lapa bez mēroga', 'Sheet without a scale'), placed);
        return { project: known ? withGrid(project, 'lks92') : project, assets: { [source.assetId]: blob } };
    }
    function online(engine, layerId) {
        const id = layerId || engine.layers().find(layer => layer.kind === 'base').id;
        return { project: withGrid(blank(engine, t('Tiešsaistes karte', 'Online map'), { kind: 'online', layerId: id, georef: 'georeferenced', rights: RIGHTS }), 'lks92'), assets: {} };
    }
    async function file(engine, chosen, page = 1) {
        const { source, blob, pageCount } = await engine.openFile(chosen, { page });
        return { project: blank(engine, chosen.name.slice(0, 120), { ...source, rights: RIGHTS }), assets: { [source.assetId]: blob }, pageCount, page, file: chosen };
    }
    // Studio projekti un publicētās versijas šajā ierīcē. Bojātus un jaunākas programmas ierakstus izlaiž.
    function studioList() {
        if (typeof routeMapStore === 'undefined') return [];
        const store = routeMapStore.create({ storage: localStorage });
        return store.list().filter(entry => entry.state === 'ok' && entry.value.status === 'active').map(({ value }) => ({ id: value.id, name: value.name, kind: value.source.kind, scaled: value.source.georef, points: value.points.length, versions: store.versions(value.id).map(({ id, number, snapshot }) => ({ id, number, points: snapshot?.points?.length })) }));
    }
    async function studio(id, versionId = null) {
        const store = routeMapStore.create({ storage: localStorage });
        const project = JSON.parse(JSON.stringify(versionId ? { schema: 'map.project', v: routeMapModel.versionOf(store.version(versionId).snapshot), ...store.version(versionId).snapshot, view: null } : store.get(id)));
        if (project.source.kind === 'online') return { project, assets: {} };
        const blob = await routeMapAssets.get(project.source.assetId);
        if (!blob) throw Object.assign(Error('asset'), { code: 'file-missing' });
        return { project, assets: { [project.source.assetId]: blob } };
    }
    return { ORIGIN, demoSheet, online, file, studioList, studio, withGrid };
})();

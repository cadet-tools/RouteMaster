"""Kā tapa samples/: no oficiālajiem atvērtajiem datiem izgriež mazus paraugus. Atkārtot vajag tikai, ja maina vietu.
Vajag numpy, laspy, pyogrio, shapely. Ievade mapē: 4411-14-55.las, 4323-31-12.las (LĢIA LAS saraksts), DTM_Latvija_20m.txt izgriezums
dtm-win.txt (e n h), madona.zip un sigulda.zip (VZD kadastrs). Adreses: docs/TERRAIN-PLANNING.md.
  python -I make-samples.py <ievade> <samples>"""
import json, sys, zipfile
import laspy, numpy as np, pyogrio, shapely
src, out = sys.argv[1:3]
LGIA = 'LĢIA, CC BY 4.0; izgriezts un vidējots'
def save(name, o): json.dump(o, open(f'{out}/{name}', 'w'), ensure_ascii=False, separators=(',', ':'))
def rnd(v): return None if np.isnan(v) else round(float(v), 2)
dtm = np.loadtxt(src + '/dtm-win.txt')
for name, tile, zipped in (('gaizinkalns', '4411-14-55', 'madona'), ('sigulda', '4323-31-12', 'sigulda')):
    las = laspy.read(f'{src}/{tile}.las'); x, y, z, c = (np.asarray(v) for v in (las.x, las.y, las.z, las.classification))
    x0, y0, step, size = np.floor((x.min() + 1) / 1000) * 1000, np.floor((y.min() + 1) / 1000) * 1000, 5, 200
    col, row = np.clip(((x - x0) / step).astype(int), 0, size - 1), np.clip(((y0 + 1000 - y) / step).astype(int), 0, size - 1)
    def mean(mask):
        s, n = np.zeros((size, size)), np.zeros((size, size)); np.add.at(s, (row[mask], col[mask]), z[mask]); np.add.at(n, (row[mask], col[mask]), 1)
        return np.where(n > 0, s / np.maximum(n, 1), np.nan), n
    ground, n = mean(c == 2); _, high = mean(c == 5); _, every = mean(c > 0)
    save(f'{name}-lidar5.json', {'source': f'LĢIA aerolāzerskenēšana, lapa {tile}, zemes punkti (klase 2), vidējais 5 m šūnā', 'notice': LGIA, 'kind': 'DTM', 'heightSystem': 'LAS-2000,5', 'plane': 'lks92', 'e': x0 + 2.5, 'n': y0 + 997.5, 'step': step, 'cols': size, 'rows': size, 'heights': [rnd(v) for v in ground.ravel()], 'forest': ''.join('1' if f else '0' for f in (high / np.maximum(every, 1) > .3).ravel())})
    near = dtm[(dtm[:, 0] > x0 - 520) & (dtm[:, 0] < x0 + 1520) & (dtm[:, 1] > y0 - 520) & (dtm[:, 1] < y0 + 1520)]
    es, ns = np.unique(near[:, 0]), np.unique(near[:, 1])[::-1]; grid = np.full((len(ns), len(es)), np.nan)
    grid[np.searchsorted(-ns, -near[:, 1]), np.searchsorted(es, near[:, 0])] = near[:, 2]
    save(f'{name}-dtm20.json', {'source': 'LĢIA digitālais reljefa modelis, solis 20 m (DTM_Latvija_20m)', 'notice': LGIA, 'kind': 'DTM', 'heightSystem': 'LAS-2000,5', 'plane': 'lks92', 'e': float(es[0]), 'n': float(ns[0]), 'step': 20, 'cols': len(es), 'rows': len(ns), 'heights': [rnd(v) for v in grid.ravel()]})
    # Kadastrs: tikai forma un paša kadastra grafiskā platība. Apzīmējumus un grupas paraugā neliek.
    box, feats, count = (x0, y0, x0 + 1000, y0 + 1000), [], {}

    for path in zipfile.ZipFile(f'{src}/{zipped}.zip').namelist():
        layer = path.split('/')[-1][:-4]
        if not path.endswith('.shp') or layer not in ('KKParcel', 'KKBuilding'): continue
        meta, _, geom, fields = pyogrio.raw.read(f'/vsizip/{src}/{zipped}.zip/{path}', bbox=box, columns=['AREA_SCALE'])
        assert meta['crs'] == 'EPSG:10306', meta['crs']  # LKS-2020 TM; no LKS-92 atšķiras par 7–12 cm, paraugam to nepārrēķina
        for g, a in zip(shapely.from_wkb(geom), fields[0]):
            count[layer] = count.get(layer, 0) + 1
            if g.geom_type == 'Polygon' and not g.interiors and shapely.box(*box).contains(g): feats.append((layer, float(a), g))
    print(name, count)
    chosen = [f for l in ('KKParcel', 'KKBuilding') for f in sorted((f for f in feats if f[0] == l), key=lambda f: -f[1])[:6]]
    save(f'{name}-kadastrs.json', {'source': 'VZD Kadastra informācijas sistēmas atvērtie telpiskie dati, 2027-01-02', 'notice': 'VZD, CC BY 4.0; izgriezts, apzīmējumi izņemti', 'plane': 'lks2020', 'areas': [{'layer': 'parcel' if l == 'KKParcel' else 'building', 'statedM2': a, 'ring': [[round(p[0], 3), round(p[1], 3)] for p in g.exterior.coords[:-1]]} for l, a, g in chosen]})

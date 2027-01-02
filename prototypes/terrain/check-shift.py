"""Kur ir nobīde: reljefa modelī vai lāzerskenēšanā? (docs/TERRAIN-PLANNING.md, 3. sadaļa)
Vajag numpy, scipy, laspy, pyogrio, shapely.  python -I check-shift.py <ievade> <samples>  (ievade kā make-samples.py)"""
import json, sys, zipfile
import laspy, numpy as np, pyogrio, shapely
from scipy.ndimage import map_coordinates
from scipy.optimize import minimize
src, samples = sys.argv[1:3]
for name, tile in (('gaizinkalns', '4411-14-55'), ('sigulda', '4323-31-12')):
    las = laspy.read(f'{src}/{tile}.las'); g = np.asarray(las.classification) == 2; x, y, z = (np.asarray(v)[g] for v in (las.x, las.y, las.z))
    d = json.load(open(f'{samples}/{name}-dtm20.json')); grid = np.array(d['heights'], float).reshape(d['rows'], d['cols'])
    k = np.random.default_rng(1).choice(len(x), 60000, replace=False)
    off = lambda s: map_coordinates(grid, [(d['n'] - y[k] - s[1]) / d['step'], (x[k] + s[0] - d['e']) / d['step']], order=1, cval=np.nan) - z[k]
    best = min((minimize(lambda s: np.nanstd(off(s)), at, method='Nelder-Mead') for at in ((5, 5), (15, -15))), key=lambda r: r.fun)
    rmse = lambda v: round(float(np.sqrt(np.nanmean(v ** 2))), 2)
    print(name, 'DTM 20 m: nobīde e, n', best.x.round(1), 'RMSE', rmse(off((0, 0))), '→', rmse(off(best.x)))
    if name != 'sigulda': continue
    # Ēkas iekšpusē zemes punktu nav. Ja lāzers būtu nobīdīts pret kadastru, mazākais skaits būtu pie citas nobīdes.
    x0, y0 = np.floor((x.min() + 1) / 1000) * 1000, np.floor((y.min() + 1) / 1000) * 1000; seen = np.zeros((1000, 1000), bool); seen[np.clip((y - y0).astype(int), 0, 999), np.clip((x - x0).astype(int), 0, 999)] = True
    path, houses = f'{src}/sigulda.zip', []
    for n in zipfile.ZipFile(path).namelist():
        if n.endswith('KKBuilding.shp'): houses += [h for h in shapely.from_wkb(pyogrio.raw.read(f'/vsizip/{path}/{n}', bbox=(x0 + 40, y0 + 40, x0 + 960, y0 + 960))[2]) if h.area > 150]
    X, Y = np.meshgrid(np.arange(x0, x0 + 1000, 2) + .5, np.arange(y0, y0 + 1000, 2) + .5); inside = shapely.contains_xy(shapely.union_all(houses).buffer(-1), X, Y); px, py = X[inside], Y[inside]
    def share(dx, dy): i, j = (px + dx - x0).astype(int), (py + dy - y0).astype(int); ok = (i >= 0) & (j >= 0) & (i < 1000) & (j < 1000); return round(float(seen[j[ok], i[ok]].mean()), 2)
    print(len(houses), 'ēkas: šūnas ar zemes punktu, mazākās', sorted((share(dx, dy), dx, dy) for dx in range(-24, 25, 4) for dy in range(-24, 25, 4))[:2], 'pie +16, −8:', share(16, -8))

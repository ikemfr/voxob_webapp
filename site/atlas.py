# Bakes the map data the app ships in maps/ from Natural Earth (public domain, naturalearthdata.com).
#   names.json  countries, provinces, cities: names in en/ja/es/pt/zh, position, extent
#   shapes.bin  lakes, rivers, built-up areas, land · states.bin  outlines of countries and provinces (for cut-outs)
#   cover.webp  what covers the land (forest, grass, desert, ice), a small picture of the whole world
# usage: python3 site/atlas.py <folder with the unzipped ne_10m_* and NE2_LR_LC downloads>
import sys, os, json, struct, math
import shapefile, numpy as np
from shapely.geometry import shape, Polygon, MultiPolygon, LineString
from PIL import Image
NE, OUT, U = sys.argv[1], 'maps', 500          # U: steps per degree (0.002°, about 200 m)
rd = lambda n: shapefile.Reader(f'{NE}/{n}/{n}.shp', encoding='utf-8')
LG = ('en', 'ja', 'es', 'pt', 'zh')
def varint(o, v):
    v = (v << 1) ^ (v >> 63) if v < 0 else v << 1
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
def ring(o, pts):                                # count, first point, then steps
    q = []
    for x, y in pts:
        p = (round(x * U), round(y * U))
        if not q or p != q[-1]: q.append(p)
    varint(o, len(q)); a = b = 0
    for x, y in q: varint(o, x - a); varint(o, y - b); a, b = x, y
def polys(g): return [p for p in (g.geoms if isinstance(g, MultiPolygon) else [g]) if isinstance(p, Polygon) and not p.is_empty]
def simp(s, tol, area=0):
    g = shape(s.__geo_interface__); g = g if g.is_valid else g.buffer(0); g = g.simplify(tol); return [p for p in polys(g) if p.area >= area]
def layer(o, items):                             # items: list of (tag, [rings])
    varint(o, len(items))
    for tag, rs in items:
        varint(o, tag); varint(o, len(rs))
        for r in rs: ring(o, r)
rings = lambda ps: [r for p in ps for r in [p.exterior.coords] + [i.coords for i in p.interiors if Polygon(i).area > 4e-4]]

b = bytearray(); size = {}
def put(name, items): n = len(b); layer(b, items); size[name] = len(b) - n
put('land', [(0, rings(simp(s, .02, .002))) for s in rd('ne_10m_land').shapes()])
put('lakes', [(0, r) for s in rd('ne_10m_lakes').shapes() for r in [rings(simp(s, .003, .00012))] if r])
R = rd('ne_10m_rivers_lake_centerlines'); rv = []
for s, r in zip(R.shapes(), R.records()):
    if s.shapeType == 0 or 'River' not in (r['featurecla'] or ''): continue
    g = shape(s.__geo_interface__); ls = g.geoms if g.geom_type.startswith('Multi') else [g]; rv.append((int(r['scalerank']), [l.simplify(.006).coords for l in ls]))
put('rivers', rv)
put('urban', [(0, r) for s in rd('ne_10m_urban_areas').shapes() for r in [rings(simp(s, .008, .0006))] if r])
open(f'{OUT}/shapes.bin', 'wb').write(b); print(size, len(b))

b = bytearray(); size = {}; C = []; idx = 0
names = lambda r, pre: [(r[f'{pre}{l}'] or '').strip() for l in (x.upper() if pre == 'NAME_' else x for x in LG)]
def short(n): return [n[0]] + [x if x and x != n[0] else '' for x in n[1:]]
def main_box(ps):                                # the part people mean: far-off islands do not stretch the frame
    ps = sorted(ps, key=lambda p: -p.area); a = ps[0]; box = list(a.bounds); tot = sum(p.area for p in ps)
    for p in ps[1:]:
        q = p.bounds; w = max(box[2] - box[0], box[3] - box[1], 1.5)
        if p.area > tot * .0004 and q[0] > box[0] - w * .45 and q[2] < box[2] + w * .45 and q[1] > box[1] - w * .45 and q[3] < box[3] + w * .45: box = [min(box[0], q[0]), min(box[1], q[1]), max(box[2], q[2]), max(box[3], q[3])]
    return [round(v, 2) for v in box]
items = []; K = rd('ne_10m_admin_0_countries_jpn')
for s, r in zip(K.shapes(), K.records()):
    ps = simp(s, .006, .0003) or simp(s, .001)
    if not ps: continue
    C.append(['c', *short(names(r, 'NAME_')), *main_box(ps), idx]); items.append((idx, rings(ps))); idx += 1
P = rd('ne_10m_admin_1_states_provinces')
for s, r in zip(P.shapes(), P.records()):
    n = names(r, 'name_'); n[0] = n[0] or r['name'] or ''
    if not n[0]: continue
    ps = simp(s, .006, .0004) or simp(s, .001)
    if not ps: continue
    C.append(['s', *short(n), *main_box(ps), idx]); items.append((idx, rings(ps))); idx += 1
layer(b, items); open(f'{OUT}/states.bin', 'wb').write(b); print('states', len(items), len(b))
T = rd('ne_10m_populated_places'); ct = []
for r in T.records():
    n = names(r, 'NAME_'); n[0] = n[0] or r['NAME']; pop = max(r['POP_MAX'] or 0, 0); ct.append([*short(n), round(r['LATITUDE'], 3), round(r['LONGITUDE'], 3), round(pop / 1000), 1 if 'Admin-0 capital' in r['FEATURECLA'] else 0])
ct.sort(key=lambda x: -x[7]); json.dump({'a': C, 'p': ct}, open(f'{OUT}/names.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('names', len(C), len(ct), os.path.getsize(f'{OUT}/names.json'))
Image.MAX_IMAGE_PIXELS = None
im = Image.open(f'{NE}/NE2_LR_LC/NE2_LR_LC.tif').convert('RGB').resize((2160, 1080), Image.BOX)
# the sea is white there: spread the colour of the nearest land over it, so that a coast never picks up white
from PIL import ImageDraw
m = Image.new('L', im.size, 0); dr = ImageDraw.Draw(m)
for s in rd('ne_10m_land').shapes():
    for p in polys(shape(s.__geo_interface__).buffer(0)): dr.polygon([((x + 180) * 6, (90 - y) * 6) for x, y in p.exterior.coords], fill=255)
c = np.asarray(im, float); w = (np.asarray(m) > 0) & (c.min(2) < 250) | (np.asarray(m) > 0) & (np.abs(np.linspace(90, -90, 1080))[:, None] > 60); w = w.astype(float)
def fill(c, w):                                  # average down until everything has a colour, then take it back up
    if min(w.shape) < 4: return np.where(w[..., None] > 0, c, (c * w[..., None]).sum((0, 1)) / max(w.sum(), 1))
    h2, w2 = w.shape[0] // 2, w.shape[1] // 2; cw = (c * w[..., None])[:h2 * 2, :w2 * 2].reshape(h2, 2, w2, 2, 3).sum((1, 3)); ws = w[:h2 * 2, :w2 * 2].reshape(h2, 2, w2, 2).sum((1, 3))
    lo = fill(cw / np.maximum(ws, 1e-9)[..., None], (ws > 0).astype(float)); up = np.asarray(Image.fromarray(np.clip(lo, 0, 255).astype('uint8')).resize((w.shape[1], w.shape[0]), Image.BILINEAR), float); return np.where(w[..., None] > 0, c, up)
Image.fromarray(np.clip(fill(c, w), 0, 255).astype('uint8')).save(f'{OUT}/cover.webp', quality=80, method=6); print('cover', os.path.getsize(f'{OUT}/cover.webp'))

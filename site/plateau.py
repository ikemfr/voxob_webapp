# Lists the Japanese cities whose 3D buildings the map can load: maps/cities.json
# Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (CC BY 4.0, https://www.mlit.go.jp/plateau/site-policy/).
# Only names, extents and addresses are kept here; the buildings themselves are loaded from PLATEAU when somebody picks a place.
# usage: python3 site/plateau.py [datasets.json]     — the catalogue is fetched when no file is given
import sys, json, math, re, urllib.request, collections, concurrent.futures as cf
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'voxel-map-index'}), timeout=60).read()
D = json.loads(open(sys.argv[1], 'rb').read() if len(sys.argv) > 1 else get('https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets'))['datasets']
P = 'https://assets.cms.plateau.reearth.io/assets/'
by = collections.defaultdict(list)
for x in D:
    if x['type_en'] in ('bldg', 'luse', 'wtr', 'tran') and (x['ward_code'] or x['city_code']) and x['url'].startswith(P): by[x['ward_code'] or x['city_code']].append(x)
def best(v, ok):
    v = [x for x in v if ok(x)]; return max(v, key=lambda x: (x['year'], x['registration_year'])) if v else None
def bldg(v):
    b = [x for x in v if x['type_en'] == 'bldg']; y = max((x['year'] for x in b), default=0)
    for lod, tex in (('2', False), ('2', None), ('1', None)):
        r = best(b, lambda x: x['year'] == y and x['lod'] == lod and (tex is None or not x['texture']))
        if r and r['format'] == '3D Tiles': return r
def one(kv):
    c, v = kv; b = bldg(v)
    if not b: return None
    # some cities leave the small buildings out of the detailed set: then the plain set is needed as well
    leaves = lambda t: sum(map(leaves, t['children'])) if t.get('children') else 1
    try:
        s = json.loads(get(b['url'])); r = s['root']['boundingVolume']['region']; p1 = None
        if b['lod'] == '2':
            p1 = best(v, lambda x: x['type_en'] == 'bldg' and x['year'] == b['year'] and x['lod'] == '1' and x['format'] == '3D Tiles')
            if p1 and leaves(json.loads(get(p1['url']))['root']) == leaves(s['root']): p1 = None
    except Exception as e: print('skipped', c, b['city'], e); return None
    bb = [round(math.degrees(a), 4) for a in r[:4]]; cut = lambda x: x['url'][len(P):] if x else ''
    mv = lambda t, lod=None: cut(best(v + ([y for y in by.get(b['city_code'], [])] if b['ward_code'] else []), lambda x: x['type_en'] == t and x['format'] == 'MVT' and (lod is None or x['lod'] == lod)))
    m = re.search(r'/\d{5}_([a-z0-9-]+?)-(?:shi|ku|machi|cho|mura|son)_', b['url']); rom = m.group(1).capitalize() if m else ''
    w = re.search(r'3dtiles_\d{5}_([a-z0-9-]+?)-ku_', b['url'])
    return [(b['city'] if b['city'] != b['ward'] else '') + (b['ward'] or ''), (rom + (' ' + w.group(1).capitalize() if w and b['ward'] else '')).strip(), b['pref'], *bb, int(b['lod']), b['year'], cut(b), cut(p1), mv('luse'), mv('wtr', '0') or mv('wtr'), mv('tran', '1')]
with cf.ThreadPoolExecutor(10) as ex: R = [r for r in ex.map(one, sorted(by.items())) if r]
json.dump({'p': P, 'c': R}, open('maps/cities.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(R), 'cities'); print(R[0]); print([r for r in R if '千代田' in r[0]]); print(sum(bool(r[11]) for r in R), 'with land use', sum(bool(r[12]) for r in R), 'with water', sum(bool(r[13]) for r in R), 'with roads', sum(bool(r[10]) for r in R), 'need both sets')

#!/usr/bin/env python3
"""Compare the walking routes of three open-source OpenStreetMap routers on the user's real walks.

Valhalla (valhalla1.openstreetmap.de) is what the app uses. OSRM with the foot profile
(routing.openstreetmap.de, the router of openstreetmap.org) and BRouter (brouter.de, which
OsmAnd can also use) are the two others. For each walk it prints the length, the turns each
router would say, and how much of the paths are the same (points within 12 m of the other route).

Usage: python3 tests/compare_routers.py [walk-name ...]
"""
import json, math, sys, time, urllib.parse, urllib.request

WALKS = {
    'cer': ('Čerešňová 11 -> Lesná 6 (Nové Zámky)', (47.975534, 18.155965), (47.976629, 18.160866)),
    'nz': ('Lesná 6 -> G. Bethlena 30 (Nové Zámky)', (47.97663, 18.160866), (47.9793543, 18.1627105)),
    'vaj': ('Vajanského -> Lesná 6 (Nové Zámky)', None, (47.976629, 18.160866)),
    'stan': ('Stanica Nové Zámky -> Lesná 6', (47.99540, 18.17300), (47.976629, 18.160866)),
    'rich': ('Richman -> Katedra žurnalistiky (Bratislava)', (48.14162, 17.115927), (48.1428894, 17.1141576)),
    'saf': ('Šafárikovo nám. (električka) -> Katedra žurnalistiky', (48.1408515, 17.1161926), (48.1428894, 17.1141576)),
}
UA = {'User-Agent': 'direction-assistant-route-comparison/1.0'}


def get(url, data=None):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, data=data, headers=dict(UA, **({'Content-Type': 'application/json'} if data else {})))
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            err = e
            time.sleep(2 + attempt * 3)
    raise err


def hav(a, b):
    R = 6371000.0
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def decode6(s, prec=6):
    pts, i, lat, lon, f = [], 0, 0, 0, 10 ** prec
    while i < len(s):
        for k in range(2):
            shift = res = 0
            while True:
                b = ord(s[i]) - 63; i += 1
                res |= (b & 0x1f) << shift; shift += 5
                if b < 0x20: break
            d = ~(res >> 1) if res & 1 else res >> 1
            if k == 0: lat += d
            else: lon += d
        pts.append((lat / f, lon / f))
    return pts


def seg_dist(p, a, b):
    # metres from p to the segment a-b (flat approximation, fine for a few hundred metres)
    kx = 111320 * math.cos(math.radians(p[0])); ky = 110540
    ax, ay = (a[1] - p[1]) * kx, (a[0] - p[0]) * ky
    bx, by = (b[1] - p[1]) * kx, (b[0] - p[0]) * ky
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, -(ax * dx + ay * dy) / L))
    return math.hypot(ax + t * dx, ay + t * dy)


def densify(pts, step=5):
    out = []
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(hav(a, b) // step))
        for k in range(n):
            out.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    out.append(pts[-1])
    return out


def share(a, b, tol=12):
    """Share of route a (by length) that lies within tol metres of route b."""
    pa = densify(a)
    near = sum(1 for p in pa if min(seg_dist(p, x, y) for x, y in zip(b, b[1:])) <= tol)
    return near / len(pa)


def side(angle):
    a = abs(angle)
    w = 'vpravo' if angle > 0 else 'vľavo'
    if a < 25: return None
    if a < 60: return 'mierne ' + w
    if a < 135: return w
    return 'ostro ' + w


def valhalla(s, e):
    j = {'locations': [{'lat': s[0], 'lon': s[1]}, {'lat': e[0], 'lon': e[1]}], 'costing': 'pedestrian',
         'directions_options': {'language': 'sk-SK', 'units': 'kilometers'}}
    d = get('https://valhalla1.openstreetmap.de/route', json.dumps(j).encode())
    leg = d['trip']['legs'][0]
    turns = []
    for m in leg['maneuvers'][1:-1]:
        turns.append('%s (%d m)' % (m['instruction'].rstrip('.'), round(m['length'] * 1000)))
    return round(d['trip']['summary']['length'] * 1000), decode6(leg['shape']), turns


def osrm(s, e):
    u = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/%f,%f;%f,%f?steps=true&overview=full&geometries=geojson' % (s[1], s[0], e[1], e[0])
    d = get(u)
    r = d['routes'][0]
    turns = []
    for st in r['legs'][0]['steps'][1:-1]:
        m = st['maneuver']
        if m['type'] in ('new name', 'continue') and m.get('modifier') in ('straight', None): continue
        mod = {'left': 'vľavo', 'right': 'vpravo', 'slight left': 'mierne vľavo', 'slight right': 'mierne vpravo',
               'sharp left': 'ostro vľavo', 'sharp right': 'ostro vpravo', 'straight': 'rovno', 'uturn': 'otočte sa'}.get(m.get('modifier'), m.get('modifier'))
        turns.append('%s%s (%d m)' % (mod, (' na ' + st['name']) if st.get('name') else '', round(st['distance'])))
    pts = [(c[1], c[0]) for c in r['geometry']['coordinates']]
    return round(r['distance']), pts, turns


BR_CMD = {1: 'rovno', 2: 'vľavo', 3: 'mierne vľavo', 4: 'ostro vľavo', 5: 'vpravo', 6: 'mierne vpravo',
          7: 'ostro vpravo', 8: 'držte sa vľavo', 9: 'držte sa vpravo', 10: 'otočte sa', 11: 'otočte sa', 12: 'otočte sa'}


def brouter(s, e, profile='hiking-mountain'):
    u = 'https://brouter.de/brouter?lonlats=%f,%f|%f,%f&profile=%s&alternativeidx=0&format=geojson&timode=2' % (s[1], s[0], e[1], e[0], profile)
    d = get(u)
    f = d['features'][0]
    turns = ['%s (%d m)' % (BR_CMD.get(h[1], 'príkaz %d' % h[1]), round(h[3])) for h in f['properties'].get('voicehints', [])]
    pts = [(c[1], c[0]) for c in f['geometry']['coordinates']]
    return int(f['properties']['track-length']), pts, turns


def geocode(q):
    d = get('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + urllib.parse.quote(q))
    return (float(d[0]['lat']), float(d[0]['lon']))


def main(names):
    for key in names or WALKS:
        title, s, e = WALKS[key]
        if s is None: s = geocode('Vajanského, Nové Zámky')
        print('=' * 78); print(title, ' start %.6f,%.6f' % s)
        res = {}
        for name, fn in (('Valhalla (vaša aplikácia)', valhalla), ('OSRM chodec', osrm), ('BRouter turistika', brouter)):
            try:
                res[name] = fn(s, e)
            except Exception as ex:
                print('  %s: chyba %s' % (name, ex)); continue
            time.sleep(1)
        base = res.get('Valhalla (vaša aplikácia)')
        for name, (L, pts, turns) in res.items():
            same = ''
            if base and name != 'Valhalla (vaša aplikácia)':
                same = ', rovnaké s Valhallou: %d %% / %d %%' % (round(100 * share(pts, base[1])), round(100 * share(base[1], pts)))
            print('  %-26s %5d m, pokynov %d%s' % (name, L, len(turns), same))
            for x in turns: print('      - ' + x)


if __name__ == '__main__':
    main(sys.argv[1:])

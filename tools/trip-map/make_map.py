# Draws content/blog/tv-keeps-gpu-awake/trip.svg: Montreal to Ottawa, about what an
# electric car drives on the 33 kWh the TV wastes in a year, in the site's diagram style.
#
# Data, downloaded next to this script before running it:
#   ott.json           the driving route Montreal-Ottawa, from
#                      the OSRM demo server (OpenStreetMap data, ODbL):
#                      https://router.project-osrm.org/route/v1/driving/<lon,lat;lon,lat>?overview=full&geometries=geojson
#   ne_10m_*.json      Natural Earth (public domain), from
#                      https://github.com/nvkelso/natural-earth-vector/tree/master/geojson:
#                      ocean (the St. Lawrence is part of it up to Montreal), rivers,
#                      province and country borders.
#
# Run: python make_map.py ../../content/blog/tv-keeps-gpu-awake/trip.svg
import json, math, sys
LON0, LON1, LAT0, LAT1 = -76.05, -73.0, 45.05, 45.95
W = 720.0
KX = math.cos(math.radians(45.5))
K = W / ((LON1 - LON0) * KX)
H = (LAT1 - LAT0) * K

def xy(lon, lat):
    return ((lon - LON0) * KX * K, (LAT1 - lat) * K)

def inside(lon, lat, m=0.3):
    return LON0 - m <= lon <= LON1 + m and LAT0 - m <= lat <= LAT1 + m

def runs(coords):
    run = []
    for lon, lat in coords:
        if inside(lon, lat):
            run.append((lon, lat))
        elif run:
            yield run; run = []
    if run:
        yield run

def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1e-9
    i, dmax = 0, 0.0
    for k in range(1, len(pts) - 1):
        d = abs(dy * pts[k][0] - dx * pts[k][1] + x2 * y1 - y2 * x1) / n
        if d > dmax:
            i, dmax = k, d
    if dmax > eps:
        return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]

def path(coords, eps=0.6):
    out = []
    for run in runs(coords):
        p = rdp([xy(*c) for c in run], eps)
        if len(p) >= 2:
            out.append('M' + ' L'.join('%.1f,%.1f' % q for q in p))
    return ' '.join(out)

def lines(geom):
    if not geom: return []
    t, c = geom['type'], geom['coordinates']
    if t == 'LineString': return [c]
    if t == 'MultiLineString': return c
    if t == 'Polygon': return [c[0]]
    if t == 'MultiPolygon': return [p[0] for p in c]
    return []

def features(name, keep):
    d = json.load(open(name + '.json', encoding='utf-8'))
    for f in d['features']:
        if keep(f['properties']):
            for l in lines(f['geometry']):
                p = path(l)
                if p:
                    yield p


def clip_ring(ring, m=0.3):
    # Sutherland-Hodgman against the map box plus a margin, which the viewBox hides.
    xmin, xmax, ymin, ymax = LON0 - m, LON1 + m, LAT0 - m, LAT1 + m
    def clip(pts, inside, cross):
        out = []
        for i in range(len(pts)):
            a, b = pts[i - 1], pts[i]
            if inside(b):
                if not inside(a): out.append(cross(a, b))
                out.append(b)
            elif inside(a):
                out.append(cross(a, b))
        return out
    def at_x(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))
    def at_y(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)
    pts = [tuple(p) for p in ring]
    for inside, cross in ((lambda p: p[0] >= xmin, at_x(xmin)), (lambda p: p[0] <= xmax, at_x(xmax)),
                          (lambda p: p[1] >= ymin, at_y(ymin)), (lambda p: p[1] <= ymax, at_y(ymax))):
        if not pts: break
        pts = clip(pts, inside, cross)
    return pts

def water():
    d = json.load(open('ne_10m_ocean.json', encoding='utf-8'))
    out = []
    for f in d['features']:
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polys:
            for ring in poly:
                pts = clip_ring(ring)
                if len(pts) >= 3:
                    if pts[0] == pts[-1]:
                        pts = pts[:-1]
                    # Simplify the ring open: with equal ends, every point would look 0 px away.
                    p = rdp([xy(*c) for c in pts], 0.5)
                    out.append('M' + ' L'.join('%.1f,%.1f' % q for q in p) + ' Z')
    return out

sea = water()
rivers = list(features('ne_10m_rivers_lake_centerlines', lambda p: p.get('name') in ('St. Lawrence', 'Ottawa', 'Richelieu')))
borders = list(features('ne_10m_admin_1_states_provinces_lines', lambda p: True))
country = list(features('ne_10m_admin_0_boundary_lines_land', lambda p: True))

def route(name):
    return json.load(open(name + '.json'))['routes'][0]['geometry']['coordinates']

ott = route('ott')
cities = {'Montréal': (-73.5673, 45.5017), 'Ottawa': (-75.6972, 45.4215)}
C = {k: xy(*v) for k, v in cities.items()}
mid = xy(*ott[len(ott) // 2])

o = []
o.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" role="img" aria-labelledby="tr-title tr-desc">' % (W, round(H)))
o.append('  <title id="tr-title">180 km of driving, on a map</title>')
o.append('  <desc id="tr-desc">A map of the area between Montréal and Ottawa. A route goes from Montréal to Ottawa along the Ottawa River, 198 km, about what 33 kWh gives a Hyundai Kona Electric.</desc>')
o.append('  <!-- Generated by tools/trip-map/make_map.py: route from OpenStreetMap (OSRM), rivers and borders from Natural Earth. -->')
for p in country + borders:
    o.append('  <path class="dg-map-border" d="%s"/>' % p)
o.append('  <path class="dg-map-lake" fill-rule="evenodd" d="%s"/>' % ' '.join(sea))
for p in rivers:
    o.append('  <path class="dg-map-river" d="%s"/>' % p)
o.append('  <path class="dg-map-route" d="%s"/>' % path(ott, 0.4))
for name, (x, y) in C.items():
    o.append('  <circle class="dg-map-city" cx="%.1f" cy="%.1f" r="5"/>' % (x, y))
lab = {'Montréal': (10, 20, 'start'), 'Ottawa': (-4, 22, 'middle')}
for name, (dx, dy, anchor) in lab.items():
    x, y = C[name]
    o.append('  <text class="dg-title" x="%.1f" y="%.1f" text-anchor="%s">%s</text>' % (x + dx, y + dy, anchor, name))
o.append('  <text class="dg-note" x="%.1f" y="%.1f" text-anchor="middle">198 km</text>' % (mid[0], mid[1] - 14))
o.append('  <text class="dg-heading" x="%.1f" y="%.1f">Québec</text>' % xy(-74.6, 45.85))
o.append('  <text class="dg-heading" x="%.1f" y="%.1f">Ontario</text>' % xy(-75.6, 45.12))
o.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
print('size', W, round(H), 'bytes', sum(len(l) for l in o))

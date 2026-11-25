"""Rule-based local building types for Raseiniai -> research/housetypes/types.json {way index: type}.

usage: python3 research/housetypes/classify.py      (needs features.json from features.py; stdlib only)
Validates against the photo-matched street looks (pipeline/streets/*.json) and the landmark steps, prints the confusion
matrix, and runs an assert self-check.
"""
import collections, glob, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
TYPES = ['block', 'midrise', 'house_soviet', 'house_wood', 'house_new', 'outbuilding', 'retail', 'public', 'industrial']
# PASK codes, read off the named buildings they cover (see the report): 110/120 houses, 140/150 apartments, 210 administration,
# 212/214/216 trade and services, 218 transport, 220 garages, 222/224 production/storage, 225 culture, 228 health,
# 234 religion, 240 auxiliary farm, 264/294/296 farm, 266 garden house, 292 school/sport, 590 structures
OUT = {'220', '240', '266', '590', 'pa23', 'pa58', 'pa6'}
OUT_OSM = {'shed', 'garage', 'garages', 'farm_auxiliary', 'greenhouse', 'roof', 'carport', 'barn', 'hut', 'ruins', 'stable'}
FLATS = {'140', '150'}
HOUSES = {'110', '120'}
RETAIL = {'212', '214', '216'}
PUBLIC = {'210', '218', '225', '228', '230', '232', '234', '236', '292', '202'}
INDUSTRY = {'222', '224', '264', '294', '296'}
CIVIC = ('mokykl', 'gimnazij', 'ligonin', 'centras', 'savivaldyb', 'teismas', 'komisariat', 'bibliotek', 'darželi', 'bažnyč', 'cerkv', 'koplyč', 'stotis')


def classify(f):
    a, h, pask, osm = f['area'], f['wall'], f['pask'], f['osm']
    nm = (f['name'] or '').lower()
    if (f['bld2'] in ('g', 'h', 'f', 'a') or osm in OUT_OSM or pask in OUT) and (h or 0) < 5:  # bld2Look: measured 2-storey stays
        garage = f['bld2'] == 'g' or pask in ('220', 'pa23') or osm in ('garage', 'garages', 'carport')
        return 'industrial' if a >= 250 and not garage else 'outbuilding'
    if pask == '210' and f['dist'] > 900:  # administration codes outside the centre are company yards and workshops
        return 'industrial' if a >= 120 else 'outbuilding'
    if any(k in nm for k in CIVIC) or osm in ('school', 'church', 'chapel', 'public', 'civic', 'kindergarten', 'hospital') or pask in PUBLIC:
        return 'public' if a >= 60 else 'outbuilding'
    if f['shop'] or osm in ('retail', 'commercial', 'office', 'kiosk') or pask in RETAIL:
        return 'retail' if a >= 25 else 'outbuilding'
    if osm in ('industrial', 'warehouse', 'service') or pask in INDUSTRY:
        return 'industrial' if a >= 60 else 'outbuilding'
    if a < 40 or (a < 60 and (h or 0) < 2.8) or f['bld2'] == 's' or pask in ('pa0', None) and a < 120 and (h or 0) < 2.6:
        return 'outbuilding'
    hh = h if h is not None else (3.2 if f['bld2'] == 'm' else 4)
    flats = pask in FLATS or osm == 'apartments'
    if hh >= 11 and a >= 250 and (flats or pask in ('pa0', None) and f['rect'] >= .9 and f['aspect'] >= 2):
        return 'block'
    if hh >= 6.5 and a >= 500 and not flats and pask not in HOUSES:
        return 'industrial'
    if flats and hh >= 5.5 and a >= 120 or hh >= 6.5 and a >= 200 and pask not in HOUSES:
        return 'midrise'
    if a >= 500 and pask not in HOUSES:
        return 'industrial'
    if pask not in HOUSES and not flats and f['added']:
        return 'outbuilding'
    tile = f['roof_cls'] in ('clay tile', 'standing seam') and (f['roof_conf'] or 0) >= .5
    dark = f.get('lum') is not None and f['lum'] < 105
    if (tile or dark) and (f['corners'] >= 6 or f['dist'] > 1500 or a >= 150):
        return 'house_new'
    if a <= 120 and hh <= 5 and f['dist'] < 1000 and f['corners'] <= 8 and not tile:
        return 'house_wood'
    return 'house_soviet'


def panel(f):
    return f['corners'] <= 4 and f['roof'] == 'flat' and f['obb_w'] <= 13.5 and f['obb_l'] >= 40


# gold types of the landmark steps (their reports describe each building)
LM_GOLD = {'c92': 'public', 'c219': 'public', 'c171': 'public', 'c2159': 'public', 'c2683': 'public', 'c170': 'public', 'c2158': 'public',
           'c19': 'public', 'c5290': 'public', 'c2475': 'public', 'c3293': 'retail', 'c2134': 'retail', 'c2181': 'retail', 'c8100': 'retail',
           'c2940': 'retail', 'c2904': 'midrise', 'c2909': 'midrise', 'c2467': 'house_wood'}


def gold(look, f):
    """Reference type from a photo-matched look: the facade material is what the photo adds; size/use come from the data."""
    s = look.get('sty'); h = look.get('h') or f['wall'] or 0; a = f['area']; pask = f['pask']
    if s == 'shop' and not (pask in FLATS and h >= 5.5): return 'retail'
    if s in ('industrial', 'corrugated'): return 'industrial' if a >= 120 else 'outbuilding'
    if s in ('sheet', 'none'): return 'outbuilding' if a < 120 else 'retail' if pask in RETAIL else 'industrial'
    if s in ('panel', 'block') or h >= 11 and a >= 250 and pask not in PUBLIC | RETAIL: return 'block'
    if a < 40: return 'outbuilding'
    if pask in PUBLIC: return 'public'
    if pask in RETAIL: return 'retail'
    if s in ('wood', 'plank'): return 'house_wood'
    if pask in FLATS and h >= 5.5 and a >= 120 or pask not in HOUSES and h >= 6.5 and a >= 200: return 'midrise'
    if s in ('brick', 'silicate'): return 'house_soviet'
    # street-file roof colours are often palette guesses that the orthophoto contradicts, so a plastered house's era stays unknown
    return 'house'


FAMILY = {'house_soviet': 'house', 'house_wood': 'house', 'house_new': 'house', 'house': 'house', 'block': 'flats', 'midrise': 'flats'}
MAT = {'plaster': 'plaster', 'old': 'plaster', 'brick': 'masonry', 'silicate': 'masonry', 'wood': 'wood', 'plank': 'wood',
       'panel': 'panel', 'block': 'panel', 'shop': 'shop', 'glass': 'shop', 'sheet': 'metal', 'corrugated': 'metal', 'industrial': 'metal', 'none': 'metal'}


# facade material families per type, fitted to the photo-matched looks (rounded; see the report). A type fixes form, roof and
# windows; the wall material inside it stays a weighted pick, because no input can see it.
MIX = {'block': {'masonry': .45, 'panel': .3, 'plaster': .25}, 'midrise': {'plaster': .55, 'masonry': .2, 'shop': .15, 'wood': .1},
       'house_soviet': {'plaster': .43, 'masonry': .42, 'wood': .12, 'metal': .03}, 'house_wood': {'plaster': .36, 'masonry': .3, 'wood': .26, 'metal': .08},
       'house_new': {'plaster': .6, 'masonry': .28, 'wood': .12}, 'outbuilding': {'metal': .42, 'wood': .26, 'masonry': .15, 'plaster': .1, 'shop': .07},
       'retail': {'plaster': .5, 'shop': .25, 'masonry': .1, 'metal': .1, 'panel': .05}, 'public': {'plaster': .75, 'shop': .1, 'masonry': .15},
       'industrial': {'metal': .6, 'plaster': .3, 'wood': .05, 'panel': .05}}


def base_kind(f):
    """Rough re-implementation of today's buildingSpec kind (plus bld2Look), as {family: odds}; 260-900 m2 unknowns are a coin flip."""
    a, osm, nm, c = f['area'], f['osm'], (f['name'] or '').lower(), f['bld2']
    if c in ('g', 'h', 'a') or c in ('f', 's') and a < 150: return {'outbuilding': 1}
    if c in ('f', 's'): return {'industrial': 1}
    if any(k in nm for k in CIVIC) or f['amenity'] == 'place_of_worship': return {'public': 1}
    if osm in OUT_OSM: return {'outbuilding': 1}
    if osm in ('house', 'detached', 'semidetached_house', 'bungalow', 'cabin', 'terrace'): return {'house': 1}
    if osm == 'apartments': return {'flats': 1}
    if osm in ('industrial', 'warehouse', 'service'): return {'industrial': 1}
    if f['shop'] or osm in ('retail', 'commercial', 'office'): return {'retail': 1}
    if osm in ('school', 'church', 'chapel'): return {'public': 1}
    return {'outbuilding': 1} if a < 45 else {'house': 1} if a < 260 else {'industrial': 1} if a > 900 else {'flats': .5, 'retail': .5}


def base_mix(f):
    """Rough re-implementation of what buildingSpec + facadeRefine + bld2Look pick today, as material-family odds."""
    a, h, c, osm = f['area'], f['wall'] or 4, f['bld2'], f['osm']
    if c == 'g': return {'metal': .45, 'panel': .3, 'masonry': .25}
    if c in ('f', 's'): return {'metal': .55, 'panel': .45} if a >= 150 else {'wood': .4, 'metal': .3, 'masonry': .3}
    if c == 'a': return {'wood': .55, 'plaster': .25, 'masonry': .2}
    if c == 'h': return {'shop': 1}
    if osm in OUT_OSM or a < 45: return {'metal': 1}
    if f['shop']: return {'shop': 1}
    if a > 900 or osm in ('industrial', 'warehouse', 'service'): return {'metal': 1}
    if a >= 260: return {'shop': .5, 'panel': .25, 'masonry': .25}
    if f['dist'] < 380 and h > 5: return {'shop': .3, 'plaster': .7}
    return {'wood': .3, 'plaster': .5, 'masonry': .2} if h < 4.5 else {'plaster': .8, 'masonry': .2}


def labels():
    L = {}
    for p in glob.glob(os.path.join(ROOT, 'pipeline/streets/*.json')):
        if not os.path.basename(p).startswith('_'): L.update(json.load(open(p)).get('looks', {}))
    return L


def main():
    F = json.load(open(os.path.join(HERE, 'features.json')))
    T = {i: classify(f) for i, f in F.items()}
    json.dump(T, open(os.path.join(HERE, 'types.json'), 'w'), separators=(',', ':'), sort_keys=True)
    L = labels()
    G = {k: gold(v, F[k[1:]]) for k, v in L.items() if k[1:] in F}
    G.update({k: v for k, v in LM_GOLD.items() if k[1:] in F})
    noisy = {k for k, v in L.items() if v.get('h') and F[k[1:]]['wall'] and abs(v['h'] - F[k[1:]]['wall']) > 4}
    pairs = [(g, T[k[1:]]) for k, g in G.items() if k not in noisy]
    fine = [(g, p) for g, p in pairs if g != 'house']
    cm = collections.Counter(fine)
    acc = sum(g == p for g, p in fine) / len(fine)
    fam = sum(FAMILY.get(g, g) == FAMILY.get(p, p) for g, p in pairs) / len(pairs)
    print('counts', dict(collections.Counter(T.values()).most_common()))
    print('labelled %d, skipped as height-noisy %d, era-unknown plaster houses %d' % (len(G), len(noisy), sum(g == 'house' for g, p in pairs)))
    w = max(map(len, TYPES)) + 1
    print('gold \\ pred'.ljust(w) + ''.join(t[:7].rjust(8) for t in TYPES) + '   n  recall')
    for g in TYPES:
        n = sum(cm[(g, p)] for p in TYPES)
        if n: print(g.ljust(w) + ''.join(str(cm[(g, p)]).rjust(8) for p in TYPES) + str(n).rjust(4) + ('%7.2f' % (cm[(g, g)] / n)))
    print('accuracy (9 types) %.3f on %d   family accuracy (house / flats / outbuilding / retail / public / industrial) %.3f on %d' % (acc, len(fine), fam, len(pairs)))
    bfam = sum(base_kind(F[k[1:]]).get(FAMILY.get(g, g), 0) for k, g in G.items() if k not in noisy) / len(pairs)
    print('family accuracy of today\'s buildingSpec kind on the same buildings %.3f' % bfam)
    mats = [(k, MAT[v['sty']]) for k, v in L.items() if v.get('sty') in MAT and k[1:] in F]
    typed = sum(MIX[T[k[1:]]].get(m, 0) for k, m in mats) / len(mats)
    base = sum(base_mix(F[k[1:]]).get(m, 0) for k, m in mats) / len(mats)
    cv = []  # mixes refitted on half the looks (by id parity), scored on the other half
    for side in (0, 1):
        cnt = collections.defaultdict(collections.Counter)
        for k, m in mats:
            if int(k[1:]) % 2 == side: cnt[T[k[1:]]][m] += 1
        test = [(k, m) for k, m in mats if int(k[1:]) % 2 != side]
        cv += [cnt[T[k[1:]]][m] / max(1, sum(cnt[T[k[1:]]].values())) for k, m in test]
    print('wall material odds on %d looks: today %.3f, typed MIX %.3f, typed refitted 2-fold %.3f' % (len(mats), base, typed, sum(cv) / len(cv)))
    return F, T, L, G, acc, fam, base, typed


if __name__ == '__main__':
    F, T, L, G, acc, fam, base, typed = main()
    b0 = dict(area=100, wall=4, pask='110', osm='yes', name=None, shop=None, amenity=None, bld2=None, added=False, roof='gable',
                roof_cls='asbestos', roof_conf=.8, lum=150, corners=4, dist=2000, obb_w=8, obb_l=12)
    ck = lambda **k: classify(dict(b0, **k))
    assert ck() == 'house_soviet' and ck(dist=600) == 'house_wood' and ck(roof_cls='clay tile', corners=8) == 'house_new'
    assert ck(area=700, wall=15, pask='140') == 'block' and ck(area=300, wall=8, pask='140') == 'midrise'
    assert ck(osm='garages', area=30) == 'outbuilding' and ck(pask='220', area=400, wall=2.6) == 'outbuilding' and ck(pask='240', area=400, wall=3) == 'industrial' and ck(pask='212', area=800, wall=6) == 'retail' and ck(pask='222', area=900) == 'industrial'
    assert ck(name='Raseinių ligoninė', pask=None, area=2000, wall=12) == 'public' and ck(area=25, pask=None) == 'outbuilding'
    assert panel(dict(b0, corners=4, roof='flat', obb_w=12.5, obb_l=58)) and not panel(dict(b0, corners=36, roof='flat', obb_w=19, obb_l=51))
    assert set(T.values()) <= set(TYPES) and len(T) == len(F)
    assert acc >= .6 and fam >= .8 and typed > base, (acc, fam, typed, base)
    assert all(abs(sum(m.values()) - 1) < 1e-9 for m in MIX.values()) and set(MIX) == set(TYPES)
    print('self-check ok')

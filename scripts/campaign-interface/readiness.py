"""Verify each party edition against the maps and figures the server actually imports."""
import argparse
from hashlib import sha256
from collections import Counter
from pathlib import Path
from sources import ROOT, CAMPAIGNS, THEMES, read, builtin, authored
from table_art import table_art
from story_art import story_pages


def check_files(rows, root):
    for row in rows:
        path = root / (row.get('source') or row['file'])
        content = path.read_bytes()
        assert content[:4] == b'RIFF' and content[8:12] == b'WEBP', path
        assert sha256(content).hexdigest() == row['sha256'], path


def authored_counts(slug):
    folder = ROOT / 'fixtures/campaign-library' / slug
    data = read(folder / 'library.json')
    check_files(data['pictures'], ROOT)
    heroes, foes, grounds, encounters, pins, npcs = (set() for _ in range(6))
    foe_art = set()
    for v in data['variants']:
        id = v['id']
        package = read(folder / v['file'])
        kinds = {e['key']: e['kind'] for e in package['entities']}
        bindings = {}
        for row in data['pictures']:
            for key in row['subjects'].get(id, []):
                assert key in kinds, (slug,id,key)
                bindings.setdefault((key,row['purpose']), []).append(row)
        def needs(key, purpose):
            assert (key,purpose) in bindings, (slug,id,key,purpose)
        def distinct(keys):
            pictures = {}
            for purpose in ['image','figure']:
                seen = {}
                for key in keys:
                    matches = [r for r in bindings.get((key,purpose), [])
                               if purpose == 'figure' or r['variant'] == 'reference']
                    assert len(matches) == 1, (slug,id,key,purpose)
                    digest = matches[0]['sha256']
                    assert digest not in seen, (slug,id,key,purpose,'duplicate',seen.get(digest))
                    seen[digest] = key
                    pictures[key,purpose] = digest
            return {k: (pictures[k,'image'], pictures[k,'figure']) for k in keys}
        distinct([key for key, kind in kinds.items() if kind in ('character','npc')])
        for key, kind in kinds.items():
            if kind=='npc':
                needs(key,'image')
                needs(key,'figure')
                npcs.add(key)
        needs('world-map', 'image')
        assert len(package['maps']) == 1, (slug,id)
        for pin in package['maps'][0]['pins']:
            assert kinds.get(pin['place'])=='location', (slug,id,pin)
            pins.add(pin['place'])
        for hero in package['party']:
            needs(hero, 'image')
            needs(hero, 'figure')
            heroes.add(hero)
        for enc in package['encounters']:
            opponents = [f['entity'] for f in enc['combatants'] if f['side'] == 'hostile']
            pairs = distinct([*package['party'], *opponents])
            foe_art.update(pairs[k] for k in opponents)
            needs(enc['location'], 'battle-map')
            encounters.add(enc['key'])
            grounds.add(enc['location'])
            for combatant in enc['combatants']:
                if combatant['side'] == 'hostile':
                    needs(combatant['entity'],'figure')
                    foes.add(combatant['entity'])
        for key in package['party']:
            assert any(p['holder'] == key for p in package['possessions']), (slug,id,key,'inventory')
    # Party size can change both a slot's role and the slot occupied by one actor.
    # Count their actual looks, independent of the number of different slot keys.
    for purpose in (0, 1):
        assert len({pair[purpose] for pair in foe_art}) == len(foe_art), (slug, 'ambiguous opponent art')
    return len(data['variants']), len(pins), len(grounds), len(encounters), len(heroes), len(foes), len(npcs), len(foe_art)


def builtin_counts(slug):
    root = ROOT / 'fixtures' / (slug+'-ru')
    data = builtin(slug)
    art = table_art(slug)
    folder=ROOT/'fixtures'/('ravenford-ru' if slug=='ravenford' else 'hollowmere')/'assets'
    check_files(read(folder/'manifest.json')['assets'], folder)
    heroes = {k for k,e in data['entities'].items() if e['kind']=='character'}
    npcs = {k for k,e in data['entities'].items() if e['kind']=='npc'}
    assert npcs <= art['references'].keys() and npcs <= art['figures'].keys(), slug
    encounters = data['encounters']
    foes = {f['entityId'] for enc in encounters for f in enc['foes']}
    groups = [heroes | npcs, foes]
    for encounter in encounters:
        opponents = [foe['entityId'] for foe in encounter['foes']]
        groups.append([*heroes, *opponents])
    for keys in groups:
        for kind in ['references', 'figures']:
            assert len({sha256(art[kind][key].read_bytes()).digest() for key in keys}) == len(keys), (slug, kind)
    grounds = {e['locationId'] for e in encounters}
    assert heroes <= art['references'].keys() and heroes|foes <= art['figures'].keys(), slug
    assert grounds <= art['grounds'].keys(), slug
    pins={p['placeId'] for f in root.glob('*-seed.json') for c in read(f)['commands']
          if c['type']=='SetMapPins' for p in c['pins']}
    assert pins and art['atlas'].is_file(), slug
    return 1,len(pins),len(grounds),len(encounters),len(heroes),len(foes),len(npcs),len(foes)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--matrix',type=Path)
    args=parser.parse_args()
    themes=read(THEMES/'catalog.json')
    assert {t['id'] for t in themes}==set(read(ROOT/'fixtures/campaign-library/index.json')['campaigns'])|{'ravenford','hollowmere'}
    evidence = ROOT / 'reports/evidence/campaign-phone-runs.json'
    phones = read(evidence) if args.matrix and evidence.is_file() else {}
    widths = {r['id']: f"{r['chromiumWidth']} / {r['webkitWidth']}" for r in phones.get('campaigns', [])}
    lines=['# Комплектность игровых столов', '',
           'Одна строка соответствует одной истории. Для двух встроенных историй учтён русский стол. '
           'Для противников указаны и игровые идентификаторы, и разные комплекты из портрета и фигурки. '
           'При смене состава другой персонаж может занять ту же позицию, а знакомый противник может перейти на другую. '
           'В каждой встрече проверены разные портреты и фигурки героев и противников. Именной персонаж, '
           'который переходит на сторону противника, сохраняет свой облик. '
           'Книга включает иллюстрации глав и отдельных сцен.', '',
           '| Кампания | Составы | Метки | Боевые карты | Встречи | Герои | Идентификаторы противников | NPC | Облики противников | Иллюстрации книги |',
           '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    if widths:
        lines.insert(-2, f"Телефоны проверены {phones['date']}. Ширина указана в CSS-пикселях для Chromium / WebKit. "
                         "[Записи по всем столам](campaign-phone-runs.json)\n")
        lines[-2] += ' Экран игрока, px |'
        lines[-1] += '---:|'
    totals=Counter()
    seen = {}
    for theme in themes:
        slug=theme['id']
        nums=builtin_counts(slug) if slug in ('ravenford','hollowmere') else authored_counts(slug)
        pack=next(iter(CAMPAIGNS.glob('**/'+slug+'/source/world.json')), None)
        source=authored(pack.parents[1]) if pack else builtin(slug)
        art = table_art(slug)
        references = art['references']
        story = story_pages(slug)
        panels = [path for _, section in story for _, path in section]
        cast = {key for key, e in source['entities'].items() if e['kind'] in ('character', 'npc')}
        portraits = [references[key] for key in cast]
        figures = [art['figures'][key] for key in cast]
        if pack:
            for picture in read(ROOT/'fixtures/campaign-library'/slug/'library.json')['pictures']:
                if picture['file'].startswith('encounter-actor-'):
                    (figures if picture['purpose'] == 'figure' else portraits).append(ROOT / picture['source'])
        else:
            foes = {f['entityId'] for enc in source['encounters'] for f in enc['foes']}
            portraits.extend(references[key] for key in foes)
            figures.extend(art['figures'][key] for key in foes)
        for path in [*portraits, *figures, *panels]:
            digest = sha256(path.read_bytes()).digest()
            assert seen.setdefault(digest, slug) == slug, (slug, path, seen[digest])
        totals.update(illustrations=len(panels))
        for key,entity in source['entities'].items():
            if entity['kind']=='location':
                assert key in references,(slug,key,'location painting')
            if entity['kind'] == 'item':
                image=source['art'].get(key) or source['art'].get(source['notes'].get(key,{}).get('art'))
                assert image and image.is_file(), (slug, key, 'item artwork')
        totals.update(dict(zip(['parties','pins','grounds','encounters','heroes','foes','npcs','foe_art'],nums, strict=True)))
        cells = [*map(str, nums), str(len(panels)), *([widths.get(slug, '—')] if widths else [])]
        lines.append('| ['+theme['names'][0]+'](../../campaigns/interface/'+slug+'.html) | '+' | '.join(cells)+' |')
    if args.matrix: args.matrix.write_text('\n'.join(lines)+'\n')
    print(len(themes),dict(totals))


if __name__=='__main__':
    main()

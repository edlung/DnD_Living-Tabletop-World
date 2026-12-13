"""Use the same manifest as a started table. Subject keys are scoped to each party edition."""
from sources import ROOT, read


def table_art(slug):
    figures, grounds, references = {}, {}, {}
    library = ROOT / 'fixtures/campaign-library' / slug / 'library.json'
    if library.is_file():
        shelf = read(library)
        # Match sources.authored's order. A key can mean a different opponent
        # in a smaller party. Keep the complete cast separately for the gallery.
        editions = {v['id']: v for v in shelf['variants']}
        first = 'original-party' if 'original-party' in editions else shelf['defaultVariant']
        for variant in sorted(editions, key=lambda v: (v != first, v)):
            for row in shelf['pictures']:
                target = ROOT / row['source']
                bucket = figures if row['purpose'] == 'figure' else grounds if row['purpose'] == 'battle-map' else references
                if bucket is references and row['variant'] != 'reference':
                    continue
                for key in row['subjects'].get(variant, []):
                    bucket.setdefault(key, target)
        opponents = []
        pieces = [row for row in shelf['pictures'] if row['file'].startswith('encounter-actor-')
                  and row['purpose'] == 'figure']
        if pieces:
            folder = ROOT / shelf['book']['illustrations']
            actors = read(folder.parent / 'encounter-art/manifest.json')['actors']
            numbers = {}
            for actor, row in zip(actors, pieces, strict=True):
                assert actor['subjects'] == row['subjects'], slug
                role = actor['role']
                numbers[role] = numbers.get(role, 0) + 1
                label = f"{role} · {numbers[role]}"
                opponents.append((label, ROOT / row['source']))
        return dict(figures=figures, grounds=grounds, references=references, atlas=references['world-map'],
                    opponents=opponents,
                    editions={v['label']: library.parent / v['file'] for v in shelf['variants']})
    folders = [ROOT / 'fixtures' / 'ravenford-ru' / 'assets']
    if slug == 'hollowmere':
        folders.insert(0, ROOT / 'fixtures' / 'hollowmere' / 'assets')
    for folder in folders:
        for row in read(folder / 'manifest.json')['assets']:
            bucket = figures if row['purpose'] == 'figure' else grounds if row['purpose'] == 'battle-map' else references
            if bucket is references and row['variant'] != 'reference':
                continue
            for key in row['entityIds']:
                bucket.setdefault(key, folder / row['file'])
    if slug == 'hollowmere':
        active = {e['locationId'] for e in read(ROOT/'fixtures/hollowmere-ru/encounters.json')['encounters']}
        grounds = {key: value for key, value in grounds.items() if key in active}
    return dict(figures=figures, grounds=grounds, references=references,
                atlas=references['ravenford-surroundings' if slug == 'ravenford' else 'fenlands'], editions={})

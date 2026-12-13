"""DM book artwork. Resolve against ordered book keys, never a player entity."""
from hashlib import sha256
from sources import ROOT, read


def story_pages(slug):
    source = ROOT / 'fixtures/campaign-library' / slug
    if source.is_dir():
        folder = ROOT / read(source / 'library.json')['book']['illustrations']
    else:
        source = ROOT / 'fixtures' / (slug + '-ru')
        folder = source / 'story-art'
    book = read(source / 'book.json')
    manifest = read(folder / 'manifest.json')
    plates = {(p['chapter'], p['page']): p for p in manifest['pages']}
    assert len(plates) == len(manifest['pages']), slug
    chapters = []
    seen = set()
    for n, chapter in enumerate(book['chapters'], 1):
        entries = []
        for i, page in enumerate([chapter, *chapter['pages']]):
            plate = plates.pop((chapter['key'], page['key'] if i else None))
            assert plate['file'] == f'{n:02}-{i:02}.webp', (slug, plate)
            assert plate['sheet'] in manifest['sheets'], (slug, plate)
            path = folder / plate['file']
            content = path.read_bytes()
            assert content[:4] == b'RIFF' and content[8:12] == b'WEBP', path
            digest = sha256(content).hexdigest()
            assert digest == plate['sha256'] and digest not in seen, path
            seen.add(digest)
            entries.append((page['title'], path))
        chapters.append((f"{n}. {chapter['title']}", entries))
    assert not plates, slug
    return chapters

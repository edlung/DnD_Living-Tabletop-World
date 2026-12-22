"""Read-only audit of campaign prose against the D&D text standard (docs/CAMPAIGN_TEXT_STANDARD.md).

Usage: python3 -B scripts/campaign-text/audit.py [--json OUT] [--samples N] [slug-filter]
Walks every `campaigns/**/source/*.json`, the shelf's books that have no sources (their DM book)
and the built-in Russian adventures, reads string values by field, and reports rule hits per
campaign. Reference fields (keys, ids, links) are skipped.
"""

from __future__ import annotations

import json
import os
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Fields that hold identifiers or references, never prose.
REFERENCE_FIELDS = {
    'key', 'slug', 'startLocation', 'location', 'parent', 'subjects', 'clues', 'participants',
    'handouts', 'witnesses', 'npc', 'culprit', 'archetype', 'status', 'weather', 'type', 'art',
    'srd', 'holder', 'layout', 'region', 'encounter', 'classId', 'species', 'from', 'to',
    'attackIds', 'engine', 'hero', 'language', 'id', 'ref', 'kind', 'icon', 'audience', 'size', 'level',
    'props', 'person', 'people', 'clue', 'attributedTo', 'informant', 'subject', 'place',
    'encounters', 'looseEncounters', 'roll', 'skill', '$comment', 'terrainKind',
    'stakes', 'scale',
}


IDENTIFIER = re.compile(r'[a-z][a-z0-9-]*')


def is_reference(field: str, value: str | None = None) -> bool:
    """A reference field, or a bare identifier or enum value (`grassland`, `wound`) anywhere."""
    if value is not None and IDENTIFIER.fullmatch(value):
        return True
    return field in REFERENCE_FIELDS or field.endswith(('Id', 'Ids'))
# Text the players hear or hold.
PLAYER_FIELDS = {'readAloud', 'opening', 'pitch', 'setting', 'text', 'appearance', 'ending'}

PLACEHOLDER = '\u0000'
SKILL_CONTEXT = r'(?:\(|Сл\b|СЛ\b|провер|[Мм]удрост|[Ии]нтеллект|броск|спасброс)'

# (rule id, regex, replacement or None, description)
TERMS: list[tuple[str, str, str | None, str]] = [
    ('ac-kb', r'\bКБ\b', 'КД', 'Класс доспеха пишется «КД»'),
    ('dc-caps', r'\bСЛ(?=\s?\d)', 'Сл', 'Сложность пишется «Сл 12»'),
    ('dc-caps-word', r'\bСЛ\b', 'Сл', 'Сложность пишется «Сл»'),
    ('dc-latin', r'\bDC\s?(?=\d)', 'Сл ', 'латинское DC в русском тексте'),
    ('hp-latin', r'(?<![\w-])HP(?![\w-])', None, 'латинское HP в русском тексте — «хиты»'),
    ('perception', r'\bВосприяти[еяю]\b', None, 'навык Perception — «Внимательность»'),
    ('investigation', r'\bРасследовани[еяю]\b(?=\s*(?:\)|Сл|СЛ|,|\d))', None,
     'навык Investigation — «Анализ»'),
    ('animal', r'Обращени[еяю] с животными', None, 'навык — «Уход за животными»'),
    ('arcana', r'\b(?:Тайная магия|Аркан[аы]?)\b', None, 'навык Arcana — «Магия»'),
    ('insight', r'\bИнтуици[яи]\b(?=\s*(?:\)|Сл|СЛ|,|\d))', None, 'навык Insight — «Проницательность»'),
    ('stamina', r'\bВыносливост[ьи]\b(?=\s*(?:\)|\(|Сл|СЛ|,|\d))', None,
     'характеристика — «Телосложение»'),
    ('save-hyphen', r'[Сс]пас-брос', None, '«спасбросок» пишется слитно'),
    ('dice-latin', r'(?<![\w.\-/])\d{0,2}d(?=(?:4|6|8|10|12|20|100)\b)', 'к',
     'кости пишутся как на столе: 1к6, к20'),
    ('fight-card-page', r'на странице стола', None, 'карточка боя — на странице «Стол»'),
    ('rest-prolonged', r'продолжительн\w+ отдых\w*', None, 'в правилах приложения — «долгий отдых»'),
    ('npc-latin', r'(?<![\w-])NPC(?![\w-])', None, '«НИП» или «персонаж мастера»'),
    ('dm-abbrev', r'(?<![\w-])(?:ДМ|DM)(?![\w-])', None, 'мастер — «мастер», не «ДМ»'),
]

READ_ALOUD_MECHANICS = re.compile(
    r'\b(?:Сл|СЛ|КД|КБ)\b|\bпроверк\w*|\bспасброс\w*|\bхит(?:ов|а|ы)?\b|\bбросо?к\w*|\bбросьте\b'
    r'|\bинициатив\w*|\bпреимуществ\w*|\bпомех\w*|\bраунд\w*|\bклетк\w*',
    re.I)
AGENCY = re.compile(
    r'\b[Вв]ы\s+(?:решаете|понимаете,|понимаете|чувствуете|боитесь|хотите|соглашаетесь|бросаетесь|'
    r'достаёте|нападаете|кричите|не можете|не в силах|невольно|улыбаетесь|вздрагиваете|'
    r'успокаиваетесь|радуетесь|сжимаете|отступаете|киваете|узнаёте в нём|вспоминаете)\b')
# A direction to the DM inside a text the book frames as read aloud (stage 3 of the work order
# CAMPAIGN_TEXT_FIXES_2026-12-03): it belongs to the DM's own text of the scene.
DIRECTION = re.compile(
    r'(?:^|[.!?…:;]\s+)(?:[Пп]опросите|[Сс]просите|[Пп]редложите|[Дд]айте|[Оо]тметьте|[Зз]апишите|'
    r'[Пп]окажите|[Рр]аздайте|[Вв]ыдайте|[Пп]оложите|[Вв]ерните|[Уу]точните|[Зз]авершите|'
    r'[Пп]усть\s+(?:каждый|игрок|игроки))\b|\b[Ии]грок(?:и|ов|ам|ами|у|а|ом|е)?\b')
ABBREV = re.compile(r'(?<![\w.])(?:в|веч)\.\s?(?=\d)')
LATIN_WORD = re.compile(r'(?<![\w/#.@-])[A-Za-z][A-Za-z]{2,}(?![\w/.@-])')
KEBAB = re.compile(r'(?<![\w/#.@-])[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?![\w/.@-])')
MINIMUM = {'opening': 200, 'readAloud': 110, 'ending': 45, 'end': 45, 'appearance': 18, 'play': 100,
           'voice': 12}
LATIN_OK = {'XP', 'ImageGen', 'SRD'}


def words(s: str) -> int:
    return len(re.findall(r'[\wЀ-ӿ]+', s))


def sources() -> list[tuple[str, Path]]:
    out = []
    for dp, dn, fn in os.walk(ROOT / 'campaigns'):
        if dp.endswith('/source'):
            camp = str(Path(dp).parent.relative_to(ROOT / 'campaigns'))
            out.append((camp, Path(dp)))
    for name in ('ravenford-ru', 'hollowmere-ru'):
        p = ROOT / 'fixtures' / name
        if p.exists():
            out.append((f'builtin/{name}', p))
    # A book of the shelf written straight into its DM book («Сломанное колесо», «Пропавший караван»).
    written = {camp.split('/')[-1] for camp, _ in out}
    for book in sorted((ROOT / 'fixtures/campaign-library').glob('*/book.json')):
        if book.parent.name not in written:
            out.append((f'shelf/{book.parent.name}', book.parent))
    return sorted(out)


BOOK_ONLY = ('builtin/', 'shelf/')  # no `source/`: the DM book is the text


def holds_records(value) -> bool:
    """A list of records under a key that elsewhere names references (the pocket's `people`)."""
    return isinstance(value, list) and any(isinstance(x, dict) for x in value)


def strings(obj, path='', field=''):
    if isinstance(obj, str):
        if not is_reference(field, obj):
            yield path, field, obj
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from strings(v, f'{path}[{i}]', field)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if not is_reference(k) or holds_records(v):
                yield from strings(v, f'{path}.{k}', k)


def collect_keys(obj, acc: set[str]):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == 'key' and isinstance(v, str):
                acc.add(v)
            collect_keys(v, acc)
    elif isinstance(obj, list):
        for v in obj:
            collect_keys(v, acc)


EXCEPTIONS = json.loads((Path(__file__).parent / 'exceptions.json').read_text('utf-8'))

import depth  # noqa: E402  (its rules use the regexes above)
import routes  # noqa: E402
import dm_word  # noqa: E402
import growth  # noqa: E402
import layers  # noqa: E402


def audit(filter_: str | None = None, samples: int = 3):
    hits: dict[str, Counter] = defaultdict(Counter)
    examples: dict[str, list] = defaultdict(list)
    narrative: dict[str, list[tuple[str, str]]] = defaultdict(list)
    free: dict[str, tuple[int, int]] = {}
    for camp, d in sources():
        if filter_ and filter_ not in camp:
            continue
        files = sorted(p for p in d.rglob('*.json') if 'node_modules' not in p.parts)
        if camp.startswith(BOOK_ONLY):
            files = [p for p in files if p.parent == d and p.name == 'book.json']
        data = {}
        for p in files:
            try:
                data[p] = json.loads(p.read_text('utf-8'))
            except Exception:
                continue
        keys: set[str] = set()
        for v in data.values():
            collect_keys(v, keys)
        keys = {k for k in keys if '-' in k}

        allowed = EXCEPTIONS.get(camp, {})

        def add(rule, p, path, text, m):
            if f'{p.name}{path}' in allowed and rule in ('double-space',):
                return
            hits[camp][rule] += 1
            if len(examples[rule]) < samples * 40:
                a = max(0, m.start() - 50) if m else 0
                examples[rule].append(
                    (camp, f'{p.name}{path}', text[a:(m.end() + 50) if m else 160]))

        for p, obj in data.items():
            for path, field, s in strings(obj):
                for rule, rx, _rep, _desc in TERMS:
                    for m in re.finditer(rx, s):
                        add(rule, p, path, s, m)
                for m in ABBREV.finditer(s):
                    add('abbrev-evening', p, path, s, m)
                for m in dm_word.left(f'{camp}/{p.name}', s):
                    add('dm-word', p, path, s, m)
                for m in KEBAB.finditer(s):
                    add('raw-key' if m.group(0) in keys else 'kebab-latin', p, path, s, m)
                for m in LATIN_WORD.finditer(s):
                    w = m.group(0)
                    if w in LATIN_OK or KEBAB.fullmatch(w):
                        continue
                    add('latin-word', p, path, s, m)
                if '  ' in s:
                    add('double-space', p, path, s, re.search('  ', s))
                if re.search(r'(?<=\s)-(?=\s)', s):
                    add('hyphen-dash', p, path, s, re.search(r'(?<=\s)-(?=\s)', s))
                minimum = MINIMUM.get(field)
                if p.name == 'world.json' and '.locations[' in path and field == 'description':
                    minimum = 30
                if p.name.startswith('handouts') and field == 'text':
                    minimum = 60
                if field == 'readAloud' and '.scenes[' in path:
                    minimum = None  # a scene's read-aloud has its own bounds (depth.py)
                if camp.startswith('shelf/') and (path.startswith('.routes.') or '.pages[' in path):
                    minimum = None  # in a DM book a page is a scene; the routes are checked there
                if '.steps[' in path:
                    minimum = None  # a script step is a line of the scene, not a card (ADR 0110)
                if camp.startswith('builtin/') and not s:
                    minimum = None  # the first two books' clue cards carry no appearance at all
                # A step's `text` is the DM's direction («бой — по вашему решению…»), the same
                # wording in every book; the story lines of a step (look, line, bridge) stay checked.
                if field in depth.NARRATIVE and not ('.steps[' in path and field == 'text'):
                    narrative[camp].append((f'{p.name}{path}', s))
                excepted = f'{p.name}{path}' in allowed
                if minimum and not excepted and p.name != 'table-routes.json' and words(s) < minimum:
                    hits[camp][f'short-{field}'] += 1
                    if len(examples[f'short-{field}']) < 2000:
                        examples[f'short-{field}'].append((camp, f'{p.name}{path}', f'{words(s)} слов'))
                if field == 'play' and not excepted and len(re.findall(r'«[^»]{12,}»', s)) < 2:
                    hits[camp]['play-no-dialogue'] += 1
                    if len(examples['play-no-dialogue']) < 2000:
                        examples['play-no-dialogue'].append((camp, f'{p.name}{path}', s[:120]))
                unquoted = re.sub(r'«[^»]*»', '', s)
                # A script step's look and bridge are read aloud (ADR 0110).
                aloud = field in ('look', 'bridge') and '.steps[' in path
                if field in ('readAloud', 'opening', 'pitch') or aloud:
                    m = READ_ALOUD_MECHANICS.search(unquoted)
                    if m:
                        add('player-mechanics', p, path, s, m)
                if field in ('readAloud', 'opening') or aloud:
                    m = AGENCY.search(unquoted)
                    if m:
                        add('player-agency', p, path, s, m)
                    m = DIRECTION.search(unquoted)
                    if m and p.name != 'table-guide.json':
                        add('read-aloud-direction', p, path, s, m)

        def deep(rule, p, path, detail):
            if f'{p.name}{path}' in allowed and rule in allowed.get('$depth', []):
                return
            hits[camp][rule] += 1
            if len(examples[rule]) < samples * 40:
                examples[rule].append((camp, f'{p.name}{path}', detail))

        by_name = {p: v for p, v in data.items() if p.parent == d}
        if not camp.startswith(BOOK_ONLY):
            for finding in depth.scene_findings(by_name):
                deep(*finding)
            for finding in depth.formula_findings(by_name):
                deep(*finding)
            for finding in routes.route_findings(camp, d):
                deep(*finding)
            for rule, p, path, detail in layers.findings(camp, d, by_name, strings):
                if f'{rule}:{p.name}{path}' not in allowed:  # a layer exception names its rule
                    deep(rule, p, path, detail)
            free[camp] = layers.free_checks(by_name)
        if camp.startswith('shelf/'):
            for finding in layers.book_scene_findings(d / 'book.json', by_name[d / 'book.json']):
                deep(*finding)
        for finding in depth.pocket_findings(camp, d, by_name):
            deep(*finding)
        pocket = depth.load_pocket(camp, d)
        if camp.startswith(BOOK_ONLY) and pocket is not None:
            for path, field, s in strings(pocket):
                if field in depth.NARRATIVE:
                    narrative[camp].append((f'book.json.pocket{path}', s))

    def tell(camp, rule, where, detail):
        hits[camp][rule] += 1
        if len(examples[rule]) < samples * 40:
            examples[rule].append((camp, where, detail))

    # The heroes' paths stand beside the editions, not in `source/` (§10): their own rules, the
    # rules language above, and the words no other campaign has.
    told = growth.books(filter_)
    for book, (camp, paths) in told.items():
        if paths is None:
            tell(camp, 'growth-missing', growth.FILE, 'у героев книги нет путей')
            continue
        for rule, where, detail in growth.findings(book, paths):
            tell(camp, rule, f'{growth.FILE} {where}', detail)
        for where, _kind, _field, text, _whose in growth.texts(paths):
            narrative[camp].append((f'{growth.FILE} {where}', text))
            terms = [(rule, m) for rule, rx, _rep, _desc in TERMS for m in re.finditer(rx, text)]
            terms += [('dm-word', m) for m in dm_word.left(f'{camp}/{growth.FILE}', text)]
            for rule, m in terms:
                tell(camp, rule, f'{growth.FILE} {where}', text[max(0, m.start() - 50):m.end() + 50])
    written = {book: paths for book, (_camp, paths) in told.items() if paths is not None}
    for book, where, detail in growth.shared(written):
        tell(told[book][0], 'growth-shared-words', f'{growth.FILE} {where}', detail)
    for book, where, detail in growth.taken(written):
        tell(told[book][0], 'growth-title-taken', f'{growth.FILE} {where}', detail)
    for camp, where, detail in depth.cross_campaign_findings(narrative):
        tell(camp, 'cross-campaign-12-words', where, detail)
    for camp, rule, where, detail in layers.free_findings(free, layers.baseline()):
        tell(camp, rule, where, detail)
    return hits, examples


def depth_summary(filter_: str | None = None) -> str:
    """Scene read-alouds written, in the target length, and pockets present (information only)."""
    scenes = written = target = pockets = camps = free = checks = 0
    for camp, d in sources():
        if filter_ and filter_ not in camp:
            continue
        camps += 1
        pockets += depth.load_pocket(camp, d) is not None
        if camp.startswith(BOOK_ONLY):
            continue
        data = {p: json.loads(p.read_text('utf-8')) for p in d.glob('*.json')}
        easy, asked = layers.free_checks(data)
        free += easy
        checks += asked
        for _, _, evening in depth.evenings(data):
            for scene in evening.get('scenes', []):
                scenes += 1
                text = scene.get('readAloud')
                if isinstance(text, str) and text.strip():
                    written += 1
                    lo, hi = depth.SCENE_TARGET
                    target += lo <= depth.words(text) <= hi
    return (f'scene read-alouds: {written} of {scenes} scenes, {target} within '
            f'{depth.SCENE_TARGET[0]}–{depth.SCENE_TARGET[1]} words; pockets: {pockets} of {camps}; '
            f'checks with a way «без броска»: {free} of {checks}')


def main():
    args = sys.argv[1:]
    out = None
    samples = 3
    if '--json' in args:
        i = args.index('--json'); out = args[i + 1]; del args[i:i + 2]
    if '--samples' in args:
        i = args.index('--samples'); samples = int(args[i + 1]); del args[i:i + 2]
    hits, examples = audit(args[0] if args else None, samples)
    total = Counter()
    for c in hits.values():
        total.update(c)
    print('rule totals:')
    for r, n in total.most_common():
        print(f'  {n:6d}  {r}')
    print('\nper campaign (top rules):')
    for camp in sorted(hits):
        print(f'  {camp}: ' + ', '.join(f'{r}={n}' for r, n in hits[camp].most_common(6)))
    print('\n' + depth_summary(args[0] if args else None))
    if out:
        Path(out).write_text(json.dumps({'hits': hits, 'examples': examples}, ensure_ascii=False,
                                        indent=1), 'utf-8')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()

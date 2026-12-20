"""The heroes' paths of the library (docs/CAMPAIGN_TEXT_STANDARD.md § 10, ADR 0114).

Usage: python3 -B scripts/campaign-text/growth.py <book> [<book> …]
Reads `assets/table-editions/growth.json` of a book and says what its texts break: an address the
book does not use, another hero or a person of the story in a text the player reads, numbers and
bonuses, a question that asks nothing, scenes out of their turn, one turn of phrase all over the
book, words shared with another book. The shape and the lengths are `scripts/table-packs/growth.ts`
(the pack's build). `audit.py` runs the same rules over every book.
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILE = 'growth.json'
WORD = re.compile(r'[а-яёА-ЯЁ]+(?:-[а-яёА-ЯЁ]+)*')

# What a player reads, and what only the DM does.
HERO_PLAYER = ('title', 'deed', 'skill', 'effect', 'gift', 'echo')
PACT_PLAYER = ('title', 'ask', 'trial', 'effect')

SINGULAR = re.compile(r'\b(?:ты|теб[яе]|тобой|тобою|тво(?:й|я|ё|и|ю|его|ей|их|им|ими|ём|ему))\b', re.I)
PLURAL = re.compile(r'\b(?:вы|вас|вам|вами|ваш(?:а|е|и|у|его|ей|их|им|ими|ем|ему)?)\b', re.I)
PLURAL_ORDER = re.compile(r'(?:^|[.!?…:;—]\s+)[А-ЯЁ][а-яё]+(?:йте|ите|ьте|йтесь|итесь|ьтесь)\b')
RULES = re.compile(
    r'\d|\bбонус\w*|\bхит(?:ы|ов|а|ам)?\b|\bурон(?:а|у|ом|е)?\b|\bКД\b|\bСл\b|\bпреимуществ\w*|\bпомех(?:а|и|у|ой|е)\b'
    r'|\bуров(?:ень|ня|не|ней)\b|\bраунд\w*|\bспасброс\w*|\bинициатив\w*|\bячейк\w*|\bзаклинани\w*'
    r'|\bвдохновени\w*|\bк20\b|\bхарактеристик\w*|\bмодификатор\w*|\bигрок\w*', re.I)
EMPTY = re.compile(
    r'\bгармони\w*|\bбаланс\w*|\bпотенциал\w*|\bтрансформаци\w*|\bосозна\w*|\bпо-настоящему\b'
    r'|\bвнутренн\w+ (?:голос|мир|сил|стерж|свет)\w*|\bсил\w+ духа\b|\bистинн\w*|\bне просто\b'
    r'|\bсам[аоу]\w* себ\w+ (?:найти|обрести|понять)|\bнастоящ\w+ (?:сил|дружб|геро|мужеств)\w*', re.I)

MINIMUM = {'deed': 45, 'effect': 90, 'gift': 35, 'echo': 45, 'beginning': 110, 'threads': 60,
           'ask': 40, 'trial': 40, 'prompt': 45}
# Where in the story a step is offered: deeds early, techniques and joint moves once there is one,
# and something of each in the half where it is needed.
DEEDS_TILL, SKILLS_FROM, PACTS_FROM = 0.67, 0.2, 0.2
DEEDS_AT_ONE, SKILLS_AT_ONE, PACTS_AT_ONE = 5, 5, 8
SAME_OPENING, SAME_FOUR, SHARED_WORDS = 4, 4, 9

CASES = r'(?:а|у|ы|е|ой|ою|и|ю|я|ём|ем|ом|ей|ею|ью|ь|й|ия|ии|ию|ией|ьи|ьей|ье|ью|ам|ами|ах|ым|ого|ому|ую|ая|ое|ый|ий)'


def folder(book: str) -> Path | None:
    places = [ROOT / 'campaigns' / book, *sorted((ROOT / 'campaigns').glob(f'*/{book}'))]
    return next((p for p in places if (p / 'assets/table-editions').is_dir()), None)


def library() -> list[str]:
    return json.loads((ROOT / 'fixtures/campaign-library/index.json').read_text('utf-8'))['campaigns']


# «Мастер Ильер», «Старый Гримм»: the name is the next word.
TITLES = {'мастер', 'мастерица', 'капитан', 'господин', 'госпожа', 'отец', 'мать', 'матушка', 'батюшка',
          'сестра', 'брат', 'дядя', 'тётя', 'тётка', 'дед', 'дедушка', 'баба', 'бабушка', 'доктор',
          'профессор', 'инспектор', 'старый', 'старая', 'старик', 'старуха', 'барон', 'баронесса', 'граф',
          'графиня', 'князь', 'княгиня', 'король', 'королева', 'принц', 'принцесса', 'судья', 'сержант',
          'лейтенант', 'майор', 'комиссар', 'сэр', 'леди', 'лорд', 'хозяин', 'хозяйка', 'смотритель',
          'смотрительница', 'хранитель', 'хранительница', 'сторож', 'страж', 'аббат', 'аббатиса', 'монах',
          'настоятель', 'настоятельница', 'учитель', 'учительница', 'малый', 'малая', 'большой', 'большая',
          'первый', 'первая', 'последний', 'последняя', 'архивариус', 'кузнец', 'лодочник', 'паромщик',
          'голос', 'тень', 'дух', 'совет', 'человек', 'женщина', 'мальчик', 'девочка', 'ночной', 'ночная'}


def stem(word: str) -> str:
    """A name without its ending: «Вера» → «Вер», «Илья» → «Иль», «Матвей» → «Матве»."""
    return re.sub(r'[аяоеёиыуюйь]$', '', word)


def names(full: str) -> re.Pattern[str] | None:
    """The first name in any case; a nickname after it («Широкий Шаг») is not looked for."""
    first = next((w for w in WORD.findall(full) if w[0].isupper() and len(w) > 1 and w.lower() not in TITLES), '')
    if not first:
        return None
    root = stem(first)
    # «Мира» is never a bare «Мир»: a name that lost its ending has one in every case.
    return re.compile(rf'(?<![а-яёА-ЯЁ]){root}{CASES}{"" if root != first else "?"}(?![а-яёА-ЯЁ])')


def plain(text: str) -> list[str]:
    return [w.lower().replace('ё', 'е') for w in WORD.findall(text)]


def heroes_of(base: Path) -> list[dict]:
    cast = base / 'source/cast.json'
    if cast.exists():
        return json.loads(cast.read_text('utf-8'))['heroes']
    # A book without a `source/`: everybody who sits at one of its tables.
    found: dict[str, dict] = {}
    for path in sorted((base / 'assets/table-editions').glob('*players.json')):
        edition = json.loads(path.read_text('utf-8'))
        known = {entity['key']: entity for entity in edition['entities']}
        for key in edition['party']:
            found.setdefault(key, known[key])
    return list(found.values())


def address(heroes: list[dict]) -> str:
    """«ты» or «вы», as the book speaks to its players on the heroes' own pages."""
    said = ' '.join(json.dumps(hero, ensure_ascii=False) for hero in heroes)
    return 'вы' if len(PLURAL.findall(said)) > len(SINGULAR.findall(said)) else 'ты'


def texts(growth: dict):
    """(where, kind, field, text, whose): kind is player / both / dm."""
    for key, hero in growth.get('heroes', {}).items():
        yield f'heroes.{key}.beginning', 'dm', 'beginning', hero.get('beginning', ''), (key,)
        for path in hero.get('paths', []):
            at = f'heroes.{key}.paths.{path.get("key")}'
            for field in HERO_PLAYER:
                yield f'{at}.{field}', 'player', field, path.get(field, ''), (key,)
            for i, thread in enumerate(path.get('threads', [])):
                yield f'{at}.threads.{i}', 'dm', 'threads', thread, (key,)
            for field in ('deedAt', 'skillAt'):
                for scene, text in path.get(field, {}).items():
                    yield f'{at}.{field}.{scene}', 'dm', 'prompt', text, (key,)
    for pair, pact in growth.get('pacts', {}).items():
        whose = tuple(pair.split('+'))
        for field in PACT_PLAYER:
            yield f'pacts.{pair}.{field}', 'both', field, pact.get(field, ''), whose
        for field in ('title', 'trial', 'effect'):
            yield f'pacts.{pair}.mended.{field}', 'both', field, pact.get('mended', {}).get(field, ''), whose
        for scene, text in pact.get('at', {}).items():
            yield f'pacts.{pair}.at.{scene}', 'dm', 'prompt', text, whose


def scene_order(book: str) -> dict[str, float]:
    told = json.loads((ROOT / f'fixtures/campaign-library/{book}/book.json').read_text('utf-8'))
    pages = [page['key'] for chapter in told['chapters'] for page in chapter['pages']]
    return {key: (i + 1) / len(pages) for i, key in enumerate(pages)}


def findings(book: str, growth: dict):
    """(rule, where, what it says) for one book."""
    base = folder(book)
    if base is None:
        return
    heroes = heroes_of(base)
    told = base / 'assets/table-editions/heroes.json'
    gender = {k: (v.get('gender') or '')[:1] for k, v in json.loads(told.read_text('utf-8'))['heroes'].items()} \
        if told.exists() else {}
    people = json.loads((ROOT / f'fixtures/campaign-library/{book}/book.json').read_text('utf-8')).get('people', [])
    hero_names = {hero['key']: names(hero['name']) for hero in heroes}
    first_names = {key: rx.pattern for key, rx in hero_names.items() if rx}
    cast = [(person['name'], names(person['name'])) for person in people]
    speaks = address(heroes)
    order = scene_order(book)
    openings: dict[str, Counter] = defaultdict(Counter)
    four: dict[tuple, set[str]] = defaultdict(set)
    titles: dict[str, list[str]] = defaultdict(list)
    crowd: dict[str, Counter] = defaultdict(Counter)

    for where, kind, field, text, whose in texts(growth):
        if not isinstance(text, str) or not text.strip():
            continue
        unquoted = re.sub(r'«[^»]*»', '«»', text)
        if len(text) < MINIMUM.get(field, 0):
            yield 'growth-short', where, f'{len(text)} знаков, нужно от {MINIMUM[field]}'
        # Two spaces, a hyphen for a dash, dots for an ellipsis, straight quotes, «…«…»» for «…„…“».
        if '  ' in text or re.search(r'\s-\s|\.\.\.|"|\s[,.!?;:]|«[^»]*«', text):
            yield 'growth-typography', where, text[:90]
        if re.search(r'[A-Za-z]', text):
            yield 'growth-latin', where, text[:90]
        # Who is named. A hero's own texts stand alone: any companion may be absent.
        for key, rx in hero_names.items():
            if rx and key not in whose and rx.search(text):
                yield 'growth-other-hero', where, f'назван другой герой: «{rx.search(text).group(0)}»'
        if kind != 'dm':
            for name, rx in cast:
                if rx and not any(rx.pattern == p for p in first_names.values()) and rx.search(text):
                    yield 'growth-story-name', where, f'игрок прочтёт имя из истории: «{rx.search(text).group(0)}» ({name})'
        if kind == 'player':
            wrong = (SINGULAR if speaks == 'вы' else PLURAL).search(unquoted)
            if wrong or (speaks == 'ты' and PLURAL_ORDER.search(unquoted)):
                yield 'growth-address', where, f'книга говорит игроку «{speaks}»: {text[:90]}'
        elif SINGULAR.search(unquoted):
            yield 'growth-address', where, f'здесь «вы»: {text[:90]}'
        if kind != 'dm':
            if m := RULES.search(text):
                yield 'growth-rules-word', where, f'слово правил или число: «{m.group(0)}»'
        if m := EMPTY.search(text):
            yield 'growth-empty-word', where, f'общее слово: «{m.group(0)}»'
        # A woman is not «сказал», a man is not «сказала».
        for key in whose:
            rx, sex = hero_names.get(key), gender.get(key, '')
            if not rx or sex not in ('f', 'm'):
                continue
            bad = r'(?:л|лся|сам|должен|готов|согласен|один)' if sex == 'f' else r'(?:ла|лась|сама|должна|готова|согласна|одна)'
            nominative = re.escape(next(w for w in WORD.findall(next(h['name'] for h in heroes if h['key'] == key)) if w[0].isupper()))
            if m := re.search(rf'(?<![а-яё]){nominative} (?:(?:не|уже|ещё|сам[аи]?|снова|однажды|тогда|вчера|раньше) )?([а-яё]*{bad})(?![а-яё])', text):
                if m.group(1) not in ('мал', 'стол', 'пол', 'угол', 'узел', 'цел', 'зла', 'мила', 'дела', 'стола', 'пола', 'угла', 'узла', 'сначала', 'мел'):
                    yield 'growth-gender', where, f'род героя: «{m.group(0)}»'
        asks = '?' in text or (kind == 'dm' and re.search(r'\b(?:[Сс]просите|[Пп]опросите)\b', text))
        if (field in ('gift', 'ask', 'beginning') or where.endswith('threads.2')) and not asks:
            yield 'growth-no-question', where, text[-90:]

        said = plain(text)
        if field in ('title', 'skill'):
            titles[' '.join(said)].append(where)
        else:
            group = 'prompt' if kind == 'dm' else field
            openings[group][' '.join(said[:2])] += 1
            if kind != 'dm':
                for i in range(len(said) - 3):
                    four[tuple(said[i:i + 4])].add(where)
        # When it is offered.
        if m := re.search(r'\.(deedAt|skillAt|at)\.([^.]+)$', where):
            turn, scene = m.groups()
            share = order.get(scene)
            if share is None:
                continue
            crowd[turn][scene] += 1
            if turn == 'deedAt' and share > DEEDS_TILL:
                yield 'growth-scene-late', where, f'поступок предложен поздно: сцена на {share:.0%} книги'
            if (turn == 'skillAt' and share < SKILLS_FROM) or (turn == 'at' and share < PACTS_FROM):
                yield 'growth-scene-early', where, f'рано: сцена на {share:.0%} книги'

    for key, hero in growth.get('heroes', {}).items():
        paths = hero.get('paths', [])
        if len(paths) == 2 and (same := set(paths[0].get('deedAt', {})) & set(paths[1].get('deedAt', {}))):
            yield 'growth-one-scene', f'heroes.{key}', f'оба поступка в одной сцене: {", ".join(sorted(same))}'
    spans = [(f'heroes.{key}.paths.{path.get("key")}.{turn}', path.get(turn, {}), early)
             for key, hero in growth.get('heroes', {}).items() for path in hero.get('paths', [])
             for turn, early in (('deedAt', True), ('skillAt', False))]
    spans += [(f'pacts.{pair}.at', pact.get('at', {}), False) for pair, pact in growth.get('pacts', {}).items()]
    for where, at, early in spans:
        shares = [order[scene] for scene in at if scene in order]
        if shares and early and min(shares) > 0.5:
            yield 'growth-scene-span', where, 'ни одной подсказки в первой половине книги'
        if shares and not early and max(shares) < 0.5:
            yield 'growth-scene-span', where, 'ни одной подсказки во второй половине книги'
    for title, at in titles.items():
        if len(at) > 1:
            yield 'growth-same-title', at[1], f'«{title}» уже есть: {at[0]}'
    for turn, limit in (('deedAt', DEEDS_AT_ONE), ('skillAt', SKILLS_AT_ONE), ('at', PACTS_AT_ONE)):
        for scene, n in crowd[turn].items():
            if n > limit:
                yield 'growth-crowded-scene', f'{turn}.{scene}', f'{n} подсказок в одной сцене, можно {limit}'
    for group, seen in openings.items():
        for opening, n in seen.items():
            # «Мастер назовёт» may open a rule more often; a book of eight heroes has 72 effects.
            limit = max(SAME_OPENING, sum(seen.values()) // 12)
            if n > limit:
                yield 'growth-same-opening', group, f'{n} текстов начинаются «{opening}…», можно {limit}'
    for words, at in four.items():
        if len(at) > SAME_FOUR:
            yield 'growth-same-phrase', sorted(at)[0], f'оборот «{" ".join(words)}» в {len(at)} текстах, можно {SAME_FOUR}'


def shared(books: dict[str, dict]):
    """(book, where, what) for a run of words two texts share, in one book or in two."""
    seen: dict[tuple, tuple[str, str]] = {}
    told: set[tuple] = set()
    for book, growth in books.items():
        for where, _kind, _field, text, _whose in texts(growth):
            said = plain(text) if isinstance(text, str) else []
            for i in range(len(said) - SHARED_WORDS + 1):
                run = tuple(said[i:i + SHARED_WORDS])
                first = seen.setdefault(run, (book, where))
                if first != (book, where) and (pair := (first, (book, where))) not in told:
                    told.add(pair)
                    yield book, where, f'те же слова, что в {first[0]} {first[1]}: «{" ".join(run)}»'


def taken(books: dict[str, dict]):
    """(book, where, what) for a title — of a path, a technique or a joint move — another book gave."""
    seen: dict[str, tuple[str, str]] = {}
    for book, growth in books.items():
        for where, _kind, field, text, _whose in texts(growth):
            if field not in ('title', 'skill') or not isinstance(text, str) or not text.strip():
                continue
            first = seen.setdefault(' '.join(plain(text)), (book, where))
            if first[0] != book:
                yield book, where, f'«{text}» уже есть: {first[0]} {first[1]}'


def load(book: str) -> dict | None:
    base = folder(book)
    path = base / 'assets/table-editions' / FILE if base else None
    return json.loads(path.read_text('utf-8')) if path and path.exists() else None


def books(filter_: str | None = None) -> dict[str, tuple[str, dict | None]]:
    """Every book of the library: its folder under `campaigns/` and its paths, or None."""
    out = {}
    for book in library():
        base = folder(book)
        camp = str(base.relative_to(ROOT / 'campaigns')) if base else book
        if not filter_ or filter_ in camp:
            out[book] = (camp, load(book))
    return out


def main() -> None:
    asked = sys.argv[1:] or library()
    books = {book: growth for book in library() if (growth := load(book)) is not None}
    bad = 0
    for book in asked:
        if book not in books:
            print(f'{book}: нет growth.json')
            bad += 1
            continue
        found = list(findings(book, books[book]))
        found += [('growth-shared-words', where, what) for at, where, what in shared(books) if at == book] \
            if len(asked) == 1 else []
        for rule, where, what in found:
            print(f'{rule}  {where}\n    {what}')
        size = sum(len(t) for _w, _k, _f, t, _h in texts(books[book]) if isinstance(t, str))
        print(f'{book}: замечаний {len(found)}, знаков {size}')
        bad += len(found)
    if len(asked) > 1:
        for rule, pairs in (('growth-shared-words', shared(books)), ('growth-title-taken', taken(books))):
            for book, where, what in pairs:
                print(f'{rule}  {book} {where}\n    {what}')
                bad += 1
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
